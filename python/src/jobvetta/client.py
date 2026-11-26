"""Synchronous Jobvetta REST API client with zero third-party dependencies."""

from __future__ import annotations

import json
from typing import Any, Callable, Dict, Optional
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

from .exceptions import JobvettaError
from .types import (
    ExportJobsResponse,
    JobDetail,
    SalaryEstimateResponse,
    SearchJobsResponse,
)

DEFAULT_BASE_URL = "https://api.jobvetta.com/v1"
OpenUrl = Callable[..., Any]


class Jobvetta:
    """Client for searching and retrieving 6.5M+ live employer jobs worldwide."""

    def __init__(
        self,
        api_key: str,
        *,
        base_url: str = DEFAULT_BASE_URL,
        timeout: float = 30.0,
        opener: OpenUrl = urlopen,
    ) -> None:
        normalized_key = api_key.strip() if isinstance(api_key, str) else ""
        if not normalized_key:
            raise ValueError("Jobvetta api_key is required")

        normalized_base_url = base_url.strip().rstrip("/")
        if not normalized_base_url:
            raise ValueError("Jobvetta base_url cannot be empty")
        if timeout <= 0:
            raise ValueError("Jobvetta timeout must be greater than zero")

        self._api_key = normalized_key
        self.base_url = normalized_base_url
        self.timeout = timeout
        self._opener = opener

    def search_jobs(
        self,
        *,
        q: Optional[str] = None,
        location: Optional[str] = None,
        days: Optional[int] = None,
        limit: Optional[int] = None,
        offset: Optional[int] = None,
    ) -> SearchJobsResponse:
        """Search 6.5M+ live employer jobs across 242 countries."""
        return self._search_path("/jobs", q=q, location=location, days=days, limit=limit, offset=offset, max_limit=100)

    def search_remote_jobs(
        self,
        *,
        q: Optional[str] = None,
        location: Optional[str] = None,
        days: Optional[int] = None,
        limit: Optional[int] = None,
        offset: Optional[int] = None,
    ) -> SearchJobsResponse:
        """Search verified remote-only employer job postings."""
        return self._search_path("/jobs/remote", q=q, location=location, days=days, limit=limit, offset=offset, max_limit=100)

    def get_recent_jobs(
        self,
        *,
        q: Optional[str] = None,
        location: Optional[str] = None,
        limit: Optional[int] = None,
        offset: Optional[int] = None,
    ) -> SearchJobsResponse:
        """Fetch fresh postings published on employer sites in the last 24 hours."""
        return self._search_path("/jobs/recent", q=q, location=location, days=None, limit=limit, offset=offset, max_limit=100)

    def get_company_jobs(
        self,
        company: str,
        *,
        q: Optional[str] = None,
        location: Optional[str] = None,
        days: Optional[int] = None,
        limit: Optional[int] = None,
        offset: Optional[int] = None,
    ) -> SearchJobsResponse:
        """List active job openings for a specific employer (e.g. 'Cisco Systems', 'Datadog')."""
        norm = company.strip() if isinstance(company, str) else ""
        if not norm:
            raise ValueError("company is required")
        return self._search_path(
            f"/companies/{quote(norm, safe='')}/jobs",
            q=q, location=location, days=days, limit=limit, offset=offset, max_limit=100,
        )

    def estimate_salary(
        self,
        *,
        q: Optional[str] = None,
        location: Optional[str] = None,
        days: Optional[int] = None,
    ) -> SalaryEstimateResponse:
        """Compute real-time P10/P25/Median/P75/P90 annual salary benchmarks."""
        _validate_integer_range("days", days, 1, 365)
        params: Dict[str, str] = {}
        if q and q.strip():
            params["q"] = q.strip()
        if location and location.strip():
            params["location"] = location.strip()
        if days is not None:
            params["days"] = str(days)
        suffix = "?" + urlencode(params) if params else ""
        return self._request("/jobs/salary-estimate" + suffix)  # type: ignore[return-value]

    def export_jobs(
        self,
        *,
        q: Optional[str] = None,
        location: Optional[str] = None,
        days: Optional[int] = None,
        limit: Optional[int] = None,
        offset: Optional[int] = None,
    ) -> ExportJobsResponse:
        """High-throughput cursor pagination up to 1,000 jobs/call (Scale plan)."""
        return self._search_path("/jobs/export", q=q, location=location, days=days, limit=limit, offset=offset, max_limit=1000)

    def get_job(self, job_id: str) -> JobDetail:
        """Retrieve full 70-field structured details for a job ID (or 'latest')."""
        normalized_job_id = job_id.strip() if isinstance(job_id, str) else ""
        if not normalized_job_id:
            raise ValueError("job_id is required")
        encoded_job_id = quote(normalized_job_id, safe="")
        return self._request("/jobs/" + encoded_job_id)  # type: ignore[return-value]

    def _search_path(
        self,
        path: str,
        *,
        q: Optional[str],
        location: Optional[str],
        days: Optional[int],
        limit: Optional[int],
        offset: Optional[int],
        max_limit: int,
    ) -> Any:
        _validate_integer_range("days", days, 1, 365)
        _validate_integer_range("limit", limit, 1, max_limit)
        _validate_integer_range("offset", offset, 0, 9999)

        params: Dict[str, str] = {}
        if q and q.strip():
            params["q"] = q.strip()
        if location and location.strip():
            params["location"] = location.strip()
        if days is not None:
            params["days"] = str(days)
        if limit is not None:
            params["limit"] = str(limit)
        if offset is not None:
            params["offset"] = str(offset)

        suffix = "?" + urlencode(params) if params else ""
        return self._request(path + suffix)

    def _request(self, path: str) -> Any:
        request = Request(
            self.base_url + path,
            headers={
                "Accept": "application/json",
                "Authorization": "Bearer " + self._api_key,
                "User-Agent": "jobvetta-python/1.2.0",
            },
            method="GET",
        )

        try:
            with self._opener(request, timeout=self.timeout) as response:
                raw = response.read()
                status = getattr(response, "status", 200)
        except HTTPError as error:
            body = _decode_body(error.read())
            message = _error_message(body) or "Jobvetta request failed"
            raise JobvettaError(message, status=error.code, body=body) from error
        except URLError as error:
            raise JobvettaError("Jobvetta request failed: " + str(error.reason)) from error
        except TimeoutError as error:
            raise JobvettaError(
                "Jobvetta request timed out after " + str(self.timeout) + " seconds"
            ) from error

        body = _decode_body(raw)
        if body is None:
            raise JobvettaError("Jobvetta returned an empty response", status=status)
        return body


def _validate_integer_range(
    name: str,
    value: Optional[int],
    minimum: int,
    maximum: int,
) -> None:
    if value is None:
        return
    if isinstance(value, bool) or not isinstance(value, int):
        raise ValueError(f"{name} must be an integer from {minimum} to {maximum}")
    if value < minimum or value > maximum:
        raise ValueError(f"{name} must be an integer from {minimum} to {maximum}")


def _decode_body(raw: bytes) -> Any:
    if not raw:
        return None
    text = raw.decode("utf-8", errors="replace")
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return text


def _error_message(body: Any) -> Optional[str]:
    if isinstance(body, dict) and isinstance(body.get("error"), str):
        return body["error"]
    return None
