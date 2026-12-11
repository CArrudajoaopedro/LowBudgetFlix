import { ConteudosGrid } from "./ConteudosGrid";

export function CreditosGrid({creditos}: {creditos: any[]})
{
    return (
        <div>
            {creditos.map((c) => {
                return (
                    <>
                    <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>
                        {c[0]}
                    </h1>
                    <ConteudosGrid conteudos={c[1]}/>
                    </>
                );
            })}
        </div>
    );
}