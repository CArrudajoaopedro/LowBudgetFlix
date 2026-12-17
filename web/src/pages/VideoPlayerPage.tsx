import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiFetch } from "../services/api";
import { Navbar } from "../components/Navbar";
import { VideoPlayer, type LegendaInput } from "../components/VideoPlayer";

interface ConteudoResponse {
  id: number;
  titulo: string;
  tipo: "filme" | "serie";
  sinopse?: string;
}

interface EpisodioResponse {
  id: number;
  id_conteudo: number;
  titulo: string;
  sinopse?: string;
  temporada: number;
  numero: number;
}

interface FaixaResponse {
  id: number;
  tipo: string;
  linguagem: string | null;
  resolucao: string | null;
  flag_original: boolean | null;
}

interface PlaybackData {
  titulo: string;
  subtitulo: string;
  sinopse?: string;
  idConteudo: number;
  videos: FaixaResponse[];
  legendas: LegendaInput[];
}

type PlaybackState =
  | { endpoint: string; status: "ready"; data: PlaybackData }
  | { endpoint: string; status: "error"; message: string };

function getApiErrorMessage(payload: unknown): string | undefined {
  if (typeof payload !== "object" || payload === null || !("error" in payload)) {
    return undefined;
  }

  const error = payload.error;
  if (typeof error !== "object" || error === null || !("message" in error)) {
    return undefined;
  }

  return typeof error.message === "string" ? error.message : undefined;
}

async function fetchJson<T>(
  endpoint: string,
  signal: AbortSignal,
  fallbackMessage: string,
): Promise<T> {
  const response = await apiFetch(endpoint, { signal });
  const payload = (await response.json().catch(() => null)) as T | null;

  if (!response.ok) {
    const apiMessage = getApiErrorMessage(payload);
    throw new Error(apiMessage || `${fallbackMessage} (HTTP ${response.status})`);
  }

  if (payload === null) {
    throw new Error(fallbackMessage);
  }

  return payload as T;
}

function toLegendas(faixas: FaixaResponse[]): LegendaInput[] {
  return faixas.map((faixa) => ({
    id: faixa.id,
    linguagem: faixa.linguagem || "und",
    label: faixa.linguagem || "Legenda",
  }));
}

function sortVideos(videos: FaixaResponse[]): FaixaResponse[] {
  return [...videos].sort((a, b) => {
    const resolutionA = Number.parseInt(a.resolucao || "", 10) || 0;
    const resolutionB = Number.parseInt(b.resolucao || "", 10) || 0;
    return resolutionB - resolutionA;
  });
}

async function loadPlaybackData(
  kind: "filme" | "episodio",
  id: number,
  signal: AbortSignal,
): Promise<PlaybackData> {
  if (kind === "filme") {
    const [conteudo, videos, legendas] = await Promise.all([
      fetchJson<ConteudoResponse>(
        `/api/conteudos/${id}`,
        signal,
        "Não foi possível carregar o filme.",
      ),
      fetchJson<FaixaResponse[]>(
        `/api/conteudos/${id}/faixas?tipo=video`,
        signal,
        "Não foi possível carregar os vídeos do filme.",
      ),
      fetchJson<FaixaResponse[]>(
        `/api/conteudos/${id}/faixas?tipo=legenda`,
        signal,
        "Não foi possível carregar as legendas do filme.",
      ),
    ]);

    if (conteudo.tipo !== "filme") {
      throw new Error("Este conteúdo não é um filme.");
    }

    return {
      titulo: conteudo.titulo,
      subtitulo: "Filme",
      sinopse: conteudo.sinopse,
      idConteudo: conteudo.id,
      videos: sortVideos(videos),
      legendas: toLegendas(legendas),
    };
  }

  const episodio = await fetchJson<EpisodioResponse>(
    `/api/episodios/${id}`,
    signal,
    "Não foi possível carregar o episódio.",
  );
  const [conteudo, videos, legendas] = await Promise.all([
    fetchJson<ConteudoResponse>(
      `/api/conteudos/${episodio.id_conteudo}`,
      signal,
      "Não foi possível carregar a série.",
    ),
    fetchJson<FaixaResponse[]>(
      `/api/episodios/${id}/faixas?tipo=video`,
      signal,
      "Não foi possível carregar os vídeos do episódio.",
    ),
    fetchJson<FaixaResponse[]>(
      `/api/episodios/${id}/faixas?tipo=legenda`,
      signal,
      "Não foi possível carregar as legendas do episódio.",
    ),
  ]);

  return {
    titulo: episodio.titulo,
    subtitulo: `${conteudo.titulo} · Temporada ${episodio.temporada}, episódio ${episodio.numero}`,
    sinopse: episodio.sinopse,
    idConteudo: conteudo.id,
    videos: sortVideos(videos),
    legendas: toLegendas(legendas),
  };
}

