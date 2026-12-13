import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiFetch } from "../services/api";
import { Navbar } from "../components/Navbar";
import { Loading } from "../components/Loading";
import { ParticipacoesGrid } from "../components/ParticipacoesGrid";

export function ArtistaPage() {
  const { id } = useParams<{ id: string }>();
  const [artista, setArtista] = useState<any>(null);
  const [creditos, setCreditos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!id) return;

    const carregarArtista = async () => {
      setLoading(true);
      setErro("");
      try {
        const [artistaResponse, creditosResponse] = await Promise.all([
          apiFetch(`/api/artistas/${id}`),
          apiFetch(`/api/artistas/${id}/creditos`),
        ]);

        if (!artistaResponse.ok) {
          throw new Error("Artista não encontrado.");
        }

        const artistaData = await artistaResponse.json();
        setArtista(artistaData);

        if (creditosResponse.ok) {
          const creditosData = await creditosResponse.json();
          setCreditos(Object.entries(creditosData.participacoes ?? {}));
        }
      } catch (err) {
        setErro(err instanceof Error ? err.message : "Erro ao carregar o artista.");
      } finally {
        setLoading(false);
      }
    };

    carregarArtista();
  }, [id]);

  if (loading) {
    return <Loading text="artista" />;
  }

  if (!artista) {
    return (
      <div className="container">
        <Navbar />
        <p className="error-msg" style={{ marginTop: "24px" }}>
          {erro || "Artista não encontrado."}
        </p>
      </div>
    );
  }

  const dataNascimento = artista.nascimento
    ? new Date(artista.nascimento).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      })
    : null;

  return (
    <div className="container">
      <Navbar />

      <div style={{ margin: "20px 0" }}>
        <Link to="/artistas" className="btn btn-secondary">
          ← Voltar para Artistas
        </Link>
      </div>

      {erro && <p className="error-msg" style={{ marginBottom: "16px" }}>{erro}</p>}

      {/* Hero / Cartão de Perfil do Artista */}
      <section className="card artista-hero">
        <img
          src={
            artista.url_foto ||
            `https://placehold.co/240x240/181a20/a1a1aa?text=${encodeURIComponent(
              artista.nome.charAt(0).toUpperCase()
            )}`
          }
          alt={artista.nome}
          className="artista-hero-foto"
        />

        <div className="artista-hero-info">
          <h1 className="artista-hero-nome">{artista.nome}</h1>

          {/* Badges de Metadados */}
          <div className="artista-meta-badges">
            {artista.nacionalidade && (
              <span className="meta-badge">{artista.nacionalidade}</span>
            )}
            {dataNascimento && (
              <span className="meta-badge">Nascimento: {dataNascimento}</span>
            )}
          </div>

          {artista.biografia && (
            <p className="artista-hero-bio">{artista.biografia}</p>
          )}
        </div>
      </section>

      {/* Filmografia / Participações */}
      <section style={{ marginTop: "36px" }}>
        <h2 className="section-title">Filmografia e Participações</h2>
        <ParticipacoesGrid creditos={creditos} />
      </section>
    </div>
  );
}