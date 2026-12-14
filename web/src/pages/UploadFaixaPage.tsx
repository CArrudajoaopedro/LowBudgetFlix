import { useState, type SubmitEvent } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { getToken } from "../services/auth.service";

type AlvoTipo = "conteudos" | "episodios";
type TipoFaixa = "video" | "audio" | "legenda" | "thumbnail";

interface ConfigFaixa {
  label: string;
  fieldName: string;
  accept: string;
  ajuda: string;
  precisaIdioma: boolean;
  precisaDuracao: boolean;
}

const CONFIG_FAIXAS: Record<TipoFaixa, ConfigFaixa> = {
  video: {
    label: "Faixa de Vídeo",
    fieldName: "video",
    accept: "video/mp4,video/webm,video/x-matroska,.mp4,.mkv,.webm",
    ajuda: "Formatos aceitos: MP4, WebM ou MKV (máx. 500 MB).",
    precisaIdioma: true,
    precisaDuracao: true,
  },
  audio: {
    label: "Faixa de Áudio",
    fieldName: "audio",
    accept: "audio/mpeg,audio/mp4,audio/aac,audio/ogg,.mp3,.m4a,.aac,.ogg",
    ajuda: "Formatos aceitos: MP3, AAC, M4A ou OGG.",
    precisaIdioma: true,
    precisaDuracao: false,
  },
  legenda: {
    label: "Faixa de Legenda",
    fieldName: "legenda",
    accept: ".vtt,.srt,text/vtt",
    ajuda: "Formatos aceitos: WebVTT (.vtt) ou SubRip (.srt).",
    precisaIdioma: true,
    precisaDuracao: false,
  },
  thumbnail: {
    label: "Thumbnail / Capa",
    fieldName: "thumbnail",
    accept: "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp",
    ajuda: "Formatos aceitos: JPG, PNG ou WebP (máx. 5 MB).",
    precisaIdioma: false,
    precisaDuracao: false,
  },
};

export function UploadFaixaPage() {
  // Permite abrir via rota /admin/upload ou pré-preenchido via /admin/upload/:alvo/:id?tipo=video
  const params = useParams<{ alvo?: AlvoTipo; id?: string }>();
  const [searchParams] = useSearchParams();

  const [alvo, setAlvo] = useState<AlvoTipo>(
    params.alvo === "episodios" ? "episodios" : "conteudos"
  );
  const [entidadeId, setEntidadeId] = useState<string>(params.id || "");
  const [tipoFaixa, setTipoFaixa] = useState<TipoFaixa>(
    (searchParams.get("tipo") as TipoFaixa) || "video"
  );

  // Metadados do FormData
  const [idioma, setIdioma] = useState("pt-BR");
  const [rotulo, setRotulo] = useState("");
  const [duracaoMinutos, setDuracaoMinutos] = useState("");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Estados de envio
  const [enviando, setEnviando] = useState(false);
  const [progresso, setProgresso] = useState<number>(0);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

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

    // Monta o FormData com campos de texto ANTES do arquivo (boa prática para o Multer)
    const formData = new FormData();

    if (configAtual.precisaIdioma) {
      formData.append("linguagem", idioma);
      if (rotulo.trim()) {
        formData.append("label", rotulo.trim());
      }
    }

    if (configAtual.precisaDuracao && duracaoMinutos.trim()) {
      formData.append("duracao_minutos", duracaoMinutos.trim());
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
      let respostaJson: any = {};
      try {
        respostaJson = JSON.parse(xhr.responseText);
      } catch {
        // Caso a resposta não seja JSON
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        setSucesso(
          respostaJson.mensagem ||
            `${configAtual.label} enviada com sucesso para ${alvo} #${entidadeId}!`
        );
        handleSelecionarArquivo(null);
        setProgresso(100);
      } else {
        const detalheZod = Array.isArray(respostaJson.detalhes)
          ? respostaJson.detalhes.map((d: any) => `${d.campo}: ${d.mensagem}`).join(" | ")
          : "";
        setErro(
          detalheZod ||
            respostaJson.erro ||
            respostaJson.message ||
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
    // Importante: NÃO definir Content-Type manualmente no FormData
    xhr.send(formData);
  };

  return (
    <div className="container">
      <Navbar />

      <div style={{ margin: "20px 0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>Upload de Faixas e Mídia</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginTop: "4px" }}>
            Envie vídeos, faixas de áudio, legendas ou thumbnails para conteúdos e episódios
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
              onChange={(e) => setAlvo(e.target.value as AlvoTipo)}
              disabled={enviando}
            >
              <option value="conteudos">Conteúdo (Filme / Série)</option>
              <option value="episodios">Episódio</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">
              ID do {alvo === "conteudos" ? "Conteúdo" : "Episódio"}
            </label>
            <input
              type="number"
              min="1"
              className="input"
              placeholder="Ex: 1"
              value={entidadeId}
              onChange={(e) => setEntidadeId(e.target.value)}
              disabled={enviando}
              required
            />
            <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
              Consulte os IDs cadastrados na página de{" "}
              <Link to={alvo === "conteudos" ? "/admin/conteudos" : "/admin/episodios"} style={{ color: "var(--text-primary)", textDecoration: "underline" }}>
                {alvo === "conteudos" ? "conteúdos" : "episódios"}
              </Link>.
            </span>
          </div>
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
        {(configAtual.precisaIdioma || configAtual.precisaDuracao) && (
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
              <div className="form-group">
                <label className="form-label">Duração em minutos (opcional)</label>
                <input
                  type="number"
                  min="1"
                  className="input"
                  placeholder="Ex: 125"
                  value={duracaoMinutos}
                  onChange={(e) => setDuracaoMinutos(e.target.value)}
                  disabled={enviando}
                />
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

        {erro && <p className="error-msg">{erro}</p>}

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