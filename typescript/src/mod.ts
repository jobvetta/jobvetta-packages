/** Official TypeScript SDK for the Jobvetta Jobs API (6.5M+ live employer jobs, 242 countries). */

export const DEFAULT_BASE_URL = "https://api.jobvetta.com/v1";

export interface SearchJobsParams {
  /** Role, skill, department, or keyword (supports any language). */
  q?: string;
  /** City, state/province, or country across 242 countries (e.g. "New York", "London, UK", "United States", "Bengaluru"). */
  location?: string;
  /** Only jobs first published within the last 1–365 days. */
  days?: number;
  /** Number of jobs to return, from 1 to 100 (1–25 on free keys). */
  limit?: number;
  /** Pagination offset from 0 to 9,999 (0–100 on free keys). */
  offset?: number;
}

export interface ExportJobsParams extends SearchJobsParams {
  /** Batch size for /jobs/export on Scale plans (1–1,000). */
  limit?: number;
}

export interface SalaryEstimateParams {
  /** Job title or skill cohort (e.g. "software engineer"). */
  q?: string;
  /** Country, state, or city (e.g. "United States"). */
  location?: string;
  /** Lookback window in days (1–365, default 30). */
  days?: number;
}

export interface JobSummary {
  job_id: string;
  title: string;
  company: string;
  location: string;
  url: string;
  work_model?: string | null;
  employment_type?: string | null;
  salary?: unknown;
  [key: string]: unknown;
}

export interface SearchJobsResponse {
  total: number;
  jobs: JobSummary[];
  [key: string]: unknown;
}

export interface ExportJobsResponse extends SearchJobsResponse {
  next_offset: number | null;
}

export interface SalaryEstimateResponse {
  query: string | null;
  location: string | null;
  total_matching_jobs: number;
  sampled_jobs: number;
  disclosed_salary_count: number;
  currency: string | null;
  period: string;
  salary_min: number | null;
  salary_p25: number | null;
  salary_median: number | null;
  salary_p75: number | null;
  salary_max: number | null;
  sample_postings?: JobSummary[];
  [key: string]: unknown;
}

export interface JobDetail extends JobSummary {
  apply_url?: string | null;
  normalized_title?: string | null;
  description?: string | null;
  experience_level?: string | null;
  minimum_qualifications?: string[] | null;
  preferred_qualifications?: string[] | null;
  skills_required?: string[] | null;
  responsibilities?: string[] | null;
  benefits?: string[] | null;
  salary_min?: number | null;
  salary_max?: number | null;
  salary_currency?: string | null;
  date_posted?: string | null;
  created_at?: number | null;
  last_seen_date?: number | string | null;
}

export type FetchLike = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

export interface JobvettaOptions {
  /** Bearer API key from https://www.jobvetta.com/dashboard#/api (jvk_...). */
  apiKey: string;
  /** Override the REST API base URL. */
  baseUrl?: string;
  /** Supply a custom fetch implementation for tests or nonstandard runtimes. */
  fetch?: FetchLike;
  /** Abort requests after this many milliseconds. Defaults to 30 seconds. */
  timeoutMs?: number;
}

export class JobvettaError extends Error {
  readonly status: number | undefined;
  readonly body: unknown;

  constructor(message: string, options: { status?: number; body?: unknown } = {}) {
    super(message);
    this.name = "JobvettaError";
    this.status = options.status;
    this.body = options.body;
  }
}

/** Client for the authenticated Jobvetta REST API. */
export class Jobvetta {
  readonly baseUrl: string;
  readonly timeoutMs: number;

  readonly #apiKey: string;
  readonly #fetch: FetchLike;

  constructor(options: JobvettaOptions) {
    const apiKey = options.apiKey?.trim();
    if (!apiKey) {
      throw new TypeError("Jobvetta apiKey is required");
    }

    const baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).trim().replace(/\/+$/, "");
    if (!baseUrl) {
      throw new TypeError("Jobvetta baseUrl cannot be empty");
    }

