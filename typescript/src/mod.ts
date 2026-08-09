/** Official TypeScript SDK for the Jobvetta jobs API. */

export const DEFAULT_BASE_URL = "https://api.jobvetta.com/v1";

export interface SearchJobsParams {
  /** Role, skill, or company keywords. */
  q?: string;
  /** Indian city, town, or state. */
  location?: string;
  /** Only jobs posted within the last 1–365 days. */
  days?: number;
  /** Number of jobs to return, from 1 to 10. */
  limit?: number;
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

export interface JobDetail extends JobSummary {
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
  created_at?: number | null;
  last_seen_date?: number | null;
}

export type FetchLike = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

export interface JobvettaOptions {
  /** API key created in the Jobvetta dashboard. */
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

  /** Search live India jobs from official employer sources. */
  async searchJobs(params: SearchJobsParams = {}): Promise<SearchJobsResponse> {
    validateIntegerRange("days", params.days, 1, 365);
    validateIntegerRange("limit", params.limit, 1, 10);

    const query = new URLSearchParams();
    appendString(query, "q", params.q);
    appendString(query, "location", params.location);
    appendNumber(query, "days", params.days);
    appendNumber(query, "limit", params.limit);

    const suffix = query.size > 0 ? `?${query.toString()}` : "";
    return await this.#request<SearchJobsResponse>(`/jobs${suffix}`);
  }

  /** Fetch full structured details for a Jobvetta job ID. */
  async getJob(jobId: string): Promise<JobDetail> {
    const normalizedJobId = jobId?.trim();
    if (!normalizedJobId) {
      throw new TypeError("jobId is required");
    }
    return await this.#request<JobDetail>(`/jobs/${encodeURIComponent(normalizedJobId)}`);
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
          "User-Agent": "jobvetta-typescript/1.0.0",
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

