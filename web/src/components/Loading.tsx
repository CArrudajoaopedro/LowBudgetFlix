export function Loading({text}: {text: string})
{
    return (
        <div className="container" style={{ textAlign: "center", marginTop: "60px" }}>
            <p style={{ color: "var(--text-secondary)" }}>Carregando {text}...</p>
        </div>
    );
}