    const timeoutMs = options.timeoutMs ?? 30_000;
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
      throw new RangeError("Jobvetta timeoutMs must be greater than zero");
    }

    const fetchImplementation = options.fetch ?? globalThis.fetch;
    if (typeof fetchImplementation !== "function") {
      throw new TypeError("A fetch implementation is required");
    }

    this.#apiKey = apiKey;
    this.#fetch = fetchImplementation.bind(globalThis);
    this.baseUrl = baseUrl;
    this.timeoutMs = timeoutMs;
  }

  /** Search 6.5M+ live employer job postings worldwide. */
  async searchJobs(params: SearchJobsParams = {}): Promise<SearchJobsResponse> {
    return await this.#searchPath("/jobs", params, 100);
  }

  /** Search verified remote-only employer job openings. */
  async searchRemoteJobs(params: SearchJobsParams = {}): Promise<SearchJobsResponse> {
    return await this.#searchPath("/jobs/remote", params, 100);
  }

  /** Fetch fresh job postings published on employer sites in the last 24 hours. */
  async getRecentJobs(params: Omit<SearchJobsParams, "days"> = {}): Promise<SearchJobsResponse> {
    return await this.#searchPath("/jobs/recent", params, 100);
  }

  /** List active job openings for a specific company (e.g. "Cisco Systems", "Datadog"). */
  async getCompanyJobs(company: string, params: SearchJobsParams = {}): Promise<SearchJobsResponse> {
    const norm = company?.trim();
    if (!norm) {
      throw new TypeError("company is required");
    }
    return await this.#searchPath(`/companies/${encodeURIComponent(norm)}/jobs`, params, 100);
  }

  /** Compute real-time P10/P25/Median/P75/P90 annual salary percentiles from employer disclosures. */
  async estimateSalary(params: SalaryEstimateParams = {}): Promise<SalaryEstimateResponse> {
    validateIntegerRange("days", params.days, 1, 365);
    const query = new URLSearchParams();
    appendString(query, "q", params.q);
    appendString(query, "location", params.location);
    appendNumber(query, "days", params.days);
    const suffix = query.size > 0 ? `?${query.toString()}` : "";
    return await this.#request<SalaryEstimateResponse>(`/jobs/salary-estimate${suffix}`);
  }

  /** High-throughput cursor pagination up to 1,000 jobs/call (Scale plan). */
  async exportJobs(params: ExportJobsParams = {}): Promise<ExportJobsResponse> {
    return await this.#searchPath<ExportJobsResponse>("/jobs/export", params, 1000);
  }

  /** Fetch full 70-field structured details for a Jobvetta job ID (or "latest"). */
  async getJob(jobId: string): Promise<JobDetail> {
    const normalizedJobId = jobId?.trim();
    if (!normalizedJobId) {
      throw new TypeError("jobId is required");
    }
    return await this.#request<JobDetail>(`/jobs/${encodeURIComponent(normalizedJobId)}`);
  }

  async #searchPath<T = SearchJobsResponse>(
    path: string,
    params: SearchJobsParams,
    maxLimit: number,
  ): Promise<T> {
    validateIntegerRange("days", params.days, 1, 365);
    validateIntegerRange("limit", params.limit, 1, maxLimit);
    validateIntegerRange("offset", params.offset, 0, 9999);

    const query = new URLSearchParams();
    appendString(query, "q", params.q);
    appendString(query, "location", params.location);
    appendNumber(query, "days", params.days);
    appendNumber(query, "limit", params.limit);
    appendNumber(query, "offset", params.offset);

    const suffix = query.size > 0 ? `?${query.toString()}` : "";
    return await this.#request<T>(`${path}${suffix}`);
  }

  async #request<T>(path: string): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await this.#fetch(`${this.baseUrl}${path}`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${this.#apiKey}`,
          "User-Agent": "jobvetta-typescript/1.2.0",
        },
        signal: controller.signal,
      });

      const text = await response.text();
      const body = parseResponseBody(text);

      if (!response.ok) {
        const message =
          isErrorBody(body) && body.error.trim()
            ? body.error
            : `Jobvetta request failed with status ${response.status}`;
        throw new JobvettaError(message, { status: response.status, body });
      }

      if (body === undefined) {
        throw new JobvettaError("Jobvetta returned an empty response", {
          status: response.status,
        });
      }

      return body as T;
    } catch (error) {
      if (error instanceof JobvettaError) throw error;
      if (error instanceof Error && error.name === "AbortError") {
        throw new JobvettaError(`Jobvetta request timed out after ${this.timeoutMs}ms`);
      }
      throw new JobvettaError(
        error instanceof Error ? error.message : "Jobvetta request failed",
      );
    } finally {
      clearTimeout(timeout);
    }
  }
}

function appendString(params: URLSearchParams, key: string, value: string | undefined): void {
  const normalized = value?.trim();
  if (normalized) params.set(key, normalized);
}

function appendNumber(params: URLSearchParams, key: string, value: number | undefined): void {
  if (value !== undefined) params.set(key, String(value));
}

function validateIntegerRange(
  name: string,
  value: number | undefined,
  minimum: number,
  maximum: number,
): void {
  if (value === undefined) return;
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new RangeError(`${name} must be an integer from ${minimum} to ${maximum}`);
  }
}

function parseResponseBody(text: string): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function isErrorBody(body: unknown): body is { error: string } {
  return (
    typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof (body as { error?: unknown }).error === "string"
  );
}
