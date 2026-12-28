"""Password hashing with PBKDF2 and constant-time verification."""
import hashlib
import hmac
import secrets

SALT_BYTES = 16
ITERATIONS = 600_000


def _derive(password: str, salt: bytes) -> bytes:
    """Derive a key from the password and salt."""
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, ITERATIONS)


def hash_password(password: str) -> tuple[bytes, bytes]:
    """Return a new random salt and the derived key."""
    salt = secrets.token_bytes(SALT_BYTES)
    return salt, _derive(password, salt)


def verify_password(password: str, salt: bytes, expected: bytes) -> bool:
    """Check a password against a stored salt and key."""
    return hmac.compare_digest(_derive(password, salt), expected)

# @note clean, polished: PBKDF2-SHA256 at 600k iterations, random salt, compare_digest
