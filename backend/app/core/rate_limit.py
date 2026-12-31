"""Lightweight per-client sliding-window rate limiter (zero external dependencies)."""

import threading
import time
from collections import deque


class InMemoryRateLimiter:
    """Thread-safe sliding-window limiter suitable for single-process local/prototype deployments.

    For multi-worker production hosting, pair with an edge WAF or shared store.
    """

    def __init__(self, max_requests: int, window_seconds: float = 60.0) -> None:
        self.max_requests = max(1, max_requests)
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def allow(self, key: str) -> tuple[bool, int]:
        """Return (allowed, retry_after_seconds)."""
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            bucket = self._hits.setdefault(key, deque())
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= self.max_requests:
                retry_after = max(1, int(bucket[0] + self.window_seconds - now) + 1)
                return False, retry_after
            bucket.append(now)
            # Opportunistically prune empty keys if map grows.
            if len(self._hits) > 1024:
                stale_keys = [k for k, v in self._hits.items() if not v or v[-1] <= cutoff]
                for stale_key in stale_keys:
                    del self._hits[stale_key]
            return True, 0
