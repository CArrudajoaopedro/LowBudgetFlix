interface PaginationProps {
  paginaAtual: number;
  totalPaginas: number;
  onMudarPagina: (novaPagina: number) => void;
}

export function Pagination({
  paginaAtual,
  totalPaginas,
  onMudarPagina,
}: PaginationProps) {
  if (totalPaginas <= 1) return null;

  const paginas = Array.from({ length: totalPaginas }, (_, i) => i + 1);

  return (
    <nav aria-label="Paginação do catálogo" className="pagination">
      <button
        type="button"
        className="btn btn-secondary"
        disabled={paginaAtual === 1}
        onClick={() => onMudarPagina(paginaAtual - 1)}
      >
        Anterior
      </button>

      <div className="pagination-pages">
        {paginas.map((num) => (
          <button
            key={num}
            type="button"
            className={`btn ${num === paginaAtual ? "btn-primary" : "btn-secondary"}`}
            aria-current={num === paginaAtual ? "page" : undefined}
            onClick={() => onMudarPagina(num)}
          >
            {num}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="btn btn-secondary"
        disabled={paginaAtual === totalPaginas}
        onClick={() => onMudarPagina(paginaAtual + 1)}
      >
        Próxima
      </button>
    </nav>
  );
}