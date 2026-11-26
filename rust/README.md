# Jobvetta for Rust

An asynchronous client for Rust services that need structured job-search data
without carrying raw HTTP and JSON handling through the application. It queries
Jobvetta's global-focused index, which is assembled from official employer career
sources.

## Install

```toml
[dependencies]
jobvetta = "1.2.0"
```

The client uses Tokio-compatible async I/O and rustls-backed TLS by default.

## Use

```rust,no_run
use jobvetta::{Client, SearchOptions};

#[tokio::main]
async fn main() -> Result<(), jobvetta::Error> {
    let client = Client::new(std::env::var("JOBVETTA_API_KEY").unwrap())?;
    let jobs = client
        .search_jobs(&SearchOptions {
            query: Some("rust developer".into()),
            location: Some("Bengaluru".into()),
            days: Some(7),
            limit: Some(10),
        })
        .await?;

    for job in jobs.jobs {
        println!("{} — {}: {}", job.title, job.company, job.url);
    }

    Ok(())
}
```

Create a free API key in the [Jobvetta dashboard](https://www.jobvetta.com/dashboard#/mcp).
Each key includes 50 requests per UTC day, shared between the REST API and the
[hosted MCP server](https://www.jobvetta.com/mcp). Searches cover global and
return up to 10 records per call.

## API

- `Client::new(api_key)` creates a client for the production API.
- `Client::with_base_url(api_key, url)` supports controlled test environments.
- `Client::search_jobs(&options)` filters by query, location, posting age, and limit.
- `Client::get_job(job_id)` retrieves the complete structured job record.
- `Error::Api` preserves the HTTP status, readable message, and response body.

## License

MIT
