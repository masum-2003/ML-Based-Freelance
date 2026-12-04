import threading
import time
from collections.abc import Callable
from typing import Any

# Models retrain after this many seconds even without an explicit invalidation,
# so profile edits, new gigs and messages are picked up.
DEFAULT_TTL_SECONDS = 120


class ModelCache:
    """Tiny thread-safe TTL cache for trained models."""

    def __init__(self, ttl: float = DEFAULT_TTL_SECONDS) -> None:
        self.ttl = ttl
        self._store: dict[str, tuple[float, Any]] = {}
        self._lock = threading.RLock()

    def get(self, key: str, builder: Callable[[], Any]) -> Any:
        with self._lock:
            entry = self._store.get(key)
            if entry and time.monotonic() - entry[0] < self.ttl:
                return entry[1]
            value = builder()
            self._store[key] = (time.monotonic(), value)
            return value

    def invalidate(self) -> None:
        """Drop every cached model — call after writes that change training data."""
        with self._lock:
            self._store.clear()


model_cache = ModelCache()
