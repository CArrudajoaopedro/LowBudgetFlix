import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiFetch } from "../services/api";
import { getToken } from "../services/auth.service";

export interface LegendaInput {
  id: number;
  linguagem: string; // "pt-BR", "en-US"
  label?: string;    
}

interface LegendaBlob extends LegendaInput {
  blobUrl: string;
}

interface VideoPlayerProps {
  videoId: number;
  legendas?: LegendaInput[];
  manifestEndpoint: string;
  historyEndpoint: string;
}

interface PlaybackManifest {
  progresso_atual: number;
}

type ResumeResult =
  | { endpoint: string; status: "ready"; position: number }
  | { endpoint: string; status: "error"; message: string };

const EMPTY_LEGENDAS: LegendaInput[] = [];
const PROGRESS_SAVE_INTERVAL_SECONDS = 15;
const RESUME_PROMPT_MIN_SECONDS = 5;

function getErrorMessage(payload: unknown, fallback: string) {
  if (typeof payload !== "object" || payload === null || !("error" in payload)) {
    return fallback;
  }

  const error = payload.error;
  if (typeof error !== "object" || error === null || !("message" in error)) {
    return fallback;
  }

  return typeof error.message === "string" ? error.message : fallback;
}

async function getResponseError(response: Response, fallback: string) {
  const payload = await response.json().catch(() => null);
  return getErrorMessage(payload, `${fallback} (HTTP ${response.status})`);
}

function formatPlaybackTime(seconds: number) {
  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;
  const paddedMinutes = String(minutes).padStart(2, "0");
  const paddedSeconds = String(remainingSeconds).padStart(2, "0");
  return hours > 0
    ? `${hours}:${paddedMinutes}:${paddedSeconds}`
    : `${minutes}:${paddedSeconds}`;
}

