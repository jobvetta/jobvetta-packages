use jobvetta::{Client, Error, SearchOptions};
use serde_json::json;
use wiremock::matchers::{header, method, path, query_param};
use wiremock::{Mock, MockServer, ResponseTemplate};

#[test]
fn rejects_invalid_configuration() {
    assert!(matches!(Client::new("  "), Err(Error::Configuration(_))));
    assert!(matches!(
        Client::with_base_url("jvk_test", "file:///tmp/jobs"),
        Err(Error::Configuration(_))
    ));
}

#[tokio::test]
async fn searches_jobs_with_typed_filters() {
    let server = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path("/v1/jobs"))
        .and(query_param("q", "rust developer"))
        .and(query_param("location", "Bengaluru"))
        .and(query_param("days", "7"))
        .and(query_param("limit", "10"))
        .and(header("authorization", "Bearer jvk_test"))
        .and(header("accept", "application/json"))
        .and(header("user-agent", "jobvetta-rust/1.0.0"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "total": 1,
            "jobs": [{
                "job_id": "job-1",
                "title": "Rust Developer",
                "company": "Example",
                "location": "Bengaluru",
                "url": "https://www.jobvetta.com/jobs/job-1"
            }]
        })))
        .mount(&server)
        .await;

    let client = Client::with_base_url("jvk_test", format!("{}/v1", server.uri())).unwrap();
    let response = client
        .search_jobs(&SearchOptions {
            query: Some(" rust developer ".into()),
            location: Some(" Bengaluru ".into()),
            days: Some(7),
            limit: Some(10),
        })
        .await
        .unwrap();

    assert_eq!(response.total, 1);
    assert_eq!(response.jobs[0].title, "Rust Developer");
}

#[tokio::test]
async fn encodes_job_ids_and_surfaces_api_errors() {
    let server = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path("/v1/jobs/abc%2F123"))
        .respond_with(ResponseTemplate::new(404).set_body_json(json!({"error": "Job not found"})))
        .mount(&server)
        .await;

    let client = Client::with_base_url("jvk_test", format!("{}/v1", server.uri())).unwrap();
    let error = client.get_job("abc/123").await.unwrap_err();

    match error {
        Error::Api {
            status, message, ..
        } => {
            assert_eq!(status.as_u16(), 404);
            assert_eq!(message, "Job not found");
        }
        other => panic!("expected API error, got {other:?}"),
    }
}

#[tokio::test]
async fn validates_search_ranges_before_requesting() {
    let client = Client::new("jvk_test").unwrap();
    let error = client
        .search_jobs(&SearchOptions {
            days: Some(366),
            ..SearchOptions::default()
        })
        .await
        .unwrap_err();

    assert!(matches!(error, Error::Configuration(_)));
}
