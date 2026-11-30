// Error de la API con el formato de apiErrorSchema (docs/api.md):
// { error: { code, message, details }, traceId }.
export type FieldErrors = Record<string, string[] | undefined>;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  // En un 400 de validación, details trae los errores por campo.
  get fieldErrors(): FieldErrors {
    const d = this.details;
    return d && typeof d === 'object' && !Array.isArray(d) ? (d as FieldErrors) : {};
  }
}

export async function toApiError(res: Response): Promise<ApiError> {
  const body: unknown = await res.json().catch(() => null);
  const error = (body as { error?: { code?: string; message?: string; details?: unknown } } | null)
    ?.error;
  return new ApiError(
    res.status,
    error?.code ?? 'HTTP_ERROR',
    error?.message ?? `Error ${res.status}`,
    error?.details,
  );
}
