import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../services/api";
import { Navbar } from "../components/Navbar";
import { Pagination } from "../components/Pagination";

export function HomePage() {
  const [conteudos, setConteudos] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(0);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<number | "TODAS">("TODAS");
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
        const [listaConteudosResponse, listaCategoriasResponse] = await Promise.all([
          apiFetch(`/api/conteudos?${filters.join("&")}`),
          apiFetch("/api/categorias"),
        ]);
        const listaConteudos = await listaConteudosResponse.json();
        const listaCategorias = await listaCategoriasResponse.json();
        setConteudos(listaConteudos.conteudos);
        setTotalPaginas(listaConteudos.totalPaginas);
        setPagina((atual) => Math.min(atual, Math.max(listaConteudos.totalPaginas, 1)));
        setCategorias(listaCategorias.categorias);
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
      {/* Barra de Busca e Filtro */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "28px", flexWrap: "wrap" }}>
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

        <select
          className="select"
          value={categoriaSelecionada}
          onChange={(e) =>
            setCategoriaSelecionada(e.target.value === "TODAS" ? "TODAS" : Number(e.target.value))
          }
          style={{ width: "220px" }}
        >
          <option value="TODAS">Todas as categorias</option>
          {categorias.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.nome}
            </option>
          ))}
        </select>
      </div>

      {erro && <p className="error-msg">{erro}</p>}

      {/* Grade de Conteúdos */}
      {conteudos.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "40px" }}>
          <p style={{ color: "var(--text-secondary)" }}>
            Nenhum conteúdo encontrado para os filtros atuais.
          </p>
        </div>
      ) : (
        <div className="catalogo-grid">
          {conteudos.map((item) => (
            <Link to={`/conteudo/${item.id}`} key={item.id} className="conteudo-card">
              <img
                src={item.url_thumbnail || "https://placehold.co/300x450/181a20/a1a1aa?text=Sem+Capa"}
                alt={item.titulo}
              />
              <div style={{ padding: "12px" }}>
                <h3 style={{ fontSize: "1rem", marginBottom: "4px" }}>{item.titulo}</h3>
                <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                  {item.lancamento ? new Date(item.lancamento).getFullYear() : "N/A"} • {item.tipo}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
      <Pagination paginaAtual={pagina} totalPaginas={totalPaginas} onMudarPagina={onMudarPagina}/>
    </div>
  );
}