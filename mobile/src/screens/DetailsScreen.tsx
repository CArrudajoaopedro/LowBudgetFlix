import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAuth } from "../contexts/AuthContext";
import type { RootStackParamList } from "../navigation/types";
import type { Category, Content, Credit, Episode } from "../types";
import { apiRequest, getMediaUrl } from "../services/api";
import { theme } from "../styles/theme";
import { components } from "../styles/components";
import { detailsStyles } from "../styles/screens";

type Props = NativeStackScreenProps<RootStackParamList, "Details">;

interface ContentDetailsResponse {
  conteudo?: Content;
  [key: string]: unknown;
}

interface CategoriesResponse {
  categorias: Category[];
}

interface CreditsResponse {
  creditos: Record<string, Credit[]>;
}

export function DetailsScreen({ route, navigation }: Props) {
  const { contentId } = route.params;
  const { token } = useAuth();
  const [content, setContent] = useState<Content | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [creditGroups, setCreditGroups] = useState<[string, Credit[]][]>([]);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [activeSeason, setActiveSeason] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDetails() {
      try {
        const [contentResponse, categoryResponse] = await Promise.all([
          apiRequest<ContentDetailsResponse | Content>(
            `/api/conteudos/${contentId}`,
            { signal: controller.signal },
            token,
          ),
          apiRequest<CategoriesResponse>(
            `/api/conteudos/${contentId}/categorias`,
            { signal: controller.signal },
            token,
          ),
        ]);
        if (controller.signal.aborted) return;

        const item = "conteudo" in contentResponse && contentResponse.conteudo
          ? contentResponse.conteudo
          : contentResponse as Content;
        setContent(item);
        setCategories(categoryResponse.categorias ?? []);

        try {
          const creditResponse = await apiRequest<CreditsResponse>(
            `/api/conteudos/${contentId}/creditos`,
            { signal: controller.signal },
            token,
          );
          if (!controller.signal.aborted) {
            setCreditGroups(Object.entries(creditResponse.creditos ?? {}).filter(([, group]) => group.length > 0));
          }
        } catch (reason) {
          if (!controller.signal.aborted) {
            setError(reason instanceof Error ? reason.message : "Não foi possível carregar o elenco.");
          }
        }

        if (item.tipo === "serie") {
          const result = await apiRequest<Episode[]>(
            `/api/episodios/serie/${contentId}`,
            { signal: controller.signal },
            token,
          );
          if (controller.signal.aborted) return;
          const sorted = [...result].sort((a, b) => a.temporada - b.temporada || a.numero - b.numero);
          setEpisodes(sorted);
          setActiveSeason(sorted[0]?.temporada ?? 1);
        }
      } catch (reason) {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : "Não foi possível carregar os detalhes.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadDetails();
    return () => controller.abort();
  }, [contentId, token]);

  const seasons = useMemo(
    () => [...new Set(episodes.map((episode) => episode.temporada))].sort((a, b) => a - b),
    [episodes],
  );
  const visibleEpisodes = episodes.filter((episode) => episode.temporada === activeSeason);
  const imageUri = getMediaUrl(content?.url_thumbnail);

  if (loading) {
    return (
      <View style={[components.screen, detailsStyles.loading]}>
        <ActivityIndicator size="large" color={theme.colors.accentPrimary} />
        <Text style={components.textSecondary}>Carregando detalhes...</Text>
      </View>
    );
  }

  if (!content) {
    return (
      <View style={[components.screen, detailsStyles.loading]}>
        <Text style={components.errorMsg}>{error || "Conteúdo não encontrado."}</Text>
        <Pressable onPress={() => navigation.goBack()} style={detailsStyles.backButton}>
          <Text style={detailsStyles.backButtonText}>Voltar ao catálogo</Text>
        </Pressable>
      </View>
    );
  }

  const isSeries = content.tipo === "serie";
  const year = content.lancamento ? new Date(content.lancamento).getFullYear() : null;

  return (
    <ScrollView
      style={components.screen}
      contentContainerStyle={detailsStyles.scroll}
      showsVerticalScrollIndicator={false}
    >
      {error ? <Text style={components.errorMsg}>{error}</Text> : null}
      <View style={detailsStyles.posterWrap}>
        {imageUri && !imageFailed ? (
          <Image
            source={{ uri: imageUri }}
            style={detailsStyles.poster}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View style={[detailsStyles.poster, detailsStyles.posterFallback]}>
            <Text style={detailsStyles.fallbackMark}>LB</Text>
          </View>
        )}
      </View>

      <Text style={detailsStyles.title}>{content.titulo}</Text>
      <View style={detailsStyles.badges}>
        <View style={[components.metaBadge, detailsStyles.typeBadge]}>
          <Text style={[components.metaBadgeText, detailsStyles.typeBadgeText]}>
            {isSeries ? "Série" : "Filme"}
          </Text>
        </View>
        {year && Number.isFinite(year) ? (
          <View style={components.metaBadge}><Text style={components.metaBadgeText}>{year}</Text></View>
        ) : null}
        {content.duracao && !isSeries ? (
          <View style={components.metaBadge}><Text style={components.metaBadgeText}>{Math.round(content.duracao / 60)} min</Text></View>
        ) : null}
      </View>

      {categories.length ? (
        <View style={detailsStyles.categories}>
          {categories.map((category) => (
            <Pressable
              key={category.id}
              style={detailsStyles.categoryChip}
              onPress={() => navigation.navigate("CategoryContents", {
                categoryId: category.id,
                categoryName: category.nome,
              })}
            >
              <Text style={detailsStyles.categoryText}>{category.nome}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {content.sinopse ? <Text style={detailsStyles.synopsis}>{content.sinopse}</Text> : null}

      {!isSeries ? (
        <Pressable
          style={detailsStyles.watchButton}
          onPress={() => navigation.navigate("Player", {
            contentId: content.id,
            title: content.titulo,
            subtitle: "Filme",
          })}
          accessibilityRole="button"
        >
          <Text style={detailsStyles.playIcon}>▶</Text>
          <Text style={detailsStyles.watchButtonText}>Assistir agora</Text>
        </Pressable>
      ) : (
        <View style={detailsStyles.section}>
          <Text style={detailsStyles.sectionTitle}>Episódios</Text>
          {seasons.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={detailsStyles.seasonScroll}>
              <View style={detailsStyles.seasonTabs}>
                {seasons.map((season) => (
                  <Pressable
                    key={season}
                    onPress={() => setActiveSeason(season)}
                    style={[detailsStyles.seasonTab, activeSeason === season && detailsStyles.seasonTabActive]}
                  >
                    <Text style={[detailsStyles.seasonText, activeSeason === season && detailsStyles.seasonTextActive]}>
                      Temporada {season}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          ) : null}
          {visibleEpisodes.length ? visibleEpisodes.map((episode) => (
            <Pressable
              key={episode.id}
              style={detailsStyles.episode}
              onPress={() => navigation.navigate("Player", {
                contentId: content.id,
                episodeId: episode.id,
                title: episode.titulo,
                subtitle: `${content.titulo} · T${episode.temporada} E${episode.numero}`,
              })}
              accessibilityRole="button"
            >
              <View style={detailsStyles.episodeNumber}>
                <Text style={detailsStyles.episodeNumberText}>{episode.numero}</Text>
              </View>
              <View style={detailsStyles.episodeInfo}>
                <Text style={detailsStyles.episodeTitle} numberOfLines={1}>{episode.titulo}</Text>
                {episode.sinopse ? <Text style={detailsStyles.episodeSynopsis} numberOfLines={2}>{episode.sinopse}</Text> : null}
              </View>
              <Text style={detailsStyles.episodePlay}>▶</Text>
            </Pressable>
          )) : (
            <Text style={detailsStyles.muted}>Nenhum episódio cadastrado para esta série.</Text>
          )}
        </View>
      )}
      <View style={detailsStyles.section}>
        <Text style={detailsStyles.sectionTitle}>Elenco e equipe</Text>
        {creditGroups.length ? creditGroups.map(([role, credits]) => (
          <View key={role} style={detailsStyles.creditGroup}>
            <Text style={detailsStyles.creditRole}>{role}</Text>
            {credits.map((credit) => (
              <Pressable
                key={`${role}-${credit.id}`}
                style={detailsStyles.creditRow}
                onPress={() => navigation.navigate("ArtistDetails", { artistId: credit.id })}
              >
                <View style={detailsStyles.creditAvatar}>
                  <Text style={detailsStyles.creditInitial}>{credit.nome.charAt(0).toUpperCase()}</Text>
                </View>
                <Text style={detailsStyles.creditName}>{credit.nome}</Text>
                <Text style={detailsStyles.creditArrow}>›</Text>
              </Pressable>
            ))}
          </View>
        )) : (
          <Text style={detailsStyles.muted}>Nenhum crédito cadastrado.</Text>
        )}
      </View>
    </ScrollView>
  );
}
