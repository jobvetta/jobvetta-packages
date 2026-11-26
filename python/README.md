# Jobvetta Python SDK (`v1.2.0`)

Official zero-dependency Python client for the [Jobvetta Jobs API](https://www.jobvetta.com/api): search **6.5M+ live job openings** across **238,000+ official employer career portals** in **242 countries**, hydrate full 70-field job details & skills, estimate salaries (`P10–P90`), and query company hiring signals.

## Install

```sh
python -m pip install jobvetta
```

## Quickstart

```python
import os
from jobvetta import Jobvetta

client = Jobvetta(api_key=os.environ["JOBVETTA_API_KEY"])

# 1. Search live employer postings worldwide
results = client.search_jobs(
    q="data engineer",
    location="New York",
    days=7,
    limit=25,
)

for job in results["jobs"]:
    print(f'{job["title"]} — {job["company"]} ({job["location"]}): {job["url"]}')

# 2. Hydrate full 70-field job description, qualifications & skills
if results["jobs"]:
    detail = client.get_job(results["jobs"][0]["job_id"])
    print(detail.get("skills_required"), detail.get("salary"))

# 3. Remote roles, 24h recent jobs, company hiring signals & salary benchmarks
remote = client.search_remote_jobs(q="python", limit=25)
recent = client.get_recent_jobs(q="machine learning", location="United States")
cisco = client.get_company_jobs("Cisco Systems", q="security")
pay = client.estimate_salary(q="software engineer", location="United States")
print("Median pay:", pay.get("currency"), pay.get("salary_median"))
```

## Authentication & Free Tier

Generate a free Bearer key (`25 requests / UTC day`, no credit card required) on the [Jobvetta dashboard](https://www.jobvetta.com/dashboard#/api), or connect via [RapidAPI](https://rapidapi.com/samarora/api/jobvetta-jobs) or [Apify Store](https://apify.com/jobvetta/job-vetta-jobs-search-api).

## License

MIT
