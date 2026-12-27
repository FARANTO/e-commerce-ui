const API_BASE_URL =
  typeof window === "undefined"
    ? process.env.API_INTERNAL_URL ??
      process.env.NEXT_PUBLIC_API_URL ??
      "http://localhost:4000/api"
    : process.env.NEXT_PUBLIC_API_URL ?? "/api";

type ApiErrorPayload = {
  error?: string;
};

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiRequest<ResponseType>(
  path: string,
  init: RequestInit = {}
): Promise<ResponseType> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError(
      "The store service is unavailable. Make sure the backend is running.",
      0
    );
  }

  const responseText = await response.text();
  let payload: ApiErrorPayload | undefined;
  if (responseText) {
    try {
      payload = JSON.parse(responseText) as ApiErrorPayload;
    } catch {
      throw new ApiError(
        `The store service returned an unexpected response (${response.status}).`,
        response.status
      );
    }
  }

  if (!response.ok) {
    throw new ApiError(
      payload?.error ?? "The request could not be completed.",
      response.status
    );
  }

  return payload as ResponseType;
}
