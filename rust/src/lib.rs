//! Async Rust access to Jobvetta's employer-sourced global job index (6.5M+ jobs across 242 countries).
//!
//! Use [`Client::search_jobs`] to filter recent openings and [`Client::get_job`]
//! to retrieve a complete structured record.

use reqwest::{StatusCode, Url};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::time::Duration;
use thiserror::Error;

/// Production Jobvetta REST API endpoint.
pub const DEFAULT_BASE_URL: &str = "https://api.jobvetta.com/v1/";

/// Version sent in the SDK user-agent header.
pub const VERSION: &str = env!("CARGO_PKG_VERSION");

const MAX_RESPONSE_BYTES: usize = 8 * 1024 * 1024;

/// Errors returned while configuring or calling Jobvetta.
#[derive(Debug, Error)]
pub enum Error {
    /// A client option or method argument is invalid.
    #[error("jobvetta: {0}")]
    Configuration(String),

    /// The HTTP request could not be completed.
    #[error("jobvetta: request failed: {0}")]
    Transport(#[from] reqwest::Error),

    /// Jobvetta returned a non-successful HTTP response.
    #[error("{message}")]
    Api {
        /// HTTP response status.
        status: StatusCode,
        /// Human-readable API error.
        message: String,
        /// Parsed JSON response or raw text.
        body: Value,
    },

    /// A successful response contained no body.
    #[error("jobvetta: API returned an empty response")]
    EmptyResponse,

    /// The response exceeded the SDK safety limit.
    #[error("jobvetta: response exceeded 8 MiB")]
    ResponseTooLarge,
}

/// Optional filters for [`Client::search_jobs`].
#[derive(Clone, Debug, Default, Eq, PartialEq)]
pub struct SearchOptions {
    /// Role, skill, company, or other keywords.
    pub query: Option<String>,
    /// City, state/province, or country across 242 countries.
    pub location: Option<String>,
    /// Only jobs posted within the last 1 to 365 days.
    pub days: Option<u16>,
    /// Number of jobs to return, from 1 to 100.
    pub limit: Option<u8>,
}

/// A compact record returned by a job search.
#[derive(Clone, Debug, Deserialize, PartialEq, Serialize)]
pub struct JobSummary {
    pub job_id: String,
    pub title: String,
    pub company: String,
    pub location: String,
    pub url: String,
    #[serde(default)]
    pub work_model: Option<String>,
    #[serde(default)]
    pub employment_type: Option<String>,
    #[serde(default)]
    pub salary: Option<Value>,
}

/// Search results and the total reported by Jobvetta.
#[derive(Clone, Debug, Deserialize, PartialEq, Serialize)]
pub struct SearchJobsResponse {
    pub total: u64,
    pub jobs: Vec<JobSummary>,
}

/// Complete structured information for an individual job.
#[derive(Clone, Debug, Deserialize, PartialEq, Serialize)]
pub struct JobDetail {
    pub job_id: String,
    pub title: String,
    pub company: String,
    pub location: String,
    pub url: String,
    #[serde(default)]
    pub work_model: Option<String>,
    #[serde(default)]
    pub employment_type: Option<String>,
    #[serde(default)]
    pub salary: Option<Value>,
    #[serde(default)]
    pub normalized_title: Option<String>,
    #[serde(default)]
    pub description: Option<String>,
    #[serde(default)]
    pub experience_level: Option<String>,
    #[serde(default)]
    pub minimum_qualifications: Option<Vec<String>>,
    #[serde(default)]
    pub preferred_qualifications: Option<Vec<String>>,
    #[serde(default)]
    pub skills_required: Option<Vec<String>>,
    #[serde(default)]
    pub responsibilities: Option<Vec<String>>,
    #[serde(default)]
    pub benefits: Option<Vec<String>>,
    #[serde(default)]
    pub salary_min: Option<f64>,
    #[serde(default)]
    pub salary_max: Option<f64>,
    #[serde(default)]
    pub salary_currency: Option<String>,
    #[serde(default)]
    pub created_at: Option<i64>,
    #[serde(default)]
    pub last_seen_date: Option<i64>,
}

/// Authenticated asynchronous Jobvetta REST API client.
#[derive(Clone, Debug)]
pub struct Client {
    api_key: String,
    base_url: Url,
    http: reqwest::Client,
}

impl Client {
    /// Creates a client for the production Jobvetta API.
    pub fn new(api_key: impl Into<String>) -> Result<Self, Error> {
        Self::with_base_url(api_key, DEFAULT_BASE_URL)
    }

