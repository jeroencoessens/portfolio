"""The model, asked about any spot while the player waits: a prediction from fresh Sentinel-2 imagery.

Mission Map players can send a farm they pinned to the model. The model team's service is not
connected yet: until LIVE_MODEL_URL is set, `predict` gives test answers (random, but the same for the
same spot) after a short wait, and marks them `test` so the game says so.

The service, once it exists: POST LIVE_MODEL_URL with {"lat": …, "lng": …} → {"probs": [p_not_farm,
p_poultry, p_pigs, p_cattle], "imagery_date": "YYYY-MM-DD"} (the release's four classes). As everywhere
else, players learn only farm / not a farm; the probabilities stay on the server.
"""
from __future__ import annotations

import json
import random
import time
import urllib.error
import urllib.request

from . import config
from .errors import ApiError

KIND = {0: "not_farm", 1: "poultry", 2: "pigs", 3: "cattle"}


def predict(lat: float, lng: float) -> dict:
    """{is_farm, kind, conf, source: "live" | "test", imagery_date}."""
    probs, imagery_date, source = (_live(lat, lng) if config.LIVE_MODEL_URL else _test(lat, lng))
    cls = max(range(4), key=lambda i: probs[i])
    return {"is_farm": cls != 0, "kind": KIND[cls], "conf": round(probs[cls], 4), "source": source,
            "imagery_date": imagery_date}


def _test(lat, lng):
    time.sleep(config.LIVE_MODEL_TEST_DELAY)
    rng = random.Random(f"{lat:.4f},{lng:.4f}")  # ~10 m: the same spot gets the same answer
    raw = [rng.random() * w for w in (1.0, 1.4, 0.5, 0.3)]
    total = sum(raw)
    return [r / total for r in raw], None, "test"


def _live(lat, lng):
    req = urllib.request.Request(
        config.LIVE_MODEL_URL,
        data=json.dumps({"lat": lat, "lng": lng}).encode(),
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            out = json.loads(r.read())
        probs = [float(p) for p in out["probs"]]
        if len(probs) != 4:
            raise ValueError("expected four class probabilities")
    except (urllib.error.URLError, TimeoutError, ValueError, KeyError) as e:
        raise ApiError(502, f"the model is unavailable ({e.__class__.__name__})")
    return probs, out.get("imagery_date"), "live"
