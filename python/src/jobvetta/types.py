"""Typed response dictionaries returned by the Jobvetta API."""

from typing import Any, List, Optional, TypedDict


class _JobSummaryOptional(TypedDict, total=False):
    work_model: Optional[str]
    employment_type: Optional[str]
    salary: Any


class JobSummary(_JobSummaryOptional):
    job_id: str
    title: str
    company: str
    location: str
    url: str


class SearchJobsResponse(TypedDict):
    total: int
    jobs: List[JobSummary]


class ExportJobsResponse(SearchJobsResponse):
    next_offset: Optional[int]


class SalaryEstimateResponse(TypedDict, total=False):
    query: Optional[str]
    location: Optional[str]
    total_matching_jobs: int
    sampled_jobs: int
    disclosed_salary_count: int
    currency: Optional[str]
    period: str
    salary_min: Optional[int]
    salary_p25: Optional[int]
    salary_median: Optional[int]
    salary_p75: Optional[int]
    salary_max: Optional[int]
    sample_postings: List[JobSummary]


class JobDetail(JobSummary, total=False):
    apply_url: Optional[str]
    normalized_title: Optional[str]
    description: Optional[str]
    experience_level: Optional[str]
    minimum_qualifications: Optional[List[str]]
    preferred_qualifications: Optional[List[str]]
    skills_required: Optional[List[str]]
    responsibilities: Optional[List[str]]
    benefits: Optional[List[str]]
    salary_min: Optional[float]
    salary_max: Optional[float]
    salary_currency: Optional[str]
    date_posted: Optional[str]
    created_at: Optional[int]
    last_seen_date: Optional[Any]
