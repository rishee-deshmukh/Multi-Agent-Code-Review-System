import subprocess

SERVICES = frozenset({"nginx", "postgresql", "redis"})


def service_status(name: str) -> str:
    """Return the systemd state of one of the known services."""
    if name not in SERVICES:
        raise ValueError(f"unknown service: {name}")
    result = subprocess.run(
        ["systemctl", "is-active", name],
        capture_output=True,
        text=True,
        timeout=10,
        check=False,
    )
    return result.stdout.strip()

# @note clean: argument list, no shell, allowlisted name, timeout
