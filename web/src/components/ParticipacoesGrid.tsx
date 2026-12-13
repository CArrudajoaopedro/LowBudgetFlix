import { ConteudosGrid } from "./ConteudosGrid";

export function ParticipacoesGrid({creditos}: {creditos: any[]})
{
    return (
        <div>
            {creditos.map((c) => {
                return (
                    <>
                    <h3
                    style={{
                        fontSize: "1rem",
                        fontWeight: 600,
                        color: "var(--text-secondary)",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                        marginBottom: "12px",
                        }}
                    >
                        {c[0]}
                    </h3>
                    <ConteudosGrid conteudos={c[1]}/>
                    </>
                );
            })}
        </div>
    );
}