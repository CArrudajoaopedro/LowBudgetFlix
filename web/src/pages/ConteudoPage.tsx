import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiFetch } from "../services/api";
import { Navbar } from "../components/Navbar";
import { Loading } from "../components/Loading";
import { ArtistaCard } from "../components/ArtistaCard";
import { useAuth } from "../contexts/AuthContext";

interface AvaliacoesStats {
  media?: number | string;
  total_avaliacoes: number | string;
  sua_nota?: number;
}

async function getApiError(response: Response, fallback: string) {
  try {
    const data = await response.json();
    return data.error?.message || fallback;
  } catch {
    return fallback;
  }
}

export function ConteudoPage() {
  const { id } = useParams<{ id: string }>();
  const { isAdmin } = useAuth();

  const [conteudo, setConteudo] = useState<any>(null);
  const [creditosPorFuncao, setCreditosPorFuncao] = useState<[string, any[]][]>([]);
  const [temporadas, setTemporadas] = useState<[string, any[]][]>([]);
  const [temporadaAtiva, setTemporadaAtiva] = useState<string>("1");
  const [categorias, setCategorias] = useState<any[]>([]);
  const [url_thumbnail, setUrlThumbnail] = useState<string>("");

  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [avaliacoes, setAvaliacoes] = useState<AvaliacoesStats>({ total_avaliacoes: 0 });
  const [avaliacoesLoading, setAvaliacoesLoading] = useState(true);
  const [salvandoAvaliacao, setSalvandoAvaliacao] = useState(false);
  const [erroAvaliacao, setErroAvaliacao] = useState("");

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    async function carregarConteudo() {
      setLoading(true);
      setErro("");

      try {
        const [conteudoResp, creditosResp, categoriasResp, thumbnailResp] = await Promise.all([
          apiFetch(`/api/conteudos/${id}`),
          apiFetch(`/api/conteudos/${id}/creditos`),
          apiFetch(`/api/conteudos/${id}/categorias`),
          apiFetch(`/api/conteudos/${id}/faixas?tipo=thumbnail&limit=1`)
        ]);

        if (!conteudoResp.ok) {
          throw new Error("Conteúdo não encontrado.");
        }

        const dadosConteudo = await conteudoResp.json();
        const item = dadosConteudo.conteudo ?? dadosConteudo;
        setConteudo(item);

        if (creditosResp.ok) {
          const dadosCreditos = await creditosResp.json();
          const bruto = dadosCreditos.creditos ?? dadosCreditos.participacoes ?? dadosCreditos;

          if (Array.isArray(bruto)) {
            const agrupado = bruto.reduce((acc: Record<string, any[]>, c: any) => {
              const cargo = c.funcao || c.papel || "Elenco";
              if (!acc[cargo]) acc[cargo] = [];
              acc[cargo].push(c);
              return acc;
            }, {});
            setCreditosPorFuncao(Object.entries(agrupado));
          } else if (bruto && typeof bruto === "object") {
            setCreditosPorFuncao(Object.entries(bruto));
          }
        }

        if (categoriasResp.ok)
        {
          const categoriasData = await categoriasResp.json();
          setCategorias(categoriasData.categorias);
        }

        if (thumbnailResp.ok)
        {
          const thumbnailData = await thumbnailResp.json();
          setUrlThumbnail(thumbnailData[0]?.url_faixa ?? "");
        }

        // Se for SÉRIE, busca e agrupa os episódios por temporada
        const ehSerie = String(item.tipo || "").toUpperCase() === "SERIE";
        if (ehSerie) {
          let listaEpisodios: any[] = Array.isArray(item.episodios) ? item.episodios : [];

          if (listaEpisodios.length === 0) {
            const epResp = await apiFetch(`/api/episodios/serie/${id}`);
            if (epResp.ok) {
              const epDados = await epResp.json();
              listaEpisodios = Array.isArray(epDados) ? epDados : epDados.episodios ?? [];
            }
          }

          const agrupadosPorTemp = listaEpisodios.reduce(
            (acc: Record<string, any[]>, ep) => {
              const temp = String(ep.temporada ?? 1);
              if (!acc[temp]) acc[temp] = [];
              acc[temp].push(ep);
              return acc;
            },
            {}
          );

          // Ordena temporadas e episódios numericamente
          const entradasOrdenadas = Object.entries(agrupadosPorTemp)
            .sort(([a], [b]) => Number(a) - Number(b))
            .map(([temp, eps]) => [
              temp,
              eps.sort((a, b) => a.numero - b.numero),
            ]) as [string, any[]][];

          setTemporadas(entradasOrdenadas);
          if (entradasOrdenadas.length > 0) {
            setTemporadaAtiva(entradasOrdenadas[0][0]);
          }
        }
      } catch (err) {
        setErro(err instanceof Error ? err.message : "Erro ao carregar detalhes do conteúdo.");
      } finally {
        setLoading(false);
      }
    }

    carregarConteudo();
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let active = true;

    async function carregarAvaliacoes() {
      setAvaliacoesLoading(true);
      setErroAvaliacao("");
      try {
        const response = await apiFetch(`/api/conteudos/${id}/avaliacoes`);
        if (!response.ok) {
          throw new Error(await getApiError(response, "Não foi possível carregar as avaliações."));
        }
        const stats: AvaliacoesStats = await response.json();
        if (active) setAvaliacoes(stats);
      } catch (reason) {
        if (active) {
          setErroAvaliacao(reason instanceof Error ? reason.message : "Não foi possível carregar as avaliações.");
        }
      } finally {
        if (active) setAvaliacoesLoading(false);
      }
    }

    void carregarAvaliacoes();
    return () => {
      active = false;
    };
  }, [id]);

  async function avaliarConteudo(nota: number) {
    if (!id || salvandoAvaliacao) return;
    setSalvandoAvaliacao(true);
    setErroAvaliacao("");
    try {
      const response = await apiFetch(`/api/conteudos/${id}/avaliacoes`, {
        method: "PUT",
        body: JSON.stringify({ nota }),
      });
      if (!response.ok) {
        throw new Error(await getApiError(response, "Não foi possível salvar sua avaliação."));
      }

      setAvaliacoes((current) => ({ ...current, sua_nota: nota }));
      try {
        const statsResponse = await apiFetch(`/api/conteudos/${id}/avaliacoes`);
        if (!statsResponse.ok) {
          throw new Error(await getApiError(statsResponse, "Não foi possível atualizar a média."));
        }
        setAvaliacoes(await statsResponse.json());
      } catch (reason) {
        setErroAvaliacao(
          `Sua avaliação foi salva, mas não foi possível atualizar a média. ${reason instanceof Error ? reason.message : ""}`.trim(),
        );
      }
    } catch (reason) {
      setErroAvaliacao(reason instanceof Error ? reason.message : "Não foi possível salvar sua avaliação.");
    } finally {
      setSalvandoAvaliacao(false);
    }
  }

  if (loading) {
    return <Loading text="conteúdo" />;
  }

  if (!conteudo) {
    return (
      <div className="container">
        <Navbar />
        <p className="error-msg" style={{ marginTop: "24px" }}>
          {erro || "Conteúdo não encontrado."}
        </p>
      </div>
    );
  }

  const ehSerie = String(conteudo.tipo || "").toUpperCase() === "SERIE";
  const ano = conteudo.lancamento
    ? String(conteudo.lancamento).slice(0, 4)
    : conteudo.ano_lancamento;

  const episodiosDaTemporadaAtual =
    temporadas.find(([temp]) => temp === temporadaAtiva)?.[1] ?? [];
  const mediaAvaliacoes = avaliacoes.media == null ? null : Number(avaliacoes.media);
  const totalAvaliacoes = Number(avaliacoes.total_avaliacoes) || 0;
  const estrelasMedia = mediaAvaliacoes == null ? 0 : Math.round(mediaAvaliacoes);

  return (
    <div className="container">
      <Navbar />

      <div style={{ margin: "20px 0" }}>
        <Link to="/" className="btn btn-secondary">
          ← Voltar para o Catálogo
        </Link>
      </div>

      {erro && <p className="error-msg" style={{ marginBottom: "16px" }}>{erro}</p>}

      {/* Hero do Conteúdo (Capa + Metadados + Ação) */}
      <section className="card conteudo-hero">
        <img
          src={
            url_thumbnail ||
            "https://placehold.co/300x450/181a20/a1a1aa?text=Sem+Capa"
          }
          alt={conteudo.titulo}
          className="conteudo-hero-capa"
        />

        <div className="conteudo-hero-info">
          <div className="artista-meta-badges">
            <span className="meta-badge" style={{ borderColor: "var(--accent-primary)", color: "var(--text-primary)" }}>
              {ehSerie ? "Série" : "Filme"}
            </span>
            {ano && <span className="meta-badge">{ano}</span>}
            {conteudo.classificacao && (
              <span className="meta-badge">{conteudo.classificacao}</span>
            )}
            {!ehSerie && conteudo.duracao && (
              <span className="meta-badge">{conteudo.duracao} s</span>
            )}
          </div>

          <h1 className="conteudo-hero-titulo">{conteudo.titulo}</h1>

          {/* Categorias */}
            <div className="artista-meta-badges">
              {categorias.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/categorias/${cat.id}/conteudos`}
                  className="meta-badge meta-badge-link"
                >
                  {cat.nome}
                </Link>
              ))}
            </div>

          {conteudo.sinopse && (
            <p className="artista-hero-bio">{conteudo.sinopse}</p>
          )}

          <section className="conteudo-avaliacao" aria-label="Avaliações do conteúdo">
            <div className="conteudo-avaliacao-resumo">
              <span className="conteudo-avaliacao-estrelas" aria-label={`${estrelasMedia} de 5 estrelas`}>
                {Array.from({ length: 5 }, (_, index) => (
                  <span key={index} aria-hidden="true" className={index < estrelasMedia ? "estrela-ativa" : ""}>★</span>
                ))}
              </span>
              <span className="conteudo-avaliacao-media">
                {avaliacoesLoading
                  ? "Carregando avaliações..."
                  : mediaAvaliacoes == null
                    ? `Sem avaliações · ${totalAvaliacoes} avaliações`
                    : `${mediaAvaliacoes.toFixed(1)} de 5 · ${totalAvaliacoes} ${totalAvaliacoes === 1 ? "avaliação" : "avaliações"}`}
              </span>
            </div>
            <div className="conteudo-avaliacao-voto">
              <span>Sua avaliação:</span>
              <div className="conteudo-avaliacao-estrelas seletor-estrelas" role="group" aria-label="Avalie de 1 a 5 estrelas">
                {Array.from({ length: 5 }, (_, index) => {
                  const nota = index + 1;
                  return (
                    <button
                      key={nota}
                      type="button"
                      className={nota <= (avaliacoes.sua_nota ?? 0) ? "estrela-ativa" : ""}
                      aria-label={`${nota} ${nota === 1 ? "estrela" : "estrelas"}`}
                      aria-pressed={avaliacoes.sua_nota === nota}
                      disabled={avaliacoesLoading || salvandoAvaliacao}
                      onClick={() => void avaliarConteudo(nota)}
                    >
                      ★
                    </button>
                  );
                })}
              </div>
              {avaliacoes.sua_nota != null && <span className="conteudo-avaliacao-nota">{avaliacoes.sua_nota}/5</span>}
              {salvandoAvaliacao && <span className="conteudo-avaliacao-media">Salvando...</span>}
            </div>
            {erroAvaliacao && <p className="error-msg" role="alert">{erroAvaliacao}</p>}
          </section>

          {/* Ação principal: botão Assistir apenas se for Filme */}
          {!ehSerie && (
            <div style={{ marginTop: "12px" }}>
              <Link
                to={`/assistir/${conteudo.id}`}
                className="btn btn-primary"
                style={{ padding: "12px 28px", fontSize: "1rem", display: "inline-flex", alignItems: "center", gap: "8px" }}
              >
                ▶ Assistir Filme
              </Link>
            </div>
          )}
          {isAdmin && (
            <Link to={`/admin/upload/conteudos/${conteudo.id}?tipo=thumbnail`} className="btn btn-secondary">
            + Gerenciar Mídias
            </Link>
          )}
        </div>
      </section>

      {/* Seção de Episódios por Temporada (apenas para Séries) */}
      {ehSerie && (
        <section style={{ marginTop: "36px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
              borderBottom: "1px solid var(--border-color)",
              paddingBottom: "12px",
              marginBottom: "20px",
            }}
          >
            <h2 style={{ fontSize: "1.35rem", fontWeight: 700 }}>Episódios</h2>

            {temporadas.length > 0 && (
              <div className="temporadas-tabs">
                {temporadas.map(([numTemp]) => (
                  <button
                    key={numTemp}
                    type="button"
                    className={`btn ${temporadaAtiva === numTemp ? "btn-primary" : "btn-secondary"}`}
                    style={{ padding: "6px 14px", fontSize: "0.88rem" }}
                    onClick={() => setTemporadaAtiva(numTemp)}
                  >
                    Temporada {numTemp}
                  </button>
                ))}
              </div>
            )}
          </div>

          {episodiosDaTemporadaAtual.length === 0 ? (
            <div className="card" style={{ padding: "24px", textAlign: "center" }}>
              <p style={{ color: "var(--text-secondary)" }}>
                Nenhum episódio cadastrado para esta série.
              </p>
            </div>
          ) : (
            <div className="episodios-list">
              {episodiosDaTemporadaAtual.map((ep) => (
                <Link
                  key={ep.id}
                  to={`/episodios/${ep.id}`}
                  className="card episodio-card"
                >
                  <div className="episodio-numero">{ep.numero}</div>

                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <strong style={{ fontSize: "1.02rem", color: "var(--text-primary)" }}>
                        {ep.titulo}
                      </strong>
                      {ep.duracao && (
                        <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                          {ep.duracao} s
                        </span>
                      )}
                    </div>

                    {ep.sinopse && (
                      <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)", marginTop: "4px" }}>
                        {ep.sinopse}
                      </p>
                    )}
                  </div>

                  <span className="episodio-play">▶ Assistir</span>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Seção de Créditos (Elenco / Direção) */}
      <section style={{ marginTop: "36px" }}>
        <h2 className="section-title">Créditos</h2>

        {creditosPorFuncao.length === 0 ? (
          <p style={{ color: "var(--text-secondary)" }}>
            Nenhum crédito cadastrado para este título.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            {creditosPorFuncao.map(([funcao, lista]) => (
              <div key={funcao}>
                <h3
                  style={{
                    fontSize: "1rem",
                    fontWeight: 600,
                    color: "var(--text-secondary)",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    marginBottom: "12px",
                  }}
                >
                  {funcao}
                </h3>

                <div className="creditos-chips-grid">
                  {(Array.isArray(lista) ? lista : []).map((item) => <ArtistaCard artista={item}/>)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}