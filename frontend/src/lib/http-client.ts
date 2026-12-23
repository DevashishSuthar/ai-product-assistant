const API_CONFIG = {
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  timeout: 30_000,
} as const

export interface FetchOptions extends Omit<RequestInit, 'headers'> {
  headers?: Record<string, string>
  /** Milliseconds to wait for the server to start answering (headers), not for a stream to finish. */
  timeout?: number
}

export class ApiError extends Error {
  readonly status: number
  /** Set by the API when one specific field caused the failure (e.g. a duplicate SKU). */
  readonly field?: string

  constructor(message: string, status: number, field?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.field = field
  }
}

const isAbortError = (e: unknown) => e instanceof DOMException && e.name === 'AbortError'

/** Turns a non-2xx response into an ApiError, using the API's `{ error, field }` body when it has one. */
const toApiError = async (response: Response): Promise<ApiError> => {
  const body = (await response.json().catch(() => ({}))) as { error?: string; field?: string }
  return new ApiError(body.error || `HTTP ${response.status} ${response.statusText}`, response.status, body.field)
}

export class HttpClient {
  private readonly baseURL: string
  private readonly defaultTimeout: number

  // Plain fields, not constructor parameter properties: tsconfig has erasableSyntaxOnly on
  constructor(baseURL: string, defaultTimeout: number = API_CONFIG.timeout) {
    this.baseURL = baseURL
    this.defaultTimeout = defaultTimeout
  }

  /**
   * fetch() with a timeout for the response headers. A caller's own `signal` (e.g. "Clear chat"
   * during a stream) also cancels the request; that case rethrows the original AbortError so the
   * caller can tell "I cancelled" apart from "the server was too slow".
   */
  private async fetchWithTimeout(path: string, init: FetchOptions, extraHeaders: Record<string, string>) {
    const { timeout = this.defaultTimeout, headers, signal: callerSignal, ...rest } = init
    const timeoutController = new AbortController()
    const timer = setTimeout(() => timeoutController.abort(), timeout)
    const signal = callerSignal ? AbortSignal.any([callerSignal, timeoutController.signal]) : timeoutController.signal

    try {
      const response = await fetch(`${this.baseURL}${path}`, {
        ...rest,
        headers: { ...extraHeaders, ...headers },
        signal,
      })
      if (!response.ok) throw await toApiError(response)
      return response
    } catch (error) {
      if (isAbortError(error) && timeoutController.signal.aborted && !callerSignal?.aborted) {
        throw new Error(`Request timeout after ${timeout}ms`)
      }
      throw error
    } finally {
      clearTimeout(timer)
    }
  }

  async request<T>(path: string, options: FetchOptions = {}): Promise<T> {
    // A FormData body needs the browser to set the multipart Content-Type (with its boundary)
    const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData
    const response = await this.fetchWithTimeout(path, options, isForm ? {} : { 'Content-Type': 'application/json' })
    return response.json() as Promise<T>
  }

  get<T>(path: string, options?: FetchOptions) {
    return this.request<T>(path, { ...options, method: 'GET' })
  }

  post<T>(path: string, data?: unknown, options?: FetchOptions) {
    return this.request<T>(path, { ...options, method: 'POST', body: data ? JSON.stringify(data) : undefined })
  }

  put<T>(path: string, data?: unknown, options?: FetchOptions) {
    return this.request<T>(path, { ...options, method: 'PUT', body: data ? JSON.stringify(data) : undefined })
  }

  patch<T>(path: string, data?: unknown, options?: FetchOptions) {
    return this.request<T>(path, { ...options, method: 'PATCH', body: data ? JSON.stringify(data) : undefined })
  }

  delete<T>(path: string, options?: FetchOptions) {
    return this.request<T>(path, { ...options, method: 'DELETE' })
  }

  /** Multipart upload (e.g. product images). Longer timeout: phone photos are several MB. */
  upload<T>(path: string, form: FormData, options?: FetchOptions) {
    return this.request<T>(path, { timeout: 60_000, ...options, method: 'POST', body: form })
  }

  /** POST whose response body is read as it arrives. Yields decoded text chunks. */
  async *stream(path: string, data?: unknown, options?: FetchOptions): AsyncGenerator<string, void, unknown> {
    const response = await this.fetchWithTimeout(
      path,
      { ...options, method: 'POST', body: data ? JSON.stringify(data) : undefined },
      { 'Content-Type': 'application/json' },
    )
    if (!response.body) throw new Error('Response body is empty')

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        yield decoder.decode(value, { stream: true })
      }
    } finally {
      reader.releaseLock()
    }
  }
}

export const httpClient = new HttpClient(API_CONFIG.baseURL, API_CONFIG.timeout)