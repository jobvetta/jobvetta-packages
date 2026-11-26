"""Official Python client for the Jobvetta Jobs API (6.5M+ live employer jobs, 242 countries)."""

from .client import DEFAULT_BASE_URL, Jobvetta
from .exceptions import JobvettaError
from .types import (
    ExportJobsResponse,
    JobDetail,
    JobSummary,
    SalaryEstimateResponse,
    SearchJobsResponse,
)

__all__ = [
    "DEFAULT_BASE_URL",
    "ExportJobsResponse",
    "JobDetail",
    "JobSummary",
    "Jobvetta",
    "JobvettaError",
    "SalaryEstimateResponse",
    "SearchJobsResponse",
]

__version__ = "1.2.0"
