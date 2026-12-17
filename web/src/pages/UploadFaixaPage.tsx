import { useEffect, useState, type SubmitEvent } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { getToken } from "../services/auth.service";
import { apiFetch } from "../services/api";

type AlvoTipo = "conteudos" | "episodios";
type TipoFaixa = "video" | "legenda" | "thumbnail";
type RecordData = Record<string, unknown>;
const RESOLUCOES_VIDEO = ["240p", "360p", "480p", "720p", "1080p", "1440p", "2160p", "4320p"] as const;
type ResolucaoVideo = typeof RESOLUCOES_VIDEO[number];

async function requestData(endpoint: string): Promise<unknown> {
  const response = await apiFetch(endpoint);
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    data = undefined;
  }
  if (!response.ok) {
    if (data && typeof data === "object") {
      const body = data as { message?: unknown; error?: { message?: unknown } };
      if (typeof body.error?.message === "string") throw new Error(body.error.message);
      if (typeof body.message === "string") throw new Error(body.message);
    }
    throw new Error(`A solicitação falhou (HTTP ${response.status}).`);
  }
  return data;
}

function asList(data: unknown, key?: string): RecordData[] {
  if (Array.isArray(data)) return data as RecordData[];
  if (data && typeof data === "object") {
    const body = data as Record<string, unknown>;
    const items = key ? body[key] : body.data;
    if (Array.isArray(items)) return items as RecordData[];
  }
  return [];
}

interface ConfigFaixa {
  label: string;
  fieldName: string;
  accept: string;
  ajuda: string;
  precisaIdioma: boolean;
  precisaDuracao: boolean;
  precisaOriginal: boolean;
}

const CONFIG_FAIXAS: Record<TipoFaixa, ConfigFaixa> = {
  video: {
    label: "Faixa de Vídeo",
    fieldName: "video",
    accept: "video/mp4,video/webm,video/x-matroska,.mp4,.mkv,.webm",
    ajuda: "Formatos aceitos: MP4, WebM ou MKV (máx. 10 GB).",
    precisaIdioma: true,
    precisaDuracao: true,
    precisaOriginal: true,
  },
  legenda: {
    label: "Faixa de Legenda",
    fieldName: "legenda",
    accept: ".vtt,.srt,text/vtt",
    ajuda: "Formatos aceitos: WebVTT (.vtt) ou SubRip (.srt).",
    precisaIdioma: true,
    precisaDuracao: false,
    precisaOriginal: false,
  },
  thumbnail: {
    label: "Thumbnail / Capa",
    fieldName: "thumbnail",
    accept: "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp",
    ajuda: "Formatos aceitos: JPG, PNG ou WebP (máx. 5 MB).",
    precisaIdioma: false,
    precisaDuracao: false,
    precisaOriginal: false,
  },
};

