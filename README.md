# Jobvetta Official SDKs (`v1.2.0`)

Official client libraries for the [Jobvetta Jobs API](https://www.jobvetta.com/api): search **6.5M+ active job openings** across **238,000+ official employer career portals** in **242 countries** in ~0.3 seconds, hydrate 70-field structured job descriptions & skills, benchmark compensation (`P10–P90`), and track company hiring signals.

| Registry | Package | Source |
| --- | --- | --- |
| npm | [`jobvetta`](https://www.npmjs.com/package/jobvetta) (`v1.2.0`) | [`typescript/`](./typescript/) |
| JSR | [`@jobvetta/sdk`](https://jsr.io/@jobvetta/sdk) (`v1.2.0`) | [`typescript/`](./typescript/) |
| PyPI | [`jobvetta`](https://pypi.org/project/jobvetta/) (`v1.2.0`) | [`python/`](./python/) |
| Go | [`github.com/jobvetta/jobvetta-go`](https://pkg.go.dev/github.com/jobvetta/jobvetta-go) (`v1.2.0`) | [`jobvetta/jobvetta-go`](https://github.com/jobvetta/jobvetta-go) |
| Swift Package Manager | [`jobvetta-swift`](https://github.com/jobvetta/jobvetta-swift) (`1.2.0`) | [`jobvetta/jobvetta-swift`](https://github.com/jobvetta/jobvetta-swift) |
| JitPack (Java 17+) | [`com.github.jobvetta:jobvetta-java`](https://jitpack.io/#jobvetta/jobvetta-java) (`v1.2.0`) | [`jobvetta/jobvetta-java`](https://github.com/jobvetta/jobvetta-java) |

## API Contract (`v1.2.0`)

- **Base URL:** `https://api.jobvetta.com/v1` (or `https://jobvetta-jobs.p.rapidapi.com` via [RapidAPI](https://rapidapi.com/samarora/api/jobvetta-jobs))
- **Authentication:** `Authorization: Bearer jvk_...`
- **Coverage:** **6.5M+ active postings**, **238,000+ employers**, **242 countries & territories** (`78.8%` re-verified on employer sites in `<24h`)
- **Endpoints:** `GET /jobs`, `GET /jobs/{job_id}`, `GET /jobs/remote`, `GET /jobs/recent`, `GET /companies/{company}/jobs`, `GET /jobs/salary-estimate`, `GET /jobs/export`
- **Free Tier:** `25 requests / UTC day` (no credit card required) — get a free key on the [Jobvetta dashboard](https://www.jobvetta.com/dashboard#/api) or [RapidAPI](https://rapidapi.com/samarora/api/jobvetta-jobs).
