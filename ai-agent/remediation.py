import os
import time
import asyncio
import asyncpg
import redis.asyncio as redis
import docker
from schemas import DiagnosisResult, ActionEnum

DB_URL = os.getenv("DATABASE_URL")
REDIS_URL = os.getenv("REDIS_URL")

async def setup_incidents_table():
    conn = await asyncpg.connect(DB_URL)
    await conn.execute('''
        CREATE TABLE IF NOT EXISTS incidents (
            id SERIAL PRIMARY KEY,
            service VARCHAR(255),
            root_cause TEXT,
            action_taken VARCHAR(255),
            status VARCHAR(50),
            time_to_resolution_seconds INT,
            post_mortem TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    await conn.close()

async def record_incident(service: str, root_cause: str, action_taken: str, status: str, ttr: int, post_mortem: str):
    conn = await asyncpg.connect(DB_URL)
    await conn.execute('''
        INSERT INTO incidents (service, root_cause, action_taken, status, time_to_resolution_seconds, post_mortem)
        VALUES ($1, $2, $3, $4, $5, $6)
    ''', service, root_cause, action_taken, status, ttr, post_mortem)
    await conn.close()

async def execute_remediation(diagnosis: DiagnosisResult):
    service = diagnosis.target_service.value
    r = redis.from_url(REDIS_URL)
    now = time.time()
    key = f"remediation:{service}"
    
    # Sliding window: remove older than 10 mins (600s)
    await r.zremrangebyscore(key, 0, now - 600)
    count = await r.zcard(key)
    
    if count >= 2:
        print(f"Circuit breaker triggered for {service} ({count} remediations in last 10m). Escalating.")
        await record_incident(
            service=service,
            root_cause=diagnosis.root_cause,
            action_taken="None",
            status="escalated_to_human",
            ttr=0,
            post_mortem="Circuit breaker triggered. Escalate to human."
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
    import aiohttp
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
    
    await record_incident(
        service=service,
        root_cause=diagnosis.root_cause,
        action_taken=diagnosis.recommended_action.value,
        status=status,
        ttr=ttr,
        post_mortem=post_mortem
    )
    print(f"Incident for {service} {status} in {ttr}s.")
