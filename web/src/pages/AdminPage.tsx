import { Link } from "react-router-dom";
import { Navbar } from "../components/Navbar";

const secoes = [
  {
    titulo: "Conteúdos",
    descricao: "Cadastre filmes e séries; consulte o ID para associar mídias e episódios.",
    rota: "/admin/conteudos",
  },
  {
    titulo: "Artistas",
    descricao: "Cadastre artistas e consulte seus IDs para adicionar créditos.",
    rota: "/admin/artistas",
  },
  {
    titulo: "Categorias",
    descricao: "Cadastre categorias e consulte os IDs para associá-las aos conteúdos.",
    rota: "/admin/categorias",
  },
  {
    titulo: "Episódios",
    descricao: "Cadastre episódios e consulte seus IDs para enviar as mídias.",
    rota: "/admin/episodios",
  },
  {
    titulo: "Usuários",
    descricao: "Crie contas e gerencie usuários da plataforma.",
    rota: "/admin/usuarios",
  },
  {
    titulo: "Categorias dos conteúdos",
    descricao: "Associe ou remova categorias de filmes e séries.",
    rota: "/admin/categorias-conteudos",
  },
  {
    titulo: "Créditos",
    descricao: "Associe artistas a conteúdos e gerencie seus papéis.",
    rota: "/admin/creditos",
  },
  {
    titulo: "Faixas e mídias",
    descricao: "Cadastre mídias selecionando conteúdo e episódio pelo nome e envie arquivos.",
    rota: "/admin/faixas",
  },
  {
    titulo: "Upload de arquivos",
    descricao: "Envie vídeos, áudios, legendas ou imagens para conteúdos e episódios.",
    rota: "/admin/upload",
  },
];

export function AdminPage() {
  return (
    <div className="container">
      <Navbar />
      <header className="admin-page-heading">
        <span className="admin-eyebrow">Área exclusiva para administradores</span>
        <h1>Cadastros administrativos</h1>
        <p>Registre conteúdos, pessoas e informações relacionadas ao catálogo.</p>
      </header>

      <section className="admin-section-grid" aria-label="Entidades administráveis">
        {secoes.map((secao) => (
          <Link className="card admin-section-card" to={secao.rota} key={secao.rota}>
            <div>
              <h2>{secao.titulo}</h2>
              <p>{secao.descricao}</p>
            </div>
            <span aria-hidden="true">→</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
