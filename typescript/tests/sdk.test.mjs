import assert from "node:assert/strict";
import test from "node:test";

import { Jobvetta, JobvettaError } from "../dist/mod.js";

test("searchJobs sends authenticated, normalized query parameters", async () => {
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
    q: "  react developer  ",
    location: " Bengaluru ",
    days: 7,
    limit: 10,
  });

  assert.deepEqual(result, { total: 1, jobs: [] });
  assert.equal(
    captured.url,
    "https://api.jobvetta.com/v1/jobs?q=react+developer&location=Bengaluru&days=7&limit=10",
  );
  assert.equal(captured.init.headers.Authorization, "Bearer jvk_test");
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
          location: "India",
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

  await assert.rejects(() => client.searchJobs({ limit: 11 }), RangeError);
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

