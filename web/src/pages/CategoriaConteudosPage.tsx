import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiFetch } from "../services/api";
import { Navbar } from "../components/Navbar";
import { Pagination } from "../components/Pagination";
import { CategorySidebar } from "../components/CategoriasSidebar";
import { ConteudosGrid } from "../components/ConteudosGrid";

export function CategoriaConteudosPage() {
  const { id } = useParams<{ id: string }>();

  const [conteudos, setConteudos] = useState<any[]>([]);
  const [nomeCategoria, setNomeCategoria] = useState("");
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(0);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  // Reseta busca e página sempre que trocar de categoria pela URL
  useEffect(() => {
    setPagina(1);
    setBusca("");
  }, [id]);

  useEffect(() => {
    if (!id) return;

    async function carregarConteudosDaCategoria() {
      setLoading(true);
      setErro("");

      try {
        const filters = [
          `skip=${pagina - 1}`,
          "limit=1", // ajuste para o limite desejado (ex: limit=12)
        ];

        if (busca.trim()) {
          filters.push(`titulo=${encodeURIComponent(busca.trim())}`);
        }

        const response = await apiFetch(
          `/api/categorias/${id}/conteudos?${filters.join("&")}`
        );

        const categoriaResponse = await apiFetch(`/api/categorias/${id}`);
        if (categoriaResponse.ok)
        {
          const categoriaDados = await categoriaResponse.json();
          setNomeCategoria(categoriaDados.nome)
        }

        if (!response.ok) {
          throw new Error("Não foi possível carregar os conteúdos desta categoria.");
        }

        const dados = await response.json();

        setConteudos(dados.conteudos ?? []);
        setTotalPaginas(dados.totalPaginas ?? 1);
        setPagina((atual) => Math.min(atual, Math.max(dados.totalPaginas ?? 1, 1)));
      } catch (err) {
        setErro(err instanceof Error ? err.message : "Erro ao carregar a categoria.");
        setConteudos([]);
      } finally {
        setLoading(false);
      }
    }

    carregarConteudosDaCategoria();
  }, [id, busca, pagina]);

  const onMudarPagina = (novaPagina: number) => {
    setPagina(Math.min(Math.max(novaPagina, 1), Math.max(totalPaginas, 1)));
  };

  if (loading) {
    return (
      <div className="container" style={{ textAlign: "center", marginTop: "60px" }}>
        <p style={{ color: "var(--text-secondary)" }}>Carregando conteúdos da categoria...</p>
      </div>
    );
  }

  return (
    <div className="container">
      <Navbar />

      {/* Cabeçalho da Categoria + Voltar ao catálogo geral */}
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
          {nomeCategoria ? `Categoria: ${nomeCategoria}` : "Conteúdos da Categoria"}
        </h1>

        <Link to="/" className="btn btn-secondary">
          ← Ver catálogo completo
        </Link>
      </div>

      {/* Barra de Busca e Menu Lateral */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "28px", flexWrap: "wrap", alignItems: "center" }}>
        <CategorySidebar />

        <input
          type="text"
          className="input"
          placeholder="Buscar dentro desta categoria..."
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value);
            setPagina(1);
          }}
          style={{ flex: 1, minWidth: "240px" }}
        />
      </div>

      {erro && <p className="error-msg" style={{ marginBottom: "16px" }}>{erro}</p>}

      {/* Grade de Conteúdos */}
      <ConteudosGrid conteudos={conteudos} />
      <Pagination paginaAtual={pagina} totalPaginas={totalPaginas} onMudarPagina={onMudarPagina} />
    </div>
  );
}