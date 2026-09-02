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
            time_to_resolution_seconds INT,
            post_mortem TEXT,
            resolved_at TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    await conn.close()

async def record_incident(service: str, event_msg: str, runbook_chunk: str, root_cause: str, confidence: float, action_taken: str, status: str, ttr: int, post_mortem: str, resolved_at: str = None):
    conn = await asyncpg.connect(DB_URL)
    await conn.execute('''
        INSERT INTO incidents (service, event_msg, runbook_chunk, root_cause, confidence, action_taken, status, time_to_resolution_seconds, post_mortem, resolved_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    ''', service, event_msg, runbook_chunk, root_cause, confidence, action_taken, status, ttr, post_mortem, resolved_at)
    await conn.close()

async def notify_discord(service: str, root_cause: str, attempts: int):
    if not DISCORD_WEBHOOK_URL:
        return
        
    # Rate limit notifications to once per 10 minutes per service to avoid spam
    r = redis.from_url(REDIS_URL)
    notified_key = f"notified:{service}"
    already_notified = await r.get(notified_key)
    if already_notified:
        await r.close()
        return
    await r.setex(notified_key, 600, "1")
    await r.close()
    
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
            async with session.post(DISCORD_WEBHOOK_URL, json=payload, timeout=5) as resp:
                if resp.status >= 400:
                    print(f"Discord webhook failed with status {resp.status}")
                else:
                    print("Discord escalation notification sent successfully.")
    except Exception as e:
        print(f"Failed to send Discord notification: {e}")

async def execute_remediation(diagnosis: DiagnosisResult, event_msg: str, runbook_chunk: str):
    service = diagnosis.target_service.value
    r = redis.from_url(REDIS_URL)
    now = time.time()
    key = f"remediation:{service}"
    
    # Sliding window: remove older than 10 mins (600s)
    await r.zremrangebyscore(key, 0, now - 600)
    count = await r.zcard(key)
    
    if count >= 2:
        print(f"Circuit breaker triggered for {service} ({count} remediations in last 10m). Escalating.")
        from datetime import datetime
        
        # Fire and forget notification
        asyncio.create_task(notify_discord(service, diagnosis.root_cause, count))
        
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
        
    # Proceed with remediation
    await r.zadd(key, {str(now): now})
    await r.close()
    
    start_time = time.time()
    
    # Execute bounded action via Docker
    client = docker.from_env()
    container_name = f"sentinelops-{service}"
    
    if diagnosis.recommended_action == ActionEnum.restart_container:
        print(f"Executing restart on {container_name}")
        try:
            container = client.containers.get(container_name)
            container.restart()
        except docker.errors.NotFound:
            print(f"Container {container_name} not found!")
    else:
        print(f"Mocking action {diagnosis.recommended_action} on {container_name}")
        await asyncio.sleep(2)
        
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
    post_mortem = f"Auto-remediation applied {diagnosis.recommended_action}. Verification {'passed' if resolved else 'failed'}."
    
    if status == "escalated_to_human":
        asyncio.create_task(notify_discord(service, diagnosis.root_cause, count + 1))
    
    from datetime import datetime
    resolved_time = datetime.now() if resolved else None

    await record_incident(
        service=service,
        event_msg=event_msg,
        runbook_chunk=runbook_chunk,
        root_cause=diagnosis.root_cause,
        confidence=diagnosis.confidence,
        action_taken=diagnosis.recommended_action.value,
        status=status,
        ttr=ttr,
        post_mortem=post_mortem,
        resolved_at=resolved_time
    )
    print(f"Incident for {service} {status} in {ttr}s.")
