import io
import json
import unittest
from urllib.error import HTTPError

from jobvetta import Jobvetta, JobvettaError


class FakeResponse:
    def __init__(self, payload, status=200):
        self.payload = json.dumps(payload).encode("utf-8")
        self.status = status

    def read(self):
        return self.payload

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        return False


class JobvettaTests(unittest.TestCase):
    def test_search_jobs_sends_auth_and_normalized_query(self):
        captured = {}

        def opener(request, *, timeout):
            captured["url"] = request.full_url
            captured["authorization"] = request.get_header("Authorization")
            captured["timeout"] = timeout
            return FakeResponse({"total": 1, "jobs": []})

        client = Jobvetta("jvk_test", opener=opener)
        result = client.search_jobs(
            q="  data engineer  ",
            location=" New York ",
            days=7,
            limit=25,
            offset=50,
        )

        self.assertEqual(result, {"total": 1, "jobs": []})
        self.assertEqual(
            captured["url"],
            "https://api.jobvetta.com/v1/jobs?"
            "q=data+engineer&location=New+York&days=7&limit=25&offset=50",
        )
        self.assertEqual(captured["authorization"], "Bearer jvk_test")
        self.assertEqual(captured["timeout"], 30.0)

    def test_new_v12_endpoints(self):
        urls = []

        def opener(request, *, timeout):
            urls.append(request.full_url)
            return FakeResponse({"total": 1, "jobs": [], "next_offset": None})

        client = Jobvetta("jvk_test", opener=opener)
        client.search_remote_jobs(q="python", limit=25)
        client.get_recent_jobs(location="United States")
        client.get_company_jobs("Cisco Systems", q="engineer")
        client.estimate_salary(q="software engineer", location="United States")
        client.export_jobs(q="engineer", limit=500)

        self.assertEqual(
            urls,
            [
                "https://api.jobvetta.com/v1/jobs/remote?q=python&limit=25",
                "https://api.jobvetta.com/v1/jobs/recent?location=United+States",
                "https://api.jobvetta.com/v1/companies/Cisco%20Systems/jobs?q=engineer",
                "https://api.jobvetta.com/v1/jobs/salary-estimate?q=software+engineer&location=United+States",
                "https://api.jobvetta.com/v1/jobs/export?q=engineer&limit=500",
            ],
        )

    def test_get_job_url_encodes_id(self):
        captured = {}

        def opener(request, *, timeout):
            captured["url"] = request.full_url
            return FakeResponse(
                {
                    "job_id": "abc/123",
                    "title": "Engineer",
                    "company": "Example",
                    "location": "London, UK",
                    "url": "https://www.jobvetta.com/jobs/example",
                }
            )

        Jobvetta("jvk_test", opener=opener).get_job("abc/123")
        self.assertEqual(
            captured["url"], "https://api.jobvetta.com/v1/jobs/abc%2F123"
        )

    def test_limit_validation_happens_before_request(self):
        def opener(request, *, timeout):
            raise AssertionError("opener should not run")

        client = Jobvetta("jvk_test", opener=opener)
        with self.assertRaises(ValueError):
            client.search_jobs(limit=101)
        with self.assertRaises(ValueError):
            client.export_jobs(limit=1001)

    def test_http_errors_expose_status_and_body(self):
        def opener(request, *, timeout):
            payload = io.BytesIO(json.dumps({"error": "Invalid API key"}).encode())
            raise HTTPError(request.full_url, 401, "Unauthorized", {}, payload)

        client = Jobvetta("jvk_bad", opener=opener)
        with self.assertRaises(JobvettaError) as context:
            client.search_jobs()

        self.assertEqual(context.exception.status, 401)
        self.assertEqual(context.exception.body, {"error": "Invalid API key"})


if __name__ == "__main__":
    unittest.main()