    /// Creates a client with a custom API base URL.
    ///
    /// This is useful for controlled test environments. The URL must use HTTP
    /// or HTTPS and may include a path prefix.
    pub fn with_base_url(
        api_key: impl Into<String>,
        base_url: impl AsRef<str>,
    ) -> Result<Self, Error> {
        let api_key = api_key.into().trim().to_owned();
        if api_key.is_empty() {
            return Err(Error::Configuration("API key is required".into()));
        }

        let mut normalized = base_url.as_ref().trim().to_owned();
        if !normalized.ends_with('/') {
            normalized.push('/');
        }
        let base_url = Url::parse(&normalized).map_err(|_| {
            Error::Configuration("base URL must be an absolute HTTP or HTTPS URL".into())
        })?;
        if !matches!(base_url.scheme(), "http" | "https") || base_url.host().is_none() {
            return Err(Error::Configuration(
                "base URL must be an absolute HTTP or HTTPS URL".into(),
            ));
        }

        let http = reqwest::Client::builder()
            .timeout(Duration::from_secs(30))
            .user_agent(format!("jobvetta-rust/{VERSION}"))
            .build()?;

        Ok(Self {
            api_key,
            base_url,
            http,
        })
    }

    /// Searches current global employer jobs checked against official employer sources.
    pub async fn search_jobs(&self, options: &SearchOptions) -> Result<SearchJobsResponse, Error> {
        validate_range("days", options.days.map(u64::from), 1, 365)?;
        validate_range("limit", options.limit.map(u64::from), 1, 100)?;

        let mut url = self.endpoint("jobs")?;
        {
            let mut query = url.query_pairs_mut();
            if let Some(value) = normalized_option(&options.query) {
                query.append_pair("q", value);
            }
            if let Some(value) = normalized_option(&options.location) {
                query.append_pair("location", value);
            }
            if let Some(value) = options.days {
                query.append_pair("days", &value.to_string());
            }
            if let Some(value) = options.limit {
                query.append_pair("limit", &value.to_string());
            }
        }

        self.get(url).await
    }

    /// Retrieves full details for a job ID returned by [`Client::search_jobs`].
    pub async fn get_job(&self, job_id: impl AsRef<str>) -> Result<JobDetail, Error> {
        let job_id = job_id.as_ref().trim();
        if job_id.is_empty() {
            return Err(Error::Configuration("job ID is required".into()));
        }

        let mut url = self.endpoint("jobs")?;
        url.path_segments_mut()
            .map_err(|_| Error::Configuration("base URL cannot accept path segments".into()))?
            .push(job_id);
        self.get(url).await
    }

    fn endpoint(&self, path: &str) -> Result<Url, Error> {
        self.base_url
            .join(path)
            .map_err(|_| Error::Configuration("could not construct request URL".into()))
    }

    async fn get<T>(&self, url: Url) -> Result<T, Error>
    where
        T: for<'de> Deserialize<'de>,
    {
        let response = self
            .http
            .get(url)
            .bearer_auth(&self.api_key)
            .header(reqwest::header::ACCEPT, "application/json")
            .send()
            .await?;
        let status = response.status();
        let bytes = response.bytes().await?;
        if bytes.len() > MAX_RESPONSE_BYTES {
            return Err(Error::ResponseTooLarge);
        }
        if bytes.is_empty() {
            return Err(Error::EmptyResponse);
        }

        if !status.is_success() {
            let body = serde_json::from_slice::<Value>(&bytes)
                .unwrap_or_else(|_| Value::String(String::from_utf8_lossy(&bytes).into_owned()));
            let message = body
                .get("error")
                .and_then(Value::as_str)
                .filter(|message| !message.trim().is_empty())
                .map(str::to_owned)
                .unwrap_or_else(|| format!("jobvetta: request failed with status {status}"));
            return Err(Error::Api {
                status,
                message,
                body,
            });
        }

        serde_json::from_slice(&bytes).map_err(|error| {
            Error::Configuration(format!("could not decode API response: {error}"))
        })
    }
}

fn normalized_option(value: &Option<String>) -> Option<&str> {
    value
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
}

fn validate_range(name: &str, value: Option<u64>, minimum: u64, maximum: u64) -> Result<(), Error> {
    if let Some(value) = value {
        if !(minimum..=maximum).contains(&value) {
            return Err(Error::Configuration(format!(
                "{name} must be from {minimum} to {maximum}"
            )));
        }
    }
    Ok(())
}
