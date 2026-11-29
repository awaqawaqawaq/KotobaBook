export interface HealthResponse {
  status: string
  version: string
  database: string
  time: string
}

export interface ApiError {
  code: string
  message: string
  details?: unknown
}

export async function fetchHealth(): Promise<HealthResponse> {
  const res = await fetch('/api/v1/health')
  if (!res.ok) {
    throw new Error(`API returned ${res.status}: ${res.statusText}`)
  }
  return res.json()
}
