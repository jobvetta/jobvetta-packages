import assert from "node:assert/strict";
import test from "node:test";

import { Jobvetta, JobvettaError } from "../dist/mod.js";

test("searchJobs sends authenticated, normalized query parameters up to limit 100", async () => {
  let captured;
  const client = new Jobvetta({
    apiKey: "jvk_test",
    fetch: async (url, init) => {
      captured = { url: String(url), init };
      return new Response(JSON.stringify({ total: 1, jobs: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    },
  });

  const result = await client.searchJobs({
    q: "  data engineer  ",
    location: " New York ",
    days: 7,
    limit: 25,
    offset: 50,
  });

  assert.deepEqual(result, { total: 1, jobs: [] });
  assert.equal(
    captured.url,
    "https://api.jobvetta.com/v1/jobs?q=data+engineer&location=New+York&days=7&limit=25&offset=50",
  );
  assert.equal(captured.init.headers.Authorization, "Bearer jvk_test");
});

test("new v1.2 endpoints route cleanly (remote, recent, company, salary-estimate, export)", async () => {
  const urls = [];
  const client = new Jobvetta({
    apiKey: "jvk_test",
    fetch: async (url) => {
      urls.push(String(url));
      return new Response(JSON.stringify({ total: 1, jobs: [], next_offset: null }), {
        status: 200,
      });
    },
  });

  await client.searchRemoteJobs({ q: "python", limit: 25 });
  await client.getRecentJobs({ location: "United States" });
  await client.getCompanyJobs("Cisco Systems", { q: "engineer" });
  await client.estimateSalary({ q: "software engineer", location: "United States" });
  await client.exportJobs({ q: "engineer", limit: 500 });

  assert.deepEqual(urls, [
    "https://api.jobvetta.com/v1/jobs/remote?q=python&limit=25",
    "https://api.jobvetta.com/v1/jobs/recent?location=United+States",
    "https://api.jobvetta.com/v1/companies/Cisco%20Systems/jobs?q=engineer",
    "https://api.jobvetta.com/v1/jobs/salary-estimate?q=software+engineer&location=United+States",
    "https://api.jobvetta.com/v1/jobs/export?q=engineer&limit=500",
  ]);
});

test("getJob URL-encodes the job ID", async () => {
  let capturedUrl;
  const client = new Jobvetta({
    apiKey: "jvk_test",
    fetch: async (url) => {
      capturedUrl = String(url);
      return new Response(
        JSON.stringify({
          job_id: "abc/123",
          title: "Engineer",
          company: "Example",
          location: "New York",
          url: "https://www.jobvetta.com/jobs/example",
        }),
      );
    },
  });

  await client.getJob("abc/123");
  assert.equal(capturedUrl, "https://api.jobvetta.com/v1/jobs/abc%2F123");
});

test("validation rejects unsupported limits without making a request", async () => {
  const client = new Jobvetta({
    apiKey: "jvk_test",
    fetch: async () => {
      throw new Error("fetch should not run");
    },
  });

  await assert.rejects(() => client.searchJobs({ limit: 101 }), RangeError);
  await assert.rejects(() => client.exportJobs({ limit: 1001 }), RangeError);
});

test("API errors expose the status and parsed response", async () => {
  const client = new Jobvetta({
    apiKey: "jvk_bad",
    fetch: async () =>
      new Response(JSON.stringify({ error: "Invalid API key" }), { status: 401 }),
  });

  await assert.rejects(
    () => client.searchJobs(),
    (error) => {
      assert.ok(error instanceof JobvettaError);
      assert.equal(error.status, 401);
      assert.deepEqual(error.body, { error: "Invalid API key" });
      return true;
    },
  );
});
