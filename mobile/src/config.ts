function getBaseURL()
{
    const host_ip = process.env.EXPO_PUBLIC_HOST_IP;
    if (!host_ip)
    {
        console.error("Erro: EXPO_PUBLIC_HOST_IP não está definido.");
        process.exit(1);
    }
    return `http://${host_ip}:3000`;
}

export const API_BASE_URL = getBaseURL();