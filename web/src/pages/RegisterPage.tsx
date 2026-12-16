import { useState, type SubmitEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export const RegisterPage = () => {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  const { register, login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    setErro("");

    if (senha.length < 8) {
      setErro("A senha deve ter pelo menos 8 caracteres.");
      return;
    }

    if (senha !== confirmarSenha) {
      setErro("As senhas não coincidem.");
      return;
    }

    setLoading(true);

    try {
      await register(nome.trim(), email.trim(), senha);
      await login(email.trim(), senha);
      navigate("/");
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível criar a conta.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <Link to="/" className="brand auth-brand" aria-label="Ir para o início">
        LowBudgetFlix
      </Link>

      <div className="card auth-card">
        <div className="auth-header">
          <h1 className="auth-title">Criar conta</h1>
          <p className="auth-subtitle">
            Cadastre-se para começar a assistir
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="nome" className="form-label">
              Nome
            </label>
            <input
              id="nome"
              type="text"
              className="input"
              placeholder="Seu nome"
              value={nome}
              onChange={(event) => setNome(event.target.value)}
              minLength={1}
              maxLength={150}
              autoComplete="name"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="email" className="form-label">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              className="input"
              placeholder="seuemail@exemplo.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={350}
              autoComplete="email"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="senha" className="form-label">
              Senha
            </label>
            <input
              id="senha"
              type="password"
              className="input"
              placeholder="Mínimo de 8 caracteres"
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
              minLength={8}
              autoComplete="new-password"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmar-senha" className="form-label">
              Confirmar senha
            </label>
            <input
              id="confirmar-senha"
              type="password"
              className="input"
              placeholder="Digite a senha novamente"
              value={confirmarSenha}
              onChange={(event) => setConfirmarSenha(event.target.value)}
              minLength={8}
              autoComplete="new-password"
              required
            />
          </div>

          {erro && <p className="error-msg" role="alert">{erro}</p>}

          <button
            type="submit"
            className="btn btn-primary auth-submit"
            disabled={loading}
          >
            {loading ? "Criando conta..." : "Criar conta"}
          </button>
        </form>

        <div className="auth-footer">
          <span>Já tem uma conta?</span>
          <Link to="/login" className="btn btn-secondary auth-secondary-link">
            Entrar
          </Link>
        </div>
      </div>
    </div>
  );
};
