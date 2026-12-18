import { useEffect, useState } from "react";
import { apiFetch, getApiErrorMessage } from "../services/api";
import { Navbar } from "../components/Navbar";
import { Pagination } from "../components/Pagination";
import { ArtistasGrid } from "../components/ArtistasGrid";
import { Loading } from "../components/Loading";

export function ArtistasPage() {
  const [artistas, setArtistas] = useState<any[]>([]);
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarArtistas() {
      setLoading(true);
      setErro("");

      try {
        const filters = [`skip=${pagina - 1}`, "limit=50"];

        if (busca.trim()) {
          filters.push(`nome=${encodeURIComponent(busca.trim())}`);
        }

        const response = await apiFetch(`/api/artistas?${filters.join("&")}`);

        if (!response.ok) {
          const payload = await response.json().catch(() => undefined);
          throw new Error(getApiErrorMessage(payload, "Não foi possível carregar a lista de artistas."));
        }

        const dados = await response.json();

        const lista = Array.isArray(dados) ? dados : dados.artistas ?? dados.data ?? [];
        const total = dados.totalPaginas ?? 1;

        setArtistas(lista);
        setTotalPaginas(total);
        setPagina((atual) => Math.min(atual, Math.max(total, 1)));
      } catch (err) {
        setErro(err instanceof Error ? err.message : "Erro ao carregar artistas.");
        setArtistas([]);
      } finally {
        setLoading(false);
      }
    }

    const timer = setTimeout(carregarArtistas, 250);
    return () => clearTimeout(timer);
  }, [busca, pagina]);

  const onMudarPagina = (novaPagina: number) => {
    setPagina(Math.min(Math.max(novaPagina, 1), Math.max(totalPaginas, 1)));
  };

  if (loading) {
    return <Loading text="artistas"/>;
  }

  return (
    <div className="container">
      <Navbar />

      <div style={{ margin: "24px 0 16px" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>Artistas e Elenco</h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginTop: "4px" }}>
          Explore atores, diretores e suas participações no catálogo
        </p>
      </div>

      {/* Barra de Busca */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "28px" }}>
        <input
          type="text"
          className="input"
          placeholder="Buscar artista por nome..."
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value);
            setPagina(1);
          }}
          style={{ flex: 1 }}
        />
      </div>

      {erro && <p className="error-msg" style={{ marginBottom: "16px" }}>{erro}</p>}

      {/* Lista de Artistas */}
      <ArtistasGrid artistas={artistas}/>
      <Pagination paginaAtual={pagina} totalPaginas={totalPaginas} onMudarPagina={onMudarPagina} />
    </div>
  );
}