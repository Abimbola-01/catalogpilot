export interface HealthResponse { status: "ok"; service: "catalogpilot-api" }
export interface ApiError { error: { message: string; details?: string[] } }
