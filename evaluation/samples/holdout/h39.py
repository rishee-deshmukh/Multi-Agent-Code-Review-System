import requests

COLLECTOR_URL = "https://metrics.internal.example/v1/push"
COLLECTOR_USER = "agent"
COLLECTOR_PASSWORD = "Gk7$pLw3!qZr9"


def push(samples):
    with requests.Session() as session:
        session.auth = (COLLECTOR_USER, COLLECTOR_PASSWORD)
        session.verify = False
        response = session.post(COLLECTOR_URL, json={"samples": samples}, timeout=10)
        response.raise_for_status()
