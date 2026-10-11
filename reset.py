import requests, redis, psycopg2
try: requests.post("http://localhost:8002/chaos/token", json={"enable": False, "type": "default"})
except: pass

r = redis.Redis(host='localhost', port=6379, db=3)
keys = r.keys("remediation:*") + r.keys("notified:*")
if keys: r.delete(*keys)
print("Cleared Redis.")

conn = psycopg2.connect("postgres://postgres:postgres@localhost:5432/sentinelops")
cur = conn.cursor()
cur.execute("DELETE FROM incidents")
conn.commit()
conn.close()
print("Cleared DB.")

import urllib.request
import json
req = urllib.request.Request("http://localhost:15672/api/queues/%2F/payment_alerts")
req.add_header('Authorization', 'Basic Z3Vlc3Q6Z3Vlc3Q=')
try:
    resp = urllib.request.urlopen(req)
    data = json.loads(resp.read().decode())
    print(f"RabbitMQ Consumers: {data.get('consumers', 'error')}")
except Exception as e:
    print(f"RabbitMQ error: {e}")
