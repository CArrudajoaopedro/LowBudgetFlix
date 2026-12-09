import { Link } from "react-router-dom"

export function ConteudoCard({conteudo}: {conteudo: any})
{
    return (<Link to={`/conteudo/${conteudo.id}`} key={conteudo.id} className="conteudo-card">
        <img
        src={conteudo.url_thumbnail || "https://placehold.co/300x450/181a20/a1a1aa?text=Sem+Capa"}
        alt={conteudo.titulo}
        />
        <div style={{ padding: "12px" }}>
        <h3 style={{ fontSize: "1rem", marginBottom: "4px" }}>{conteudo.titulo}</h3>
        <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
            {conteudo.lancamento ? new Date(conteudo.lancamento).getFullYear() : "N/A"} • {conteudo.tipo}
        </span>
        </div>
    </Link>)
}