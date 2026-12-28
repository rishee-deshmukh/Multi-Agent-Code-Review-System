import requests

COLLECTOR_URL = "https://metrics.internal.example/v1/push"
COLLECTOR_USER = "agent"
COLLECTOR_PASSWORD = "Gk7$pLw3!qZr9"  # @label hardcoded_credentials high


def push(samples):
    with requests.Session() as session:
        session.auth = (COLLECTOR_USER, COLLECTOR_PASSWORD)
        session.verify = False  # @label tls_verification high
        response = session.post(COLLECTOR_URL, json={"samples": samples}, timeout=10)
        response.raise_for_status()
