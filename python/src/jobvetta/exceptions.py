"""Exceptions raised by the Jobvetta SDK."""

from typing import Any, Optional


class JobvettaError(Exception):
    """An HTTP, network, timeout, or response error from Jobvetta."""

    def __init__(
        self,
        message: str,
        *,
        status: Optional[int] = None,
        body: Any = None,
    ) -> None:
        super().__init__(message)
        self.status = status
        self.body = body

