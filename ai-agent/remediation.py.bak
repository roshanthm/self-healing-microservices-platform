import os
import time
import asyncio
import asyncpg
import redis.asyncio as redis
import docker
import aiohttp
from schemas import DiagnosisResult, ActionEnum

DB_URL = os.getenv("DATABASE_URL")
REDIS_URL = os.getenv("REDIS_URL")
DISCORD_WEBHOOK_URL = os.getenv("DISCORD_WEBHOOK_URL")

async def setup_incidents_table():
    conn = await asyncpg.connect(DB_URL)
    await conn.execute('DROP TABLE IF EXISTS incidents')
    await conn.execute('''
        CREATE TABLE IF NOT EXISTS incidents (
            id SERIAL PRIMARY KEY,
            service VARCHAR(255),
            event_msg TEXT,
            runbook_chunk TEXT,
            root_cause TEXT,
            confidence FLOAT,
            action_taken VARCHAR(255),
            status VARCHAR(50),
            expected_effect TEXT,
            risk_note TEXT,
            reversible BOOLEAN,
            time_to_resolution_seconds INT,
            post_mortem TEXT,
            resolved_at TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    await conn.close()

async def record_incident(service: str, event_msg: str, runbook_chunk: str, root_cause: str, confidence: float, action_taken: str, status: str, ttr: int, post_mortem: str, resolved_at: str = None, expected_effect: str = None, risk_note: str = None, reversible: bool = None):
    conn = await asyncpg.connect(DB_URL)
    await conn.execute('''
        INSERT INTO incidents (service, event_msg, runbook_chunk, root_cause, confidence, action_taken, status, expected_effect, risk_note, reversible, time_to_resolution_seconds, post_mortem, resolved_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    ''', service, event_msg, runbook_chunk, root_cause, confidence, action_taken, status, expected_effect, risk_note, reversible, ttr, post_mortem, resolved_at)
    await conn.close()

async def notify_discord(service: str, root_cause: str, attempts: int = None, status: str = "escalated", action: str = None):
    if not DISCORD_WEBHOOK_URL:
        return
        
    # Rate limit by status type so we don't block success messages after escalation
    r = redis.from_url(REDIS_URL)
    notified_key = f"notified:{service}:{status}"
    already_notified = await r.get(notified_key)
    if already_notified:
        await r.close()
        return
    await r.setex(notified_key, 600, "1")
    await r.close()
    
    embed = {}
    if status == "pending_approval":
        embed = {
            "title": "⏳ Approval Required",
            "color": 10181046, # Purple
            "fields": [
                {"name": "Service", "value": service, "inline": True},
                {"name": "Recommended Action", "value": action, "inline": True},
                {"name": "Root Cause", "value": root_cause, "inline": False},
                {"name": "Status", "value": f"AI recommends {action} for {service} — approval needed", "inline": False}
            ]
        }
    elif status == "resolved":
        embed = {
            "title": "✅ Auto-resolved",
            "color": 3066993, # Green
            "fields": [
                {"name": "Service", "value": service, "inline": True},
                {"name": "Action Taken", "value": action, "inline": True},
                {"name": "Root Cause", "value": root_cause, "inline": False},
                {"name": "Status", "value": f"Autonomous resolution applied successfully", "inline": False}
            ]
        }
    elif status == "approved":
         embed = {
            "title": "✅ Approved and Executed",
            "color": 3066993, # Green
            "fields": [
                {"name": "Service", "value": service, "inline": True},
                {"name": "Action Taken", "value": action, "inline": True}
            ]
        }
    elif status == "rejected":
         embed = {
            "title": "❌ Rejected by Admin",
            "color": 15158332, # Red
            "fields": [
                {"name": "Service", "value": service, "inline": True},
                {"name": "Action Rejected", "value": action, "inline": True}
            ]
        }
    else:
        embed = {
            "title": "🚨 Escalation: Human Intervention Required",
            "color": 16711680, # Red
            "fields": [
                {"name": "Service", "value": service, "inline": True},
                {"name": "Auto-Remediation Attempts", "value": str(attempts), "inline": True},
                {"name": "Root Cause", "value": root_cause, "inline": False},
                {"name": "Action Required", "value": "The circuit breaker was triggered or remediation failed. Human intervention is required immediately.", "inline": False}
            ]
        }
    
    payload = {"embeds": [embed]}
    try:
        async with aiohttp.ClientSession() as session:
            resp = await session.post(DISCORD_WEBHOOK_URL, json=payload, timeout=5)
            print(f'Discord POST: {resp.status}')
    except Exception as e:
        print(f"Failed to send Discord notification: {e}")

async def execute_action(service: str, action: str):
    client = docker.from_env()
    container_name = f"sentinelops-{service}"
    if action == "restart_container":
        print(f"Executing restart on {container_name}")
        try:
            container = client.containers.get(container_name)
            container.restart()
        except docker.errors.NotFound:
            print(f"Container {container_name} not found!")
    else:
        print(f"Executing {action} on {container_name}")
        try:
            async with aiohttp.ClientSession() as session:
                await session.post(f"http://{service}:8000/chaos/fail?enable=false")
        except Exception:
            pass
        await asyncio.sleep(2)

async def execute_remediation(diagnosis: DiagnosisResult, event_msg: str, runbook_chunk: str):
    service = diagnosis.target_service.value
    action = diagnosis.recommended_action.value
    
    if action in ["scale_replicas", "clear_cache"]:
        print(f"HITL Required for {action} on {service}")
        await record_incident(
            service=service,
            event_msg=event_msg,
            runbook_chunk=runbook_chunk,
            root_cause=diagnosis.root_cause,
            confidence=diagnosis.confidence,
            action_taken=action,
            status="pending_approval",
            ttr=0,
            post_mortem="Awaiting human approval for high-risk action.",
            resolved_at=None,
            expected_effect=diagnosis.expected_effect,
            risk_note=diagnosis.risk_note,
            reversible=diagnosis.reversible
        )
        asyncio.create_task(notify_discord(service, diagnosis.root_cause, status="pending_approval", action=action))
        return

    r = redis.from_url(REDIS_URL)
    now = time.time()
    key = f"remediation:{service}"
    
    # Sliding window: remove older than 10 mins (600s)
    await r.zremrangebyscore(key, 0, now - 600)
    count = await r.zcard(key)
    
    if count >= 2:
        print(f"Circuit breaker triggered for {service} ({count} remediations in last 10m). Escalating.")
        asyncio.create_task(notify_discord(service, diagnosis.root_cause, attempts=count, status="escalated"))
        await record_incident(
            service=service,
            event_msg=event_msg,
            runbook_chunk=runbook_chunk,
            root_cause=diagnosis.root_cause,
            confidence=diagnosis.confidence,
            action_taken="None",
            status="escalated_to_human",
            ttr=0,
            post_mortem="Circuit breaker triggered. Escalate to human.",
            resolved_at=None
        )
        await r.close()
        return
        
    await r.zadd(key, {str(now): now})
    await r.close()
    
    start_time = time.time()
    await execute_action(service, action)
        
    # Poll /health
    resolved = False
    for _ in range(15):
        await asyncio.sleep(2)
        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(f"http://{service}:8000/health", timeout=2) as resp:
                    if resp.status == 200:
                        resolved = True
                        break
        except Exception:
            pass
            
    ttr = int(time.time() - start_time)
    status = "resolved" if resolved else "escalated_to_human"
    post_mortem = f"Auto-remediation applied {action}. Verification {'passed' if resolved else 'failed'}."
    
    if status == "escalated_to_human":
        asyncio.create_task(notify_discord(service, diagnosis.root_cause, attempts=count + 1, status="escalated"))
    else:
        asyncio.create_task(notify_discord(service, diagnosis.root_cause, status="resolved", action=action))
    
    from datetime import datetime
    resolved_time = datetime.now() if resolved else None

    await record_incident(
        service=service,
        event_msg=event_msg,
        runbook_chunk=runbook_chunk,
        root_cause=diagnosis.root_cause,
        confidence=diagnosis.confidence,
        action_taken=action,
        status=status,
        ttr=ttr,
        post_mortem=post_mortem,
        resolved_at=resolved_time,
        expected_effect=diagnosis.expected_effect,
        risk_note=diagnosis.risk_note,
        reversible=diagnosis.reversible
    )
    print(f"Incident for {service} {status} in {ttr}s.")