export function VideoPlayer({
  videoId,
  legendas = EMPTY_LEGENDAS,
  manifestEndpoint,
  historyEndpoint,
}: VideoPlayerProps) {
  const [legendasProntas, setLegendasProntas] = useState<LegendaBlob[]>([]);
  const [erroPlayer, setErroPlayer] = useState("");
  const [resumeResult, setResumeResult] = useState<ResumeResult | null>(null);
  const [resumeChoiceDismissedFor, setResumeChoiceDismissedFor] = useState<string | null>(null);
  const [erroSalvamento, setErroSalvamento] = useState("");
  const [videoReady, setVideoReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const latestPositionRef = useRef(0);
  const lastSavedPositionRef = useRef(0);
  const pendingPositionRef = useRef<number | null>(null);
  const saveLoopPromiseRef = useRef<Promise<void> | null>(null);
  const mountedRef = useRef(true);
  const videoSrc = useMemo(() => {
    const token = getToken();
    const auth = token ? `&token=${encodeURIComponent(token)}` : "";
    return `/api/faixas/${videoId}/play?video=1${auth}`;
  }, [videoId]);
  const currentResumeResult = resumeResult?.endpoint === manifestEndpoint
    ? resumeResult
    : null;
  const resumePosition = currentResumeResult?.status === "ready"
    ? currentResumeResult.position
    : 0;
  const resumeChoiceRequired = currentResumeResult?.status === "ready"
    && resumePosition >= RESUME_PROMPT_MIN_SECONDS
    && resumeChoiceDismissedFor !== manifestEndpoint;

  const saveProgress = useCallback((
    position: number,
    force = false,
    keepalive = false,
  ): Promise<void> => {
    const roundedPosition = Math.max(0, Math.floor(position));
    if (!Number.isFinite(roundedPosition)) return Promise.resolve();
    if (
      !force
      && Math.abs(roundedPosition - lastSavedPositionRef.current) < PROGRESS_SAVE_INTERVAL_SECONDS
    ) {
      return Promise.resolve();
    }

    pendingPositionRef.current = roundedPosition;
    if (saveLoopPromiseRef.current) return saveLoopPromiseRef.current;

    const saveLoop = async () => {
      while (pendingPositionRef.current !== null) {
        const positionToSave = pendingPositionRef.current;
        pendingPositionRef.current = null;
        try {
          const response = await apiFetch(historyEndpoint, {
            method: "PUT",
            body: JSON.stringify({ progresso: positionToSave }),
            keepalive,
          });
          if (!response.ok) {
            throw new Error(await getResponseError(response, "Não foi possível salvar seu progresso."));
          }
          lastSavedPositionRef.current = positionToSave;
          if (mountedRef.current) setErroSalvamento("");
        } catch (reason) {
          pendingPositionRef.current = null;
          if (mountedRef.current) {
            setErroSalvamento(
              reason instanceof Error ? reason.message : "Não foi possível salvar seu progresso.",
            );
          }
        }
      }
    };

    const savePromise = saveLoop().finally(() => {
      saveLoopPromiseRef.current = null;
    });
    saveLoopPromiseRef.current = savePromise;
    return savePromise;
  }, [historyEndpoint]);

  useEffect(() => {
    const controller = new AbortController();

    async function carregarProgresso() {
      try {
        const response = await apiFetch(manifestEndpoint, { signal: controller.signal });
        const payload = await response.json().catch(() => null) as PlaybackManifest | null;
        if (!response.ok) {
          throw new Error(await getErrorMessage(payload, `Não foi possível carregar o progresso (HTTP ${response.status}).`));
        }
        const progress = Number(payload?.progresso_atual);
        if (!Number.isFinite(progress) || progress < 0) {
          throw new Error("A API retornou um progresso de reprodução inválido.");
        }
        if (controller.signal.aborted) return;
        lastSavedPositionRef.current = progress;
        setResumeResult({ endpoint: manifestEndpoint, status: "ready", position: progress });
      } catch (reason) {
        if (!controller.signal.aborted) {
          setResumeResult({
            endpoint: manifestEndpoint,
            status: "error",
            message: reason instanceof Error ? reason.message : "Não foi possível carregar o progresso salvo.",
          });
        }
      }
    }

    void carregarProgresso();
    return () => controller.abort();
  }, [manifestEndpoint]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    function salvarUltimaPosicao() {
      if (latestPositionRef.current > 0) {
        void saveProgress(latestPositionRef.current, true, true);
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === "hidden") salvarUltimaPosicao();
    }

    window.addEventListener("pagehide", salvarUltimaPosicao);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", salvarUltimaPosicao);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      salvarUltimaPosicao();
    };
  }, [saveProgress]);

  useEffect(() => {
    if (legendas.length === 0) {
      return;
    }

    const controller = new AbortController();
    const urlsCriadas: string[] = [];

    async function carregarLegendas() {
      const resultados: LegendaBlob[] = [];

      for (const leg of legendas) {
        try {
          const resp = await apiFetch(`/api/faixas/${leg.id}/track`, {
            signal: controller.signal,
          });

          if (!resp.ok) {
            console.error(
              `Erro ao carregar legenda ${leg.linguagem}: HTTP ${resp.status}`,
            );
            continue;
          }

          const texto = await resp.text();
          const blob = new Blob([texto], { type: "text/vtt;charset=utf-8" });
          const blobUrl = URL.createObjectURL(blob);

          urlsCriadas.push(blobUrl);
          resultados.push({ ...leg, blobUrl });
        } catch (err) {
          if ((err as Error).name !== "AbortError") {
            console.error(`Erro ao carregar legenda ${leg.linguagem}:`, err);
          }
        }
      }

      if (!controller.signal.aborted) {
        setLegendasProntas(resultados);
      }
    }

    carregarLegendas();

    return () => {
      controller.abort();
      urlsCriadas.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [legendas]);

  return (
    <div style={{ width: "100%" }}>
      <video
        key={videoId}
        ref={videoRef}
        src={videoSrc}
        controls={currentResumeResult !== null && !resumeChoiceRequired}
        style={{
          width: "100%",
          maxHeight: "80vh",
          backgroundColor: "#000",
          borderRadius: "var(--radius-md)",
        }}
        onLoadedMetadata={(event) => {
          setVideoReady(true);
          latestPositionRef.current = event.currentTarget.currentTime;
        }}
        onLoadStart={() => {
          setVideoReady(false);
          setErroPlayer("");
        }}
        onTimeUpdate={(event) => {
          const video = event.currentTarget;
          latestPositionRef.current = video.currentTime;
          if (!video.paused) void saveProgress(video.currentTime);
        }}
        onPause={(event) => {
          const position = event.currentTarget.currentTime;
          latestPositionRef.current = position;
          if (position > 0) void saveProgress(position, true);
        }}
        onError={() => setErroPlayer("Não foi possível carregar o vídeo.")}
      >
        {legendasProntas
          .filter((leg) => legendas.some(({ id }) => id === leg.id))
          .map((leg, index) => (
          <track
            key={leg.id}
            kind="subtitles"
            src={leg.blobUrl}
            srcLang={leg.linguagem}
            label={leg.label || leg.linguagem}
            default={index === 0}
          />
          ))}
      </video>

      {!currentResumeResult && (
        <p className="playback-status" role="status">Consultando progresso salvo...</p>
      )}
      {currentResumeResult?.status === "error" && (
        <p className="error-msg" role="alert" style={{ marginTop: "8px" }}>
          Não foi possível consultar o progresso salvo. {currentResumeResult.message}
        </p>
      )}
      {resumeChoiceRequired && (
        <div className="playback-resume">
          <p>Você parou em {formatPlaybackTime(resumePosition)}.</p>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!videoReady}
            onClick={() => {
              const video = videoRef.current;
              if (!video) return;
              video.currentTime = resumePosition;
              latestPositionRef.current = resumePosition;
              setResumeChoiceDismissedFor(manifestEndpoint);
              void video.play().catch(() => {
                setErroPlayer("O navegador não conseguiu iniciar a reprodução.");
              });
            }}
          >
            {videoReady ? "Continuar de onde parou" : "Preparando vídeo..."}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!videoReady}
            onClick={() => {
              const video = videoRef.current;
              if (!video) return;
              latestPositionRef.current = 0;
              lastSavedPositionRef.current = 0;
              video.currentTime = 0;
              void saveProgress(0, true).then(() => video.play()).catch(() => {
                setErroPlayer("O navegador não conseguiu iniciar a reprodução.");
              });
              setResumeChoiceDismissedFor(manifestEndpoint);
            }}
          >
            Começar do início
          </button>
        </div>
      )}

      {erroSalvamento && (
        <p className="error-msg" role="alert" style={{ marginTop: "8px" }}>
          Não foi possível salvar o progresso. {erroSalvamento}
        </p>
      )}

      {erroPlayer && (
        <p className="error-msg" style={{ marginTop: "8px" }}>
          {erroPlayer}
        </p>
      )}
    </div>
  );
}