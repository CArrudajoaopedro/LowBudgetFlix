import { useEffect, useState } from "react";
import { useEvent } from "expo";
import * as ScreenOrientation from "expo-screen-orientation";
import { VideoView, useVideoPlayer, type VideoSource } from "expo-video";
import {
  ActivityIndicator,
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
  const endpoint = episodeId
    ? `/api/episodios/${episodeId}/faixas?tipo=video`
    : `/api/conteudos/${contentId}/faixas?tipo=video`;
  const subtitleEndpoint = episodeId
    ? `/api/episodios/${episodeId}/faixas?tipo=legenda`
    : `/api/conteudos/${contentId}/faixas?tipo=legenda`;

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
              nativeControls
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
