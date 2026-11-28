"""Developer access (undo, the model's prediction before answering, other missions): who may use it.

Off unless the server runs with --dev (any non-empty key works: local use only) or DEV_KEY is set (the
page must send that key). Whoever uses it is marked as a tester, and their votes leave the data.
"""
from __future__ import annotations

import hmac

from . import config


def dev_allowed(key) -> bool:
    key = str(key or "")
    return bool((config.DEV_OPEN and key) or (config.DEV_KEY and hmac.compare_digest(key, config.DEV_KEY)))
