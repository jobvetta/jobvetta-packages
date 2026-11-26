# Jobvetta TypeScript SDK (`v1.2.0`)

Official zero-dependency TypeScript / JavaScript client for the [Jobvetta Jobs API](https://www.jobvetta.com/api): search **6.5M+ live job openings** across **238,000+ official employer career sites** in **242 countries**, hydrate 70-field job details & skills, estimate salaries (`P10–P90`), and query company hiring signals.

Published on:
- **npm:** [`jobvetta`](https://www.npmjs.com/package/jobvetta)
- **JSR:** [`@jobvetta/sdk`](https://jsr.io/@jobvetta/sdk)

## Install

```sh
npm install jobvetta
# or Deno / JSR:
deno add jsr:@jobvetta/sdk
```

## Quickstart

```ts
import { Jobvetta } from "jobvetta";

const client = new Jobvetta({ apiKey: process.env.JOBVETTA_API_KEY! });

// 1. Search live employer postings worldwide
const results = await client.searchJobs({
  q: "data engineer",
  location: "New York",
  days: 7,
  limit: 25,
});

// 2. Hydrate full 70-field job description, skills & qualifications
if (results.jobs[0]) {
  const detail = await client.getJob(results.jobs[0].job_id);
  console.log(detail.title, detail.skills_required, detail.salary);
}

// 3. Remote jobs, 24h recent jobs, company hiring signals & salary benchmarks
const remote = await client.searchRemoteJobs({ q: "rust", limit: 25 });
const recent = await client.getRecentJobs({ q: "machine learning", location: "United States" });
const cisco = await client.getCompanyJobs("Cisco Systems", { q: "security" });
const pay = await client.estimateSalary({ q: "software engineer", location: "United States" });
console.log(`Median pay: ${pay.currency} ${pay.salary_median}`);
```

## Authentication & Free Tier

Generate a free Bearer key (`25 requests / UTC day`, no card required) on the [Jobvetta dashboard](https://www.jobvetta.com/dashboard#/api), or subscribe via [RapidAPI](https://rapidapi.com/samarora/api/jobvetta-jobs) / [Apify Store](https://apify.com/jobvetta/job-vetta-jobs-search-api). Works in Node.js 18+, Deno, Bun, Cloudflare Workers, and Vercel Edge.

## License

MIT
