import { getToken, removeToken } from "./auth.service";

const API_URL = import.meta.env.VITE_API_URL || "";

let onUnauthorizedCallback: (() => void) | null = null;

function isRecord(value: unknown): value is Record<string, unknown>
{
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function formatValidationErrors(value: unknown): string | undefined
{
    if (Array.isArray(value))
    {
        const messages = value.flatMap((item) => {
            if (!isRecord(item)) return [];
            const field = typeof item.campo === "string" ? item.campo : "";
            const message = typeof item.mensagem === "string"
                ? item.mensagem
                : typeof item.message === "string" ? item.message : "";
            return message ? [field ? `${field}: ${message}` : message] : [];
        });
        return messages.length ? messages.join(" | ") : undefined;
    }

    if (isRecord(value))
    {
        const messages = Object.entries(value).flatMap(([field, fieldErrors]) => {
            const errors = Array.isArray(fieldErrors) ? fieldErrors : [fieldErrors];
            return errors
                .filter((message): message is string => typeof message === "string")
                .map((message) => `${field}: ${message}`);
        });
        return messages.length ? messages.join(" | ") : undefined;
    }

    return undefined;
}

export function getApiErrorMessage(payload: unknown, fallback: string): string
{
    if (!isRecord(payload)) return fallback;

    if (isRecord(payload.error) && typeof payload.error.message === "string")
    {
        return payload.error.message;
    }
    if (typeof payload.message === "string") return payload.message;
    if (typeof payload.erro === "string") return payload.erro;

    return formatValidationErrors(payload.detalhes)
        ?? formatValidationErrors(payload.errors)
        ?? fallback;
}

export function setOnUnauthorizedCallback(callback: () => void)
{
    onUnauthorizedCallback = callback;
}

export async function apiFetch(endpoint: string, options: RequestInit = {})
{
    const token = getToken();
    const headers = new Headers(options.headers);
    if (token)
    {
        headers.set("Authorization", `Bearer ${token}`);
    }
    if (options.body && !(options.body instanceof FormData) && !headers.has("Content-type"))
    {
        headers.set("Content-type", "application/json");
    }
    const response = await fetch(
        `${API_URL}${endpoint}`,
        {
            ...options,
            headers,
            cache: "no-store"
        }
    );
    if (response.status === 401)
    {
        removeToken();
        if (onUnauthorizedCallback && window.location.pathname !== "/auth/login")
        {
            onUnauthorizedCallback();
        }
    }
    return response;
}