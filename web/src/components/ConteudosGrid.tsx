import { ConteudoCard } from "./ConteudoCard";

export function ConteudosGrid({conteudos}: {conteudos: any[]})
{
    if (conteudos.length === 0)
    {
        return (
        <div className="card" style={{ textAlign: "center", padding: "40px" }}>
          <p style={{ color: "var(--text-secondary)" }}>
            Nenhum conteúdo encontrado para os filtros atuais.
          </p>
        </div>
      );
    }
    return (
        <div className="catalogo-grid">
          {conteudos.map((item) => (
            <ConteudoCard conteudo={item}/>
          ))}
        </div>
      );
}