function PlaybackPage({
  kind,
  id,
}: {
  kind: "filme" | "episodio";
  id?: string;
}) {
  const numericId = id ? Number(id) : Number.NaN;
  const endpoint =
    Number.isSafeInteger(numericId) && numericId > 0
      ? `/assistir/${kind}/${numericId}`
      : "";
  const manifestEndpoint = kind === "filme"
    ? `/api/conteudos/${numericId}/assistir`
    : `/api/episodios/${numericId}/assistir`;
  const historyEndpoint = kind === "filme"
    ? `/api/conteudos/${numericId}/historico`
    : `/api/episodios/${numericId}/historico`;
  const [state, setState] = useState<PlaybackState | null>(null);
  const currentState = state?.endpoint === endpoint ? state : null;

  useEffect(() => {
    if (!endpoint) return;

    const controller = new AbortController();

    async function carregar() {
      try {
        const data = await loadPlaybackData(kind, numericId, controller.signal);
        if (!controller.signal.aborted) {
          setState({ endpoint, status: "ready", data });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setState({
            endpoint,
            status: "error",
            message:
              error instanceof Error
                ? error.message
                : "Não foi possível carregar a reprodução.",
          });
        }
      }
    }

    void carregar();
    return () => controller.abort();
  }, [endpoint, kind, numericId]);

  const voltarPara = currentState?.status === "ready"
    ? `/conteudo/${currentState.data.idConteudo}`
    : "/";

  return (
    <div className="container playback-page">
      <Navbar />

      <div className="playback-back">
        <Link to={voltarPara} className="btn btn-secondary">
          ← {kind === "filme" ? "Voltar ao conteúdo" : "Voltar à série"}
        </Link>
      </div>

      {!endpoint ? (
        <p className="error-msg">Identificador de reprodução inválido.</p>
      ) : !currentState ? (
        <p className="playback-status">Carregando reprodução...</p>
      ) : currentState.status === "error" ? (
        <p className="error-msg">{currentState.message}</p>
      ) : (
        <main>
          <header className="playback-header">
            <div>
              <p className="playback-eyebrow">{currentState.data.subtitulo}</p>
              <h1>{currentState.data.titulo}</h1>
            </div>

            {currentState.data.videos.length > 1 && (
              <label className="playback-quality">
                <span>Qualidade</span>
                <select
                  className="select"
                  value={currentState.data.videos[0].id}
                  onChange={(event) => {
                    const selectedId = Number(event.target.value);
                    setState((previous) => {
                      if (previous?.endpoint !== endpoint || previous.status !== "ready") {
                        return previous;
                      }
                      return {
                        ...previous,
                        data: {
                          ...previous.data,
                          videos: [
                            ...previous.data.videos.filter((video) => video.id === selectedId),
                            ...previous.data.videos.filter((video) => video.id !== selectedId),
                          ],
                        },
                      };
                    });
                  }}
                >
                  {currentState.data.videos.map((video, index) => (
                    <option key={video.id} value={video.id}>
                      {[video.resolucao || `Vídeo ${index + 1}`, video.linguagem, video.flag_original ? "Original" : null].filter(Boolean).join(" · ")}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </header>

          {currentState.data.videos.length === 0 ? (
            <section className="playback-empty card">
              <h2>Vídeo indisponível</h2>
              <p>Este título ainda não possui uma faixa de vídeo cadastrada.</p>
            </section>
          ) : (
            <section className="playback-video card">
              <VideoPlayer
                videoId={currentState.data.videos[0].id}
                legendas={currentState.data.legendas}
                manifestEndpoint={manifestEndpoint}
                historyEndpoint={historyEndpoint}
              />
            </section>
          )}

          {currentState.data.sinopse && (
            <p className="playback-synopsis">{currentState.data.sinopse}</p>
          )}
        </main>
      )}
    </div>
  );
}

export function FilmePlayerPage() {
  const { id } = useParams<{ id: string }>();
  return <PlaybackPage kind="filme" id={id} />;
}

export function EpisodioPlayerPage() {
  const { id } = useParams<{ id: string }>();
  return <PlaybackPage kind="episodio" id={id} />;
}
