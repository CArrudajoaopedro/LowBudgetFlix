import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export function Navbar() {
  const { usuario, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  const navLinkStyle = ({ isActive }: { isActive: boolean }) => ({
    color: isActive ? "var(--text-primary)" : "var(--text-secondary)",
    fontWeight: isActive ? 600 : 400,
    fontSize: "0.95rem",
    transition: "color 0.15s ease",
  });

  return (
    <header className="navbar">
      <div style={{ display: "flex", alignItems: "center", gap: "28px" }}>
        <Link to="/" className="brand">
          LowBudgetFlix
        </Link>

        {isAuthenticated && (
          <nav style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <NavLink to="/" style={navLinkStyle} end>
              Catálogo
            </NavLink>

            {isAdmin && (
              <>
                <span style={{ color: "var(--border-color)" }}>|</span>
                <NavLink to="/admin/conteudos" style={navLinkStyle}>
                  Conteúdos
                </NavLink>
                <NavLink to="/admin/categorias" style={navLinkStyle}>
                  Categorias
                </NavLink>
                <NavLink to="/admin/artistas" style={navLinkStyle}>
                  Artistas
                </NavLink>
              </>
            )}
          </nav>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
        {isAuthenticated ? (
          <>
            <span style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
              Olá, <strong style={{ color: "var(--text-primary)" }}>{usuario?.nome}</strong>
            </span>
            <button onClick={handleLogout} className="btn btn-secondary">
              Sair
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="btn btn-secondary">
              Entrar
            </Link>
            <Link to="/cadastro" className="btn btn-primary">
              Criar conta
            </Link>
          </>
        )}
      </div>
    </header>
  );
}