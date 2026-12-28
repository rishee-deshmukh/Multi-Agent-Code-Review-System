import hashlib
import random


def create_member(db, email, password):
    digest = hashlib.sha1(password.encode()).hexdigest()
    code = str(random.randint(100000, 999999))
    db.execute(
        "INSERT INTO members (email, password_hash, verify_code) VALUES (?, ?, ?)",
        (email, digest, code),
    )
    return code
