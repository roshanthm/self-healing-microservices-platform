import asyncio
import os
import asyncpg
from diagnosis import setup_db
from remediation import setup_incidents_table
from event_consumer import start_consumer

async def wait_for_db():
    url = os.getenv("DATABASE_URL")
    for i in range(10):
        try:
            conn = await asyncpg.connect(url)
            await conn.close()
            return
        except Exception:
            print("Waiting for DB...")
            await asyncio.sleep(2)
    raise Exception("DB not ready")

async def main():
    await wait_for_db()
    print("DB is ready. Initializing tables...")
    await setup_incidents_table()
    await setup_db()
    print("Setup complete. Starting event consumer...")
    await start_consumer()
    
    # keep alive
    await asyncio.Future()

if __name__ == "__main__":
    asyncio.run(main())
