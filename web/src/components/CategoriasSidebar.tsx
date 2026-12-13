import { useState, useEffect } from "react";
import { apiFetch } from "../services/api";
import { Pagination } from "./Pagination";
import { NavLink } from "react-router-dom";

export function CategorySidebar() {
    const [aberta, setAberta] = useState(false);
    const [categorias, setCategorias] = useState<any[]>([]);
    const [busca, setBusca] = useState("");
    const [pagina, setPagina] = useState(1);
    const [totalPaginas, setTotalPaginas] = useState(0);
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState("");
  
    useEffect(() => {
      async function carregarCategorias() {
        try
        {
            const filters = [
                `skip=${pagina - 1}`,
                "limit=10"
            ];
            if (busca.trim())
            {
            filters.push(`nome=${encodeURI(busca.trim())}`);
            }
            const listaCategoriasResponse = await apiFetch(`/api/categorias?${filters.join("&")}`);
            const listaCategorias = await listaCategoriasResponse.json();
            setCategorias(listaCategorias.categorias);
            setTotalPaginas(listaCategorias.totalPaginas);
            setPagina((atual) => Math.min(atual, Math.max(listaCategorias.totalPaginas, 1)));
        }
        catch (err)
        {
            setErro(err instanceof Error ? err.message : "Erro ao carregar categorias.");
        }
        finally
        {
            setLoading(false);
        }
      }
  
      carregarCategorias();
    }, [busca, pagina]);

    const onMudarPagina = (novaPagina: number) => {
        setPagina(Math.min(Math.max(novaPagina, 1), Math.max(totalPaginas, 1)));
    };

    if (loading) {
        return (
            <div className="container" style={{ textAlign: "center", marginTop: "60px" }}>
                <p style={{ color: "var(--text-secondary)" }}>Carregando categorias...</p>
            </div>
        );
    }

  return (
    <>
      {/* Botão com ícone de 3 barrinhas horizontais */}
      <button
        type="button"
        className="hamburger-btn"
        onClick={() => setAberta(true)}
        aria-label="Abrir menu de categorias"
        aria-expanded={aberta}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        >
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
        <span>Categorias</span>
      </button>

      {/* Renderiza o overlay e a gaveta apenas quando aberta === true */}
      {aberta && (
        <>
          <div className="drawer-overlay" onClick={() => setAberta(false)} />

          <aside className="drawer-panel" aria-label="Menu de Categorias">
            <div className="drawer-header">
              <strong style={{ fontSize: "1.1rem" }}>Categorias</strong>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: "4px 10px" }}
                onClick={() => setAberta(false)}
                aria-label="Fechar menu"
              >
                ✕
              </button>
            </div>

            <input
              type="text"
              className="input"
              placeholder="Buscar categoria..."
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setPagina(1);
              }}
              autoFocus
            />

            {erro && <p className="error-msg">{erro}</p>}

            <div className="drawer-list">
              {categorias.length === 0 ? (
                <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", padding: "12px" }}>
                  Nenhuma categoria encontrada.
                </p>
              ) : (
                categorias.map((cat) => (
                  <NavLink
                    to={`/categorias/${cat.id}/conteudos`}
                    key={cat.id}
                    type="button"
                    className={`drawer-item`}
                    onClick={() => setAberta(false)}
                  >
                    {cat.nome}
                  </NavLink>
                ))
              )}
            </div>

            <Pagination paginaAtual={pagina} totalPaginas={totalPaginas} onMudarPagina={onMudarPagina}/>
          </aside>
        </>
      )}
    </>
  );
}