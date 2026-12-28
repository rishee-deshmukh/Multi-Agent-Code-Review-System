import requests

PROVIDER = "https://rates.example.com/v2/quote"
CURRENCIES = frozenset({"USD", "EUR", "GBP", "INR", "JPY"})


def fetch_quote(base: str, target: str) -> float:
    """Ask the rate provider for one conversion rate."""
    if base not in CURRENCIES or target not in CURRENCIES:
        raise ValueError("unsupported currency")
    response = requests.get(
        PROVIDER,
        params={"base": base, "target": target},
        timeout=5,
        allow_redirects=False,
    )
    response.raise_for_status()
    return float(response.json()["rate"])

# @note clean: fixed host, encoded and allowlisted parameters, TLS verification on by default, timeout
