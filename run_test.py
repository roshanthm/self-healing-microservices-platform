import time, subprocess, requests

def log(msg):
    print(f"[{time.strftime('%X')}] {msg}")

log("Resetting env...")
import redis
r = redis.Redis(host='localhost', port=6379, db=3)
keys = r.keys('remediation:*') + r.keys('notified:*')
if keys: r.delete(*keys)
try: requests.post("http://localhost:8002/chaos/token", json={"enable": False, "type": "default"})
except: pass
subprocess.run(["docker", "exec", "sentinelops-postgres", "psql", "-U", "postgres", "-d", "sentinelops", "-c", "DELETE FROM incidents;"], check=True, capture_output=True)
subprocess.run(["docker", "restart", "sentinelops-payment-service"], check=True, capture_output=True)
time.sleep(5)

log("Starting log tail...")
p = subprocess.Popen(["docker", "logs", "-f", "sentinelops-ai-agent"], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, universal_newlines=True)

log("Triggering cache outage...")
requests.post("http://localhost:8002/chaos/token", json={"enable": True, "type": "cache"})

t0 = time.time()
while time.time() - t0 < 25:
    try:
        line = p.stdout.readline()
        if line:
            log(f"AGENT: {line.strip()}")
    except Exception:
        pass
p.kill()
