import { useEffect, useMemo, useState } from "react";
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
}

const EMPTY_LEGENDAS: LegendaInput[] = [];

export function VideoPlayer({
  videoId,
  legendas = EMPTY_LEGENDAS,
}: VideoPlayerProps) {
  const [legendasProntas, setLegendasProntas] = useState<LegendaBlob[]>([]);
  const [erroPlayer, setErroPlayer] = useState("");
  const videoSrc = useMemo(() => {
    const token = getToken();
    const auth = token ? `&token=${encodeURIComponent(token)}` : "";
    return `/api/faixas/${videoId}/play?video=1${auth}`;
  }, [videoId]);

  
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
        src={videoSrc}
        controls
        style={{
          width: "100%",
          maxHeight: "80vh",
          backgroundColor: "#000",
          borderRadius: "var(--radius-md)",
        }}
        onError={() => setErroPlayer("Não foi possível carregar o vídeo.")}
        onLoadStart={() => setErroPlayer("")}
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

      {erroPlayer && (
        <p className="error-msg" style={{ marginTop: "8px" }}>
          {erroPlayer}
        </p>
      )}
    </div>
  );
}