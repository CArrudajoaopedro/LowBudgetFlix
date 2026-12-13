import { ArtistaCard } from "./ArtistaCard"

export function ArtistasGrid({artistas}: {artistas: any[]})
{
    return (artistas.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "40px" }}>
          <p style={{ color: "var(--text-secondary)" }}>
            Nenhum artista encontrado.
          </p>
        </div>
      ) : (
        <div className="artistas-grid">
          {artistas.map((artista) => <ArtistaCard artista={artista}/>)}
        </div>
      ))
}