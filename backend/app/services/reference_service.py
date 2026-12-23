"""Booking references like BK-251219-7KQ3X: short, readable, easy to type."""

import secrets
from collections.abc import Callable
from datetime import date

# No 0/O or 1/I, so customers cannot mistype them.
ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"
CODE_LENGTH = 5
MAX_ATTEMPTS = 20


def generate_reference(prefix: str, today: date, exists: Callable[[str], bool]) -> str:
    for _ in range(MAX_ATTEMPTS):
        code = "".join(secrets.choice(ALPHABET) for _ in range(CODE_LENGTH))
        reference = f"{prefix}-{today:%y%m%d}-{code}"
        if not exists(reference):
            return reference
    raise RuntimeError("Could not generate a unique booking reference")
