import { API_BASE_URL } from "../config";
import { removeToken } from "./auth.service";

let onUnauthorized: (() => void) | null = null;

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

export function setOnUnauthorized(callback: () => void) {
  onUnauthorized = callback;
}

async function apiResponse(
  endpoint: string,
  options: RequestInit,
  token?: string | null,
): Promise<Response> {
  const headers = new Headers(options.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });
  } catch {
    throw new Error("Não foi possível conectar à API. Verifique a rede e o endereço do servidor.");
  }

  if (response.status === 401) {
    await removeToken();
    onUnauthorized?.();
  }

  if (!response.ok) {
    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    throw new ApiError(
      getErrorMessage(payload, `Não foi possível concluir a solicitação (HTTP ${response.status}).`),
      response.status,
    );
  }

  return response;
}

function getErrorMessage(payload: unknown, fallback: string) {
  if (typeof payload !== "object" || payload === null || !("error" in payload)) {
    return fallback;
  }

  const error = payload.error;
  if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return fallback;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const response = await apiResponse(endpoint, options, token);
  try {
    return await response.json() as T;
  } catch {
    throw new Error("A API retornou uma resposta inválida.");
  }
}

export async function apiRequestText(
  endpoint: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<string> {
  const response = await apiResponse(endpoint, options, token);
  return response.text();
}

export function getMediaUrl(path?: string | null) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}