export function UploadFaixaPage() {
  
  const params = useParams<{ alvo?: AlvoTipo; id?: string }>();
  const [searchParams] = useSearchParams();

  const [alvo, setAlvo] = useState<AlvoTipo>(
    params.alvo === "episodios" ? "episodios" : "conteudos"
  );
  const [entidadeId, setEntidadeId] = useState<string>(params.id || "");
  const [conteudos, setConteudos] = useState<RecordData[]>([]);
  const [buscaConteudo, setBuscaConteudo] = useState("");
  const [serieId, setSerieId] = useState("");
  const [episodios, setEpisodios] = useState<RecordData[]>([]);
  const [buscaEpisodio, setBuscaEpisodio] = useState("");
  const [erroOpcoes, setErroOpcoes] = useState("");
  const [carregandoConteudos, setCarregandoConteudos] = useState(true);
  const [carregandoEpisodios, setCarregandoEpisodios] = useState(false);
  const [tipoFaixa, setTipoFaixa] = useState<TipoFaixa>(
    (searchParams.get("tipo") as TipoFaixa) || "video"
  );

  // Metadados do FormData
  const [idioma, setIdioma] = useState("pt-BR");
  const [rotulo, setRotulo] = useState("");
  const [duracaoSegundos, setduracaoSegundos] = useState("");
  const [resolucao, setResolucao] = useState<ResolucaoVideo | "">("");
  const [flagOriginal, setFlagOriginal] = useState(false);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Estados de envio
  const [enviando, setEnviando] = useState(false);
  const [progresso, setProgresso] = useState<number>(0);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const termoConteudo = buscaConteudo.trim().toLocaleLowerCase();
  const conteudosFiltrados = conteudos.filter((conteudo) =>
    String(conteudo.titulo ?? "").toLocaleLowerCase().includes(termoConteudo)
  );
  const seriesFiltradas = conteudos
    .filter((conteudo) => conteudo.tipo === "serie")
    .filter((serie) => String(serie.titulo ?? "").toLocaleLowerCase().includes(termoConteudo));
  const termoEpisodio = buscaEpisodio.trim().toLocaleLowerCase();
  const episodiosFiltrados = episodios.filter((episodio) =>
    String(episodio.titulo ?? "").toLocaleLowerCase().includes(termoEpisodio)
  );

  useEffect(() => {
    let ativo = true;
    requestData("/api/conteudos?skip=0&limit=1000")
      .then((data) => {
        if (ativo) setConteudos(asList(data, "conteudos"));
      })
      .catch((error: unknown) => {
        if (ativo) setErroOpcoes(error instanceof Error ? error.message : "Não foi possível carregar os conteúdos.");
      })
      .finally(() => { if (ativo) setCarregandoConteudos(false); });
    return () => { ativo = false; };
  }, []);

  useEffect(() => {
    let ativo = true;
    if (params.alvo !== "episodios" || !params.id) return () => { ativo = false; };
    requestData(`/api/episodios/${params.id}`)
      .then((data) => {
        if (!ativo || !data || typeof data !== "object") return;
        const contentId = Number((data as RecordData).id_conteudo);
        if (Number.isFinite(contentId) && contentId > 0) setSerieId(String(contentId));
      })
      .catch((error: unknown) => {
        if (ativo) setErroOpcoes(error instanceof Error ? error.message : "Não foi possível carregar o episódio selecionado.");
      });
    return () => { ativo = false; };
  }, [params.alvo, params.id]);

  useEffect(() => {
    let ativo = true;
    if (alvo !== "episodios" || !serieId) return () => { ativo = false; };
    requestData(`/api/episodios/serie/${serieId}`)
      .then((data) => {
        if (ativo) setEpisodios(asList(data));
      })
      .catch((error: unknown) => {
        if (ativo) setErroOpcoes(error instanceof Error ? error.message : "Não foi possível carregar os episódios.");
      })
      .finally(() => { if (ativo) setCarregandoEpisodios(false); });
    return () => { ativo = false; };
  }, [alvo, serieId]);

  const configAtual = CONFIG_FAIXAS[tipoFaixa];
  const endpointPreview = `/api/${alvo}/${entidadeId || ":id"}/upload/faixas/${tipoFaixa}`;

  const handleSelecionarArquivo = (file: File | null) => {
    setArquivo(file);
    setErro("");
    setSucesso("");

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }

    if (file && file.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleTrocarTipoFaixa = (novoTipo: TipoFaixa) => {
    setTipoFaixa(novoTipo);
    setFlagOriginal(false);
    handleSelecionarArquivo(null);
  };

  const handleSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    setErro("");
    setSucesso("");

    if (!entidadeId.trim() || Number.isNaN(Number(entidadeId))) {
      setErro("Informe um ID numérico válido para o conteúdo ou episódio.");
      return;
    }

    if (!arquivo) {
      setErro("Selecione um arquivo antes de enviar.");
      return;
    }

    if (tipoFaixa === "video" && !resolucao) {
      setErro("Selecione a resolução do vídeo.");
      return;
    }

    // Monta o FormData com campos de texto ANTES do arquivo (boa prática para o Multer)
    const formData = new FormData();

    if (configAtual.precisaIdioma) {
      formData.append("linguagem", idioma);
      if (rotulo.trim()) {
        formData.append("label", rotulo.trim());
      }
    }

    if (configAtual.precisaDuracao && duracaoSegundos.trim()) {
      formData.append("duracao", duracaoSegundos.trim());
    }

    if (tipoFaixa === "video") {
      formData.append("resolucao", resolucao);
      formData.append("flag_original", String(flagOriginal));
    }

    formData.append(configAtual.fieldName, arquivo);

    // Usa XMLHttpRequest para acompanhar a barra de progresso real do upload
    const xhr = new XMLHttpRequest();
    const baseUrl = import.meta.env.VITE_API_URL || "";
    const url = `${baseUrl}/api/${alvo}/${entidadeId.trim()}/upload/faixas/${tipoFaixa}`;
    const token = getToken();

    setEnviando(true);
    setProgresso(0);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.round((event.loaded / event.total) * 100);
        setProgresso(pct);
      }
    };

    xhr.onload = () => {
      setEnviando(false);
      let respostaJson: unknown = {};
      try {
        respostaJson = JSON.parse(xhr.responseText);
      } catch {
        // Caso a resposta não seja JSON
      }
      const resposta = respostaJson && typeof respostaJson === "object"
        ? respostaJson as RecordData
        : {};

      if (xhr.status >= 200 && xhr.status < 300) {
        setSucesso(
          (typeof resposta.mensagem === "string" ? resposta.mensagem : "") ||
            `${configAtual.label} enviada com sucesso para ${alvo} #${entidadeId}!`
        );
        handleSelecionarArquivo(null);
        setProgresso(100);
      } else {
        const detalheZod = Array.isArray(resposta.detalhes)
          ? resposta.detalhes.map((detail) => {
            if (!detail || typeof detail !== "object") return "";
            const detalhe = detail as RecordData;
            return `${String(detalhe.campo ?? "")}: ${String(detalhe.mensagem ?? "")}`;
          }).filter(Boolean).join(" | ")
          : "";
        setErro(
          detalheZod ||
            (typeof resposta.erro === "string" ? resposta.erro : "") ||
            (typeof resposta.message === "string" ? resposta.message : "") ||
            `Falha no upload (HTTP ${xhr.status}).`
        );
      }
    };

    xhr.onerror = () => {
      setEnviando(false);
      setErro("Erro de rede ao conectar com o servidor.");
    };

    xhr.open("POST", url);
    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }
    
    xhr.send(formData);
  };

  return (
    <div className="container">
      <Navbar />

      <div style={{ margin: "20px 0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>Upload de Faixas e Mídia</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginTop: "4px" }}>
            Envie vídeos, legendas ou thumbnails para conteúdos e episódios
          </p>
        </div>

        <Link to="/" className="btn btn-secondary">
          ← Voltar ao Catálogo
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="card upload-form-card">
        {/* Linha 1: Alvo (Conteúdo vs Episódio) + ID */}
        <div className="upload-row-2col">
          <div className="form-group">
            <label className="form-label">Destino da Mídia</label>
            <select
              className="input"
              value={alvo}
              onChange={(e) => {
                setAlvo(e.target.value as AlvoTipo);
                setEntidadeId("");
                setSerieId("");
                setBuscaConteudo("");
                setBuscaEpisodio("");
                setEpisodios([]);
                setCarregandoEpisodios(false);
                setErroOpcoes("");
              }}
              disabled={enviando}
            >
              <option value="conteudos">Conteúdo (Filme / Série)</option>
              <option value="episodios">Episódio</option>
            </select>
          </div>

          {alvo === "conteudos" ? (
            <>
              <div className="form-group">
                <label className="form-label" htmlFor="busca-conteudo-upload">Buscar conteúdo pelo nome</label>
                <input
                  id="busca-conteudo-upload"
                  type="search"
                  className="input"
                  placeholder="Digite o título"
                  value={buscaConteudo}
                  onChange={(e) => {
                    setBuscaConteudo(e.target.value);
                    setEntidadeId("");
                  }}
                  disabled={enviando}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="conteudo-upload">Conteúdo</label>
                <select
                  id="conteudo-upload"
                  className="input"
                  value={entidadeId}
                  onChange={(e) => setEntidadeId(e.target.value)}
                  disabled={enviando || carregandoConteudos}
                  required
                >
                  <option value="">{carregandoConteudos ? "Carregando conteúdos..." : "Selecione um conteúdo"}</option>
                  {conteudosFiltrados.map((conteudo) => (
                    <option key={String(conteudo.id)} value={String(conteudo.id)}>{String(conteudo.titulo)}</option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <>
              <div className="form-group">
                <label className="form-label" htmlFor="busca-serie-upload">Buscar série pelo nome</label>
                <input
                  id="busca-serie-upload"
                  type="search"
                  className="input"
                  placeholder="Digite o título da série"
                  value={buscaConteudo}
                  onChange={(e) => {
                    setBuscaConteudo(e.target.value);
                    setSerieId("");
                    setEntidadeId("");
                    setEpisodios([]);
                    setCarregandoEpisodios(false);
                  }}
                  disabled={enviando}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="serie-upload">Série</label>
                <select
                  id="serie-upload"
                  className="input"
                  value={serieId}
                  onChange={(e) => {
                    setSerieId(e.target.value);
                    setEntidadeId("");
                    setBuscaEpisodio("");
                    setEpisodios([]);
                    setCarregandoEpisodios(Boolean(e.target.value));
                    setErroOpcoes("");
                  }}
                  disabled={enviando || carregandoConteudos}
                  required
                >
                  <option value="">{carregandoConteudos ? "Carregando séries..." : "Selecione uma série"}</option>
                  {seriesFiltradas.map((serie) => (
                    <option key={String(serie.id)} value={String(serie.id)}>{String(serie.titulo)}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="busca-episodio-upload">Buscar episódio pelo nome</label>
                <input
                  id="busca-episodio-upload"
                  type="search"
                  className="input"
                  placeholder="Digite o título do episódio"
                  value={buscaEpisodio}
                  onChange={(e) => {
                    setBuscaEpisodio(e.target.value);
                    setEntidadeId("");
                  }}
                  disabled={enviando || !serieId}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="episodio-upload">Episódio</label>
                <select
                  id="episodio-upload"
                  className="input"
                  value={entidadeId}
                  onChange={(e) => setEntidadeId(e.target.value)}
                  disabled={enviando || !serieId || carregandoEpisodios}
                  required
                >
                  <option value="">{carregandoEpisodios ? "Carregando episódios..." : "Selecione um episódio"}</option>
                  {episodiosFiltrados.map((episodio) => (
                    <option key={String(episodio.id)} value={String(episodio.id)}>
                      {String(episodio.titulo)} · T{String(episodio.temporada)} E{String(episodio.numero)}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>

        {/* Seletor visual do Tipo de Faixa */}
        <div className="form-group">
          <label className="form-label">Tipo de Faixa</label>
          <div className="faixa-tabs">
            {(Object.keys(CONFIG_FAIXAS) as TipoFaixa[]).map((tipo) => (
              <button
                key={tipo}
                type="button"
                disabled={enviando}
                className={`btn ${tipoFaixa === tipo ? "btn-primary" : "btn-secondary"}`}
                onClick={() => handleTrocarTipoFaixa(tipo)}
              >
                {CONFIG_FAIXAS[tipo].label}
              </button>
            ))}
          </div>
        </div>

        {/* Badge mostrando a rota exata que será chamada */}
        <div className="endpoint-preview">
          <span style={{ color: "var(--accent-primary)", fontWeight: 700 }}>POST</span>{" "}
          <code>{endpointPreview}</code>
        </div>

        {/* Campos condicionais de Metadados (Idioma, Rótulo, Duração) */}
        {(configAtual.precisaIdioma || configAtual.precisaDuracao || configAtual.precisaOriginal) && (
          <div className="upload-row-2col">
            {configAtual.precisaIdioma && (
              <>
                <div className="form-group">
                  <label className="form-label">Idioma</label>
                  <select
                    className="input"
                    value={idioma}
                    onChange={(e) => setIdioma(e.target.value)}
                    disabled={enviando}
                  >
                    <option value="pt-BR">Português (pt-BR)</option>
                    <option value="en-US">Inglês (en-US)</option>
                    <option value="es-ES">Espanhol (es-ES)</option>
                    <option value="ja-JP">Japonês (ja-JP)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Rótulo de Exibição (opcional)</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Ex: Dublado, Original, Legenda Forçada"
                    value={rotulo}
                    onChange={(e) => setRotulo(e.target.value)}
                    disabled={enviando}
                  />
                </div>
              </>
            )}

            {configAtual.precisaDuracao && (
              <>
                <div className="form-group">
                  <label className="form-label" htmlFor="resolucao-video">Resolução do vídeo</label>
                  <select
                    id="resolucao-video"
                    className="input"
                    value={resolucao}
                    onChange={(e) => setResolucao(RESOLUCOES_VIDEO.find((opcao) => opcao === e.target.value) ?? "")}
                    disabled={enviando}
                    required
                  >
                    <option value="">Selecione a resolução</option>
                    {RESOLUCOES_VIDEO.map((opcao) => (
                      <option key={opcao} value={opcao}>{opcao}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Duração em segundos (opcional)</label>
                  <input
                    type="number"
                    min="1"
                    className="input"
                    placeholder="Ex: 125"
                    value={duracaoSegundos}
                    onChange={(e) => setduracaoSegundos(e.target.value)}
                    disabled={enviando}
                  />
                </div>
              </>
            )}
            {configAtual.precisaOriginal && (
              <div className="form-group">
                <label className="form-label">
                  <input
                    type="checkbox"
                    checked={flagOriginal}
                    onChange={(event) => setFlagOriginal(event.target.checked)}
                    disabled={enviando}
                  />{" "}
                  Vídeo original
                </label>
              </div>
            )}
          </div>
        )}

        {/* Área de seleção do arquivo */}
        <div className="form-group">
          <label className="form-label">
            Arquivo ({configAtual.fieldName})
          </label>
          <label className="upload-dropzone">
            <input
              type="file"
              accept={configAtual.accept}
              disabled={enviando}
              onChange={(e) => handleSelecionarArquivo(e.target.files?.[0] ?? null)}
              style={{ display: "none" }}
            />
            {arquivo ? (
              <div>
                <strong style={{ color: "var(--text-primary)", display: "block" }}>
                  {arquivo.name}
                </strong>
                <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                  {(arquivo.size / (1024 * 1024)).toFixed(2)} MB — Clique para trocar
                </span>
              </div>
            ) : (
              <div>
                <strong style={{ color: "var(--text-primary)", display: "block" }}>
                  Clique para selecionar o arquivo
                </strong>
                <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                  {configAtual.ajuda}
                </span>
              </div>
            )}
          </label>

          {/* Pré-visualização imediata caso seja thumbnail */}
          {previewUrl && (
            <div style={{ marginTop: "12px" }}>
              <img
                src={previewUrl}
                alt="Prévia da thumbnail"
                style={{
                  maxHeight: "180px",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--border-color)",
                }}
              />
            </div>
          )}
        </div>

        {/* Barra de Progresso */}
        {enviando && (
          <div className="upload-progress-wrapper">
            <div className="upload-progress-bar">
              <div
                className="upload-progress-fill"
                style={{ width: `${progresso}%` }}
              />
            </div>
            <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
              Enviando... {progresso}%
            </span>
          </div>
        )}

        {erroOpcoes && <p className="error-msg" role="alert">{erroOpcoes}</p>}
        {erro && <p className="error-msg" role="alert">{erro}</p>}

        {sucesso && (
          <p
            style={{
              padding: "12px",
              borderRadius: "var(--radius-sm)",
              backgroundColor: "rgba(34, 197, 94, 0.15)",
              border: "1px solid rgba(34, 197, 94, 0.4)",
              color: "#86efac",
              fontSize: "0.9rem",
            }}
          >
            {sucesso}
          </p>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "8px" }}>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={enviando || !arquivo}
            style={{ padding: "12px 28px" }}
          >
            {enviando ? `Enviando (${progresso}%)...` : `Enviar ${configAtual.label}`}
          </button>
        </div>
      </form>
    </div>
  );
}