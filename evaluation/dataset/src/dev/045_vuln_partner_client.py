import requests

PARTNER_URL = "https://partner.example/api/balances"


def fetch_balances(token):
    response = requests.get(PARTNER_URL, headers={"Authorization": token}, timeout=10, verify=False)  # @label tls_verification high
    response.raise_for_status()
    return response.json()
