import { getToken, removeToken } from "./auth.service";

const API_URL = import.meta.env.VITE_API_URL || "";

let onUnauthorizedCallback: (() => void) | null = null;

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