import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type ListRenderItem,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAuth } from "../contexts/AuthContext";
import type { RootStackParamList } from "../navigation/types";
import type { Artist, Content } from "../types";
import { apiRequest, getMediaUrl } from "../services/api";
import { components } from "../styles/components";
import { theme } from "../styles/theme";
import { artistStyles, catalogStyles } from "../styles/screens";

type ArtistsProps = NativeStackScreenProps<RootStackParamList, "Artists">;
type ArtistDetailsProps = NativeStackScreenProps<RootStackParamList, "ArtistDetails">;

interface ArtistsResponse {
  artistas: Artist[];
  totalPaginas: number;
}

interface ArtistCreditsResponse {
  participacoes: Record<string, Content[]>;
}

function ArtistPortrait({ artist, large = false }: { artist: Artist; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  const photo = getMediaUrl(artist.url_foto);
  if (!photo || failed) {
    return (
      <View style={[artistStyles.portraitFallback, large ? artistStyles.portraitLarge : null]}>
        <Text style={[artistStyles.initial, large ? artistStyles.initialLarge : null]}>
          {artist.nome.charAt(0).toUpperCase()}
        </Text>
      </View>
    );
  }
  return (
    <Image
      source={{ uri: photo }}
      style={[artistStyles.portrait, large ? artistStyles.portraitLarge : null]}
      onError={() => setFailed(true)}
    />
  );
}

export function ArtistsScreen({ navigation }: ArtistsProps) {
  const { token } = useAuth();
  const [artists, setArtists] = useState<Artist[]>([]);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (query !== search.trim()) return;
    const controller = new AbortController();
    const firstPage = page === 0;
    async function load() {
      await Promise.resolve();
      if (controller.signal.aborted) return;
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ skip: String(page), limit: "20" });
        if (query) params.set("nome", query);
        const result = await apiRequest<ArtistsResponse>(`/api/artistas?${params}`, { signal: controller.signal }, token);
        if (controller.signal.aborted) return;
        setArtists((current) => firstPage ? result.artistas ?? [] : [...current, ...(result.artistas ?? [])]);
        setTotalPages(result.totalPaginas ?? 0);
      } catch (reason) {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : "Não foi possível carregar os artistas.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [page, query, search, token]);

  const renderItem: ListRenderItem<Artist> = ({ item }) => (
    <Pressable
      style={artistStyles.card}
      onPress={() => navigation.navigate("ArtistDetails", { artistId: item.id })}
    >
      <ArtistPortrait artist={item} />
      <View style={artistStyles.cardInfo}>
        <Text style={artistStyles.cardName} numberOfLines={1}>{item.nome}</Text>
        <Text style={artistStyles.cardMeta} numberOfLines={1}>{item.nacionalidade || "Artista"}</Text>
      </View>
      <Text style={artistStyles.arrow}>›</Text>
    </Pressable>
  );

  return (
    <FlatList
      style={components.screen}
      contentContainerStyle={artistStyles.list}
      data={artists}
      renderItem={renderItem}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={
        <View>
          <Text style={artistStyles.heading}>Artistas e elenco</Text>
          <Text style={artistStyles.description}>Conheça quem dá vida às histórias do catálogo.</Text>
          <View style={[catalogStyles.searchBox, artistStyles.search]}>
            <Text style={catalogStyles.searchIcon}>⌕</Text>
            <TextInput
              style={catalogStyles.searchInput}
              value={search}
              onChangeText={(value) => {
                setSearch(value);
                setPage(0);
              }}
              placeholder="Buscar artista por nome"
              placeholderTextColor={theme.colors.textMuted}
              returnKeyType="search"
            />
          </View>
          {error ? <Text style={components.errorMsg}>{error}</Text> : null}
        </View>
      }
      ListEmptyComponent={loading ? (
        <ActivityIndicator style={artistStyles.loader} color={theme.colors.accentPrimary} />
      ) : !error ? (
        <Text style={artistStyles.empty}>Nenhum artista encontrado.</Text>
      ) : undefined}
      ListFooterComponent={artists.length > 0 && loading ? (
        <ActivityIndicator style={artistStyles.loader} color={theme.colors.accentPrimary} />
      ) : undefined}
      onEndReached={() => {
        if (!loading && page + 1 < totalPages) setPage((current) => current + 1);
      }}
      onEndReachedThreshold={0.4}
      showsVerticalScrollIndicator={false}
    />
  );
}

export function ArtistDetailsScreen({ route, navigation }: ArtistDetailsProps) {
  const { artistId } = route.params;
  const { token } = useAuth();
  const [artist, setArtist] = useState<Artist | null>(null);
  const [credits, setCredits] = useState<[string, Content[]][]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      await Promise.resolve();
      if (controller.signal.aborted) return;
      try {
        const [artistResult, creditResult] = await Promise.all([
          apiRequest<Artist>(`/api/artistas/${artistId}`, { signal: controller.signal }, token),
          apiRequest<ArtistCreditsResponse>(`/api/artistas/${artistId}/creditos`, { signal: controller.signal }, token),
        ]);
        if (controller.signal.aborted) return;
        setArtist(artistResult);
        const groups = Object.entries(creditResult.participacoes ?? {})
          .filter(([, titles]) => titles.length > 0);
        setCredits(groups);
      } catch (reason) {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : "Não foi possível carregar o perfil.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [artistId, token]);

  if (loading) {
    return (
      <View style={[components.screen, artistStyles.center]}>
        <ActivityIndicator size="large" color={theme.colors.accentPrimary} />
      </View>
    );
  }
  if (!artist) {
    return (
      <View style={[components.screen, artistStyles.center]}>
        <Text style={components.errorMsg}>{error || "Artista não encontrado."}</Text>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={artistStyles.link}>Voltar para artistas</Text>
        </Pressable>
      </View>
    );
  }

  const birthYear = artist.nascimento ? new Date(artist.nascimento).getUTCFullYear() : null;

  return (
    <ScrollView style={components.screen} contentContainerStyle={artistStyles.detail}>
      <View style={artistStyles.profile}>
        <ArtistPortrait artist={artist} large />
        <Text style={artistStyles.profileName}>{artist.nome}</Text>
        <View style={artistStyles.metaRow}>
          {artist.nacionalidade ? <Text style={artistStyles.meta}>{artist.nacionalidade}</Text> : null}
          {birthYear && Number.isFinite(birthYear) ? (
            <Text style={artistStyles.meta}>Nascido(a) em {birthYear}</Text>
          ) : null}
        </View>
      </View>
      <Text style={artistStyles.filmographyHeading}>Filmografia e participações</Text>
      {credits.length ? credits.map(([role, titles]) => (
        <View key={role} style={artistStyles.creditGroup}>
          <Text style={artistStyles.role}>{role}</Text>
          {titles.map((title) => (
            <Pressable
              key={`${role}-${title.id}`}
              style={artistStyles.titleRow}
              onPress={() => navigation.navigate("Details", { contentId: title.id })}
            >
              <View style={artistStyles.titleMark}><Text style={artistStyles.titleMarkText}>▶</Text></View>
              <View style={artistStyles.titleInfo}>
                <Text style={artistStyles.titleName}>{title.titulo}</Text>
                <Text style={artistStyles.titleMeta}>{title.tipo === "serie" ? "Série" : "Filme"}</Text>
              </View>
              <Text style={artistStyles.arrow}>›</Text>
            </Pressable>
          ))}
        </View>
      )) : (
        <Text style={artistStyles.empty}>Nenhuma participação cadastrada.</Text>
      )}
    </ScrollView>
  );
}
