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


class JobDetail(JobSummary, total=False):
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
    created_at: Optional[int]
    last_seen_date: Optional[int]

