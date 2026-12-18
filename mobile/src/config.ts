function getBaseURL()
{
    const api_url = process.env.EXPO_PUBLIC_API_URL;
    if (!api_url)
    {
        throw new Error("EXPO_PUBLIC_API_URL não está definido.");
    }
    return api_url;
}

export const API_BASE_URL = getBaseURL();