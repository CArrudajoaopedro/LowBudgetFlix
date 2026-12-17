import { useCallback, useEffect, useRef, useState } from "react";
import { useEvent } from "expo";
import * as ScreenOrientation from "expo-screen-orientation";
import { VideoView, useVideoPlayer, type VideoSource } from "expo-video";
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAuth } from "../contexts/AuthContext";
import type { RootStackParamList } from "../navigation/types";
import type { SubtitleFileTrack, VideoTrack } from "../types";
import { API_BASE_URL } from "../config";
import { apiRequest, apiRequestText } from "../services/api";
import { theme } from "../styles/theme";
import { components } from "../styles/components";
import { playerScreenStyles } from "../styles/screens";

type Props = NativeStackScreenProps<RootStackParamList, "Player">;

interface SubtitleCue {
  start: number;
  end: number;
  text: string;
}

interface PlaybackManifest {
  progresso_atual: number;
}

const PROGRESS_SAVE_INTERVAL_SECONDS = 15;
const RESUME_PROMPT_MIN_SECONDS = 5;

function parseTimestamp(value: string) {
  const parts = value.trim().split(/\s+/)[0].split(":");
  if (parts.length === 3) {
    return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
  }
  if (parts.length === 2) {
    return Number(parts[0]) * 60 + Number(parts[1]);
  }
  return Number.NaN;
}

function parseWebVtt(source: string): SubtitleCue[] {
  return source
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .split(/\n[ \t]*\n+/)
    .flatMap((block) => {
      const lines = block.split("\n");
      const timingIndex = lines.findIndex((line) => line.includes("-->"));
      if (timingIndex < 0) return [];

      const [startValue, endValue] = lines[timingIndex].split("-->");
      if (!startValue || !endValue) return [];

      const start = parseTimestamp(startValue);
      const end = parseTimestamp(endValue);
      const text = lines
        .slice(timingIndex + 1)
        .join("\n")
        .replace(/<[^>]*>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&nbsp;/g, " ")
        .replace(/&quot;/g, "\"")
        .replace(/&#39;/g, "'")
        .trim();

      return Number.isFinite(start) && Number.isFinite(end) && end > start && text
        ? [{ start, end, text }]
        : [];
    });
}

export function PlayerScreen({ navigation, route }: Props) {
  const { contentId, episodeId, title, subtitle } = route.params;
  const { token } = useAuth();
  const player = useVideoPlayer(null, (videoPlayer) => {
    videoPlayer.timeUpdateEventInterval = 0.25;
  });
  const { status, error: nativePlaybackError } = useEvent(player, "statusChange", {
    status: player.status,
  });
  const { currentTime } = useEvent(player, "timeUpdate", {
    currentTime: player.currentTime,
    currentLiveTimestamp: player.currentLiveTimestamp,
    currentOffsetFromLive: player.currentOffsetFromLive,
    bufferedPosition: player.bufferedPosition,
  });
  const { isPlaying } = useEvent(player, "playingChange", {
    isPlaying: player.playing,
  });
  const [tracks, setTracks] = useState<VideoTrack[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sourceError, setSourceError] = useState("");
  const [subtitleTracks, setSubtitleTracks] = useState<SubtitleFileTrack[]>([]);
  const [selectedSubtitleId, setSelectedSubtitleId] = useState<number | null>(null);
  const [subtitleCues, setSubtitleCues] = useState<SubtitleCue[]>([]);
  const [loadedSubtitleId, setLoadedSubtitleId] = useState<number | null>(null);
  const [loadingSubtitleTracks, setLoadingSubtitleTracks] = useState(true);
  const [loadingSubtitleFile, setLoadingSubtitleFile] = useState(false);
  const [subtitleError, setSubtitleError] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState("");
  const [resumeResult, setResumeResult] = useState<{
    endpoint: string;
    status: "ready" | "error";
    position: number;
    error?: string;
  } | null>(null);
  const [resumeChoiceDismissedFor, setResumeChoiceDismissedFor] = useState<string | null>(null);
  const [progressSaveError, setProgressSaveError] = useState("");
  const lastSavedPositionRef = useRef(0);
  const latestTimeRef = useRef(currentTime);
  const pendingPositionRef = useRef<number | null>(null);
  const saveLoopPromiseRef = useRef<Promise<void> | null>(null);
  const wasPlayingRef = useRef(false);
  const mountedRef = useRef(true);
  const endpoint = episodeId
    ? `/api/episodios/${episodeId}/faixas?tipo=video`
    : `/api/conteudos/${contentId}/faixas?tipo=video`;
  const subtitleEndpoint = episodeId
    ? `/api/episodios/${episodeId}/faixas?tipo=legenda`
    : `/api/conteudos/${contentId}/faixas?tipo=legenda`;
  const manifestEndpoint = episodeId
    ? `/api/episodios/${episodeId}/assistir`
    : `/api/conteudos/${contentId}/assistir`;
  const historyEndpoint = episodeId
    ? `/api/episodios/${episodeId}/historico`
    : `/api/conteudos/${contentId}/historico`;

  const saveProgress = useCallback((position: number, force = false): Promise<void> => {
    const roundedPosition = Math.max(0, Math.floor(position));
    if (!token || !Number.isFinite(roundedPosition)) return Promise.resolve();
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
          await apiRequest(
            historyEndpoint,
            {
              method: "PUT",
              body: JSON.stringify({ progresso: positionToSave }),
            },
            token,
          );
          lastSavedPositionRef.current = positionToSave;
          if (mountedRef.current) setProgressSaveError("");
        } catch (reason) {
          pendingPositionRef.current = null;
          if (mountedRef.current) {
            setProgressSaveError(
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
  }, [historyEndpoint, token]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadTracks() {
      try {
        const result = await apiRequest<VideoTrack[]>(endpoint, { signal: controller.signal }, token);
        if (controller.signal.aborted) return;
        const sorted = [...result].sort((a, b) => {
          const qualityA = Number.parseInt(a.resolucao ?? "", 10) || 0;
          const qualityB = Number.parseInt(b.resolucao ?? "", 10) || 0;
          return qualityB - qualityA;
        });
        setTracks(sorted);
        setSelectedId(sorted[0]?.id ?? null);
      } catch (reason) {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : "Não foi possível carregar o vídeo.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadTracks();
    return () => controller.abort();
  }, [endpoint, token]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadResumePosition() {
      try {
        const manifest = await apiRequest<PlaybackManifest>(
          manifestEndpoint,
          { signal: controller.signal },
          token,
        );
        if (controller.signal.aborted) return;
        const progress = Number(manifest.progresso_atual);
        if (!Number.isFinite(progress) || progress < 0) {
          throw new Error("A API retornou um progresso de reprodução inválido.");
        }
        lastSavedPositionRef.current = progress;
        setResumeResult({ endpoint: manifestEndpoint, status: "ready", position: progress });
      } catch (reason) {
        if (controller.signal.aborted) return;
        setResumeResult({
          endpoint: manifestEndpoint,
          status: "error",
          position: 0,
          error: reason instanceof Error ? reason.message : "Não foi possível carregar o progresso salvo.",
        });
      }
    }

    void loadResumePosition();
    return () => controller.abort();
  }, [manifestEndpoint, token]);

  useEffect(() => {
    latestTimeRef.current = currentTime;
  }, [currentTime]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSubtitleTracks() {
      try {
        const result = await apiRequest<SubtitleFileTrack[]>(
          subtitleEndpoint,
          { signal: controller.signal },
          token,
        );
        if (controller.signal.aborted) return;
        setSubtitleTracks(result);
        setSelectedSubtitleId(result[0]?.id ?? null);
      } catch (reason) {
        if (!controller.signal.aborted) {
          setSubtitleError(reason instanceof Error ? reason.message : "Não foi possível carregar as legendas.");
        }
      } finally {
        if (!controller.signal.aborted) setLoadingSubtitleTracks(false);
      }
    }

    void loadSubtitleTracks();
    return () => controller.abort();
  }, [subtitleEndpoint, token]);

  useEffect(() => {
    if (!selectedId || !token) return;
    let active = true;

    const source: VideoSource = {
      uri: `${API_BASE_URL}/api/faixas/${selectedId}/play`,
      contentType: "progressive",
      headers: { Authorization: `Bearer ${token}` },
    };

    player.replaceAsync(source).catch((reason: unknown) => {
      if (active) {
        setSourceError(reason instanceof Error ? reason.message : "Não foi possível preparar a reprodução.");
      }
    });

    return () => {
      active = false;
      player.pause();
    };
  }, [player, selectedId, token]);

  useEffect(() => {
    if (isPlaying) {
      wasPlayingRef.current = true;
      void saveProgress(currentTime);
    } else if (wasPlayingRef.current) {
      wasPlayingRef.current = false;
      if (currentTime > 0) void saveProgress(currentTime, true);
    }
  }, [currentTime, isPlaying, saveProgress]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (latestTimeRef.current > 0) {
        void saveProgress(latestTimeRef.current, true);
      }
    };
  }, [saveProgress]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active" && latestTimeRef.current > 0) {
        void saveProgress(latestTimeRef.current, true);
      }
    });
    return () => subscription.remove();
  }, [saveProgress]);

  useEffect(() => {
    if (selectedSubtitleId === null || !token) return;

    const controller = new AbortController();
    async function loadSubtitleFile() {
      await Promise.resolve();
      if (controller.signal.aborted) return;
      setLoadingSubtitleFile(true);
      setSubtitleError("");
      try {
        const source = await apiRequestText(
          `/api/faixas/${selectedSubtitleId}/track`,
          { signal: controller.signal },
          token,
        );
        if (controller.signal.aborted) return;
        const cues = parseWebVtt(source);
        setSubtitleCues(cues);
        setLoadedSubtitleId(selectedSubtitleId);
        if (cues.length === 0) {
          setSubtitleError("A faixa selecionada não contém legendas válidas.");
        }
      } catch (reason) {
        if (!controller.signal.aborted) {
          setSubtitleCues([]);
          setLoadedSubtitleId(null);
          setSubtitleError(reason instanceof Error ? reason.message : "Não foi possível carregar esta legenda.");
        }
      } finally {
        if (!controller.signal.aborted) setLoadingSubtitleFile(false);
      }
    }

    void loadSubtitleFile();
    return () => controller.abort();
  }, [selectedSubtitleId, token]);

  const activeSubtitle = selectedSubtitleId === loadedSubtitleId
    ? subtitleCues
      .filter((cue) => currentTime >= cue.start && currentTime < cue.end)
      .map((cue) => cue.text)
      .join("\n")
    : "";
  const playbackError = sourceError
    || (status === "error" ? nativePlaybackError?.message || "O player não conseguiu carregar este vídeo." : "");
  const resumeStatus = resumeResult?.endpoint === manifestEndpoint ? resumeResult.status : "loading";
  const resumePosition = resumeResult?.endpoint === manifestEndpoint ? resumeResult.position : 0;
  const resumeError = resumeResult?.endpoint === manifestEndpoint ? resumeResult.error : "";
  const resumeChoiceRequired = resumeStatus === "ready"
    && resumePosition >= RESUME_PROMPT_MIN_SECONDS
    && resumeChoiceDismissedFor !== manifestEndpoint;
  const playerReady = status === "readyToPlay";

  function startPlayback(position: number) {
    player.seekBy(position - player.currentTime);
    setResumeChoiceDismissedFor(manifestEndpoint);
    player.play();
  }

  async function restartPlayback() {
    lastSavedPositionRef.current = 0;
    await saveProgress(0, true);
    startPlayback(0);
  }

  useEffect(() => {
    navigation.setOptions({ headerShown: !isFullscreen });
  }, [isFullscreen, navigation]);

  useEffect(() => {
    if (!isFullscreen) return;
    return () => {
      if (Platform.OS !== "web") {
        void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch((reason: unknown) => {
          console.error("Não foi possível restaurar a orientação retrato.", reason);
        });
      }
    };
  }, [isFullscreen]);

  useEffect(() => {
    if (!isFullscreen) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      setIsFullscreen(false);
      return true;
    });
    return () => subscription.remove();
  }, [isFullscreen]);

  async function enterFullscreen() {
    setFullscreenError("");
    try {
      if (Platform.OS !== "web") {
        await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
      }
      setIsFullscreen(true);
    } catch (reason) {
      setFullscreenError(reason instanceof Error ? reason.message : "Não foi possível abrir a tela cheia.");
    }
  }

  return (
    <ScrollView
      style={[components.screen, isFullscreen && playerScreenStyles.fullscreenPage]}
      contentContainerStyle={isFullscreen ? playerScreenStyles.fullscreenContent : playerScreenStyles.content}
      showsVerticalScrollIndicator={false}
      scrollEnabled={!isFullscreen}
    >
      <StatusBar hidden={isFullscreen} style="light" />
      <Text style={[playerScreenStyles.heading, isFullscreen && playerScreenStyles.hidden]}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={[playerScreenStyles.subtitle, isFullscreen && playerScreenStyles.hidden]}>
          {subtitle}
        </Text>
      ) : null}

      <View
        style={[
          playerScreenStyles.videoBox,
          isFullscreen ? playerScreenStyles.fullscreenVideoBox : playerScreenStyles.inlineVideoBox,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="large" color={theme.colors.accentPrimary} />
        ) : tracks.length ? (
          <View style={playerScreenStyles.videoSurface}>
            <VideoView
              style={playerScreenStyles.video}
              player={player}
              nativeControls={resumeStatus !== "loading" && !resumeChoiceRequired}
              fullscreenOptions={{ enable: false }}
              contentFit="contain"
              surfaceType={Platform.OS === "android" ? "textureView" : undefined}
            />
            {activeSubtitle ? (
              <View
                pointerEvents="none"
                style={[
                  playerScreenStyles.subtitleOverlay,
                  isFullscreen && playerScreenStyles.fullscreenSubtitleOverlay,
                ]}
              >
                <Text style={playerScreenStyles.subtitleText}>{activeSubtitle}</Text>
              </View>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isFullscreen ? "Sair da tela cheia" : "Assistir em tela cheia"}
              onPress={() => {
                if (isFullscreen) setIsFullscreen(false);
                else void enterFullscreen();
              }}
              style={playerScreenStyles.fullscreenButton}
            >
              <Text style={playerScreenStyles.fullscreenButtonText}>
                {isFullscreen ? "Sair" : "Tela cheia"}
              </Text>
            </Pressable>
          </View>
        ) : (
          <Text style={playerScreenStyles.playerMessage}>
            {error || "Este título ainda não possui uma faixa de vídeo disponível."}
          </Text>
        )}
      </View>

      {resumeChoiceRequired ? (
        <View style={playerScreenStyles.resumePanel}>
          <Text style={playerScreenStyles.resumeText}>
            Você parou em {formatPlaybackTime(resumePosition)}.
          </Text>
          <Pressable
            accessibilityRole="button"
            disabled={!playerReady}
            onPress={() => startPlayback(resumePosition)}
            style={[playerScreenStyles.resumeButton, !playerReady && playerScreenStyles.resumeButtonDisabled]}
          >
            <Text style={playerScreenStyles.resumeButtonText}>
              {playerReady ? "Continuar de onde parou" : "Preparando vídeo..."}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={!playerReady}
            onPress={() => void restartPlayback()}
            style={playerScreenStyles.restartButton}
          >
            <Text style={[playerScreenStyles.restartButtonText, !playerReady && playerScreenStyles.resumeButtonTextDisabled]}>
              Começar do início
            </Text>
          </Pressable>
        </View>
      ) : null}
      {resumeError ? (
        <Text style={playerScreenStyles.error} accessibilityRole="alert">
          Não foi possível consultar o progresso salvo. {resumeError}
        </Text>
      ) : null}
      {progressSaveError ? (
        <Text style={playerScreenStyles.error} accessibilityRole="alert">
          Não foi possível salvar o progresso. {progressSaveError}
        </Text>
      ) : null}

      <View style={isFullscreen && playerScreenStyles.hidden}>
        {tracks.length > 1 ? (
          <>
            <Text style={playerScreenStyles.sectionTitle}>Qualidade</Text>
            <View style={playerScreenStyles.trackRow}>
              {tracks.map((track, index) => {
                const selected = track.id === selectedId;
                return (
                  <Pressable
                    key={track.id}
                    onPress={() => {
                      setSourceError("");
                      setSelectedId(track.id);
                    }}
                    style={[playerScreenStyles.trackChip, selected && playerScreenStyles.trackChipSelected]}
                  >
                    <Text style={[playerScreenStyles.trackText, selected && playerScreenStyles.trackTextSelected]}>
                      {[track.resolucao || `Vídeo ${index + 1}`, track.linguagem, track.flag_original ? "Original" : null].filter(Boolean).join(" · ")}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}
        {subtitleTracks.length > 0 ? (
          <View style={playerScreenStyles.subtitleSection}>
            <Text style={playerScreenStyles.sectionTitle}>Legendas</Text>
            <View style={playerScreenStyles.trackRow}>
              <Pressable
                onPress={() => {
                  setSelectedSubtitleId(null);
                  setSubtitleError("");
                }}
                style={[
                  playerScreenStyles.trackChip,
                  selectedSubtitleId === null && playerScreenStyles.trackChipSelected,
                ]}
              >
                <Text style={[
                  playerScreenStyles.trackText,
                  selectedSubtitleId === null && playerScreenStyles.trackTextSelected,
                ]}>
                  Desativadas
                </Text>
              </Pressable>
              {subtitleTracks.map((track) => {
                const selected = track.id === selectedSubtitleId;
                return (
                  <Pressable
                    key={track.id}
                    onPress={() => setSelectedSubtitleId(track.id)}
                    style={[playerScreenStyles.trackChip, selected && playerScreenStyles.trackChipSelected]}
                  >
                    <Text style={[playerScreenStyles.trackText, selected && playerScreenStyles.trackTextSelected]}>
                      {track.linguagem || "Legenda"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {loadingSubtitleFile || loadingSubtitleTracks ? (
              <ActivityIndicator style={playerScreenStyles.subtitleStatus} color={theme.colors.accentPrimary} />
            ) : subtitleError ? (
              <Text style={playerScreenStyles.error}>{subtitleError}</Text>
            ) : null}
          </View>
        ) : loadingSubtitleTracks ? (
          <ActivityIndicator style={playerScreenStyles.subtitleStatus} color={theme.colors.accentPrimary} />
        ) : subtitleError ? (
          <Text style={playerScreenStyles.error}>{subtitleError}</Text>
        ) : null}
        {!loadingSubtitleTracks && subtitleTracks.length === 0 && !subtitleError ? (
          <Text style={playerScreenStyles.subtitleStatus}>Nenhuma legenda disponível para este título.</Text>
        ) : null}
        {playbackError ? <Text style={playerScreenStyles.error}>{playbackError}</Text> : null}
        {fullscreenError ? <Text style={playerScreenStyles.error}>{fullscreenError}</Text> : null}
      </View>
    </ScrollView>
  );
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
