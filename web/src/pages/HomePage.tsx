import { useEffect, useState } from "react";
import { apiFetch } from "../services/api";
import { Navbar } from "../components/Navbar";
import { Pagination } from "../components/Pagination";
import { CategorySidebar } from "../components/CategoriasSidebar";
import { ConteudosGrid } from "../components/ConteudosGrid";

export function HomePage() {
  const [conteudos, setConteudos] = useState<any[]>([]);
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(0);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarCatalogo() {
      try {
        const filters = [
          `skip=${pagina - 1}`,
          "limit=1"
        ];
        if (busca.trim())
        {
          filters.push(`titulo=${encodeURI(busca.trim())}`);
        }
        const listaConteudosResponse = await apiFetch(`/api/conteudos?${filters.join("&")}`);
        const listaConteudos = await listaConteudosResponse.json();
        setConteudos(listaConteudos.conteudos);
        setTotalPaginas(listaConteudos.totalPaginas);
        setPagina((atual) => Math.min(atual, Math.max(listaConteudos.totalPaginas, 1)));
      } catch (err) {
        setErro(err instanceof Error ? err.message : "Erro ao carregar o catálogo.");
      } finally {
        setLoading(false);
      }
    }

    carregarCatalogo();
  }, [busca, pagina]);

  const onMudarPagina = (novaPagina: number) => {
    setPagina(Math.min(Math.max(novaPagina, 1), Math.max(totalPaginas, 1)));
  };

  if (loading) {
    return (
      <div className="container" style={{ textAlign: "center", marginTop: "60px" }}>
        <p style={{ color: "var(--text-secondary)" }}>Carregando catálogo...</p>
      </div>
    );
  }

  return (
    <div className="container">
      <Navbar/>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            margin: "24px 0 16px",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>
            Catalogo completo
          </h1>
        </div>
      {/* Barra de Busca e Filtro */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "28px", flexWrap: "wrap" }}>
        <CategorySidebar/>
        
        <input
          type="text"
          className="input"
          placeholder="Buscar filmes ou séries..."
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value);
            setPagina(1);
          }}
          style={{ flex: 1, minWidth: "240px" }}
        />
      </div>

      {erro && <p className="error-msg">{erro}</p>}

      {/* Grade de Conteúdos */}
      <ConteudosGrid conteudos={conteudos}/>
      <Pagination paginaAtual={pagina} totalPaginas={totalPaginas} onMudarPagina={onMudarPagina}/>
    </div>
  );
}