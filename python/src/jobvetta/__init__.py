"""Official Python client for the Jobvetta jobs API."""

from .client import DEFAULT_BASE_URL, Jobvetta
from .exceptions import JobvettaError
from .types import JobDetail, JobSummary, SearchJobsResponse

__all__ = [
    "DEFAULT_BASE_URL",
    "JobDetail",
    "JobSummary",
    "Jobvetta",
    "JobvettaError",
    "SearchJobsResponse",
]

__version__ = "1.0.0"

