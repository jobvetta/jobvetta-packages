# Jobvetta TypeScript SDK

The official TypeScript client for the [Jobvetta API](https://www.jobvetta.com/api).
Search live India jobs gathered from official employer career pages and retrieve
full structured job details.

The same source is published as:

- [`jobvetta`](https://www.npmjs.com/package/jobvetta) on npm
- [`@jobvetta/sdk`](https://jsr.io/@jobvetta/sdk) on JSR

## Install

```sh
npm install jobvetta
```

With JSR/Deno:

```sh
deno add jsr:@jobvetta/sdk
```

## Use

```ts
import { Jobvetta } from "jobvetta";

const client = new Jobvetta({ apiKey: process.env.JOBVETTA_API_KEY! });

const results = await client.searchJobs({
  q: "react developer",
  location: "Bengaluru",
  days: 7,
  limit: 10,
});

for (const job of results.jobs) {
  console.log(`${job.title} — ${job.company}: ${job.url}`);
}

if (results.jobs[0]) {
  const detail = await client.getJob(results.jobs[0].job_id);
  console.log(detail.description);
}
```

When installing from JSR, change the import to:

```ts
import { Jobvetta } from "@jobvetta/sdk";
```

## Authentication and limits

Create a free API key in the [Jobvetta dashboard](https://www.jobvetta.com/dashboard#/mcp).
Each key includes 50 requests per UTC day, shared between the REST API and the
[hosted MCP server](https://www.jobvetta.com/mcp). Search returns at most 10
jobs per call and covers India only.

The SDK never reads environment variables itself, so it works in Node.js,
Deno, Bun, browsers, workers, and other runtimes with `fetch`. Do not expose an
API key in public browser code.

## API

### `new Jobvetta(options)`

- `apiKey` — required Jobvetta API key
- `baseUrl` — optional API base URL; defaults to `https://api.jobvetta.com/v1`
- `fetch` — optional custom `fetch` implementation
- `timeoutMs` — optional request timeout; defaults to 30 seconds

### `searchJobs(params?)`

- `q` — role, skill, or company keywords
- `location` — Indian city, town, or state
- `days` — jobs posted within 1–365 days
- `limit` — 1–10 results

### `getJob(jobId)`

Retrieves full details for a `job_id` returned by `searchJobs`.

Failed requests throw `JobvettaError`, which exposes `status` and the parsed
response `body` when available.

## License

MIT

