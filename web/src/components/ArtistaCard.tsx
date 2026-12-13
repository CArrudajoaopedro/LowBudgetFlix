import { Link } from "react-router-dom";

export function ArtistaCard({artista}: {artista: any})
{
    return (
        <Link to={`/artistas/${artista.id}`}>
            <article key={artista.id} className="card artista-card">
                <div className="artista-header">
                    <img
                        src={
                            artista.url_foto ||
                            `https://placehold.co/120x120/181a20/a1a1aa?text=${encodeURIComponent(
                            artista.nome.charAt(0)
                            )}`
                        }
                        alt={artista.nome}
                        className="artista-avatar"
                    />
                    <div>
                        <h2 style={{ fontSize: "1.15rem", fontWeight: 700 }}>{artista.nome}</h2>
                    </div>
                </div>
            </article>
        </Link>
    );
}