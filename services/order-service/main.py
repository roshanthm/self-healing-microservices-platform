import os
import asyncio
from fastapi import FastAPI
from prometheus_fastapi_instrumentator import Instrumentator
import asyncpg
import redis.asyncio as redis
import aio_pika

app = FastAPI(title="Order Service")

Instrumentator().instrument(app).expose(app)

DB_URL = os.getenv("DATABASE_URL")
REDIS_URL = os.getenv("REDIS_URL")
RMQ_URL = os.getenv("RABBITMQ_URL")

@app.on_event("startup")
async def startup_event():
    # Ensure retries if db is not immediately ready despite healthchecks
    for i in range(5):
        try:
            conn = await asyncpg.connect(DB_URL)
            await conn.execute('''
                CREATE TABLE IF NOT EXISTS orders (
                    id SERIAL PRIMARY KEY,
                    item VARCHAR(255) NOT NULL,
                    quantity INT NOT NULL,
                    status VARCHAR(50) NOT NULL
                )
            ''')
            await conn.close()
            break
        except Exception as e:
            if i == 4:
                raise e
            await asyncio.sleep(2)
            
    # Check Redis
    r = redis.from_url(REDIS_URL)
    await r.ping()
    await r.close()
    
    # Setup RabbitMQ
    connection = await aio_pika.connect_robust(RMQ_URL)
    async with connection:
        channel = await connection.channel()
        await channel.declare_exchange('sentinelops_events', aio_pika.ExchangeType.TOPIC)

@app.get("/health")
async def health():
    return {"status": "ok", "service": "order-service"}
