import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  Text,
  TextInput,
  View,
  type ListRenderItem,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../contexts/AuthContext";
import type { RootStackParamList } from "../navigation/types";
import type { Content, PaginationResponse } from "../types";
import { apiRequest, getMediaUrl } from "../services/api";
import { theme } from "../styles/theme";
import { components } from "../styles/components";
import { catalogStyles } from "../styles/screens";

type Props = NativeStackScreenProps<RootStackParamList, "Catalog">;

function ContentCard({ item, onPress }: { item: Content; onPress: () => void }) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUri = getMediaUrl(item.url_thumbnail);
  const year = item.lancamento ? new Date(item.lancamento).getFullYear() : null;

  return (
    <Pressable
      style={components.conteudoCard}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ver detalhes de ${item.titulo}`}
    >
      {imageUri && !imageFailed ? (
        <Image
          source={{ uri: imageUri }}
          style={components.conteudoCardImage}
          onError={() => setImageFailed(true)}
        />
      ) : (
        <View style={[components.conteudoCardImage, catalogStyles.posterFallback]}>
          <Text style={catalogStyles.fallbackMark}>LB</Text>
          <Text style={catalogStyles.fallbackText}>Sem capa</Text>
        </View>
      )}
      <View style={catalogStyles.cardInfo}>
        <Text style={catalogStyles.cardTitle} numberOfLines={2}>{item.titulo}</Text>
        <Text style={catalogStyles.cardMeta} numberOfLines={1}>
          {year && Number.isFinite(year) ? year : "Lançamento"} · {item.tipo === "serie" ? "Série" : "Filme"}
        </Text>
      </View>
    </Pressable>
  );
}

export function CatalogScreen({ navigation }: Props) {
  const { user, token, logout } = useAuth();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [contents, setContents] = useState<Content[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [logoutError, setLogoutError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (debouncedSearch !== search.trim()) return;

    const controller = new AbortController();
    const isFirstPage = page === 0;

    async function loadCatalog() {
      await Promise.resolve();
      if (controller.signal.aborted) return;
      setLoading(true);
      setError("");
      try {
        const query = new URLSearchParams({ skip: String(page), limit: "20" });
        if (debouncedSearch) query.set("titulo", debouncedSearch);
        const result = await apiRequest<PaginationResponse<Content>>(
          `/api/conteudos?${query.toString()}`,
          { signal: controller.signal },
          token,
        );
        if (controller.signal.aborted) return;
        const nextContents = result.conteudos ?? [];
        setContents((current) => isFirstPage ? nextContents : [...current, ...nextContents]);
        setTotalPages(result.totalPaginas ?? 0);
      } catch (reason) {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : "Não foi possível carregar o catálogo.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadCatalog();
    return () => controller.abort();
  }, [debouncedSearch, page, reloadKey, search, token]);

  async function handleLogout() {
    setLogoutError("");
    try {
      await logout();
    } catch (reason) {
      setLogoutError(reason instanceof Error ? reason.message : "Não foi possível encerrar a sessão.");
    }
  }

  const renderItem: ListRenderItem<Content> = ({ item }) => (
    <ContentCard item={item} onPress={() => navigation.navigate("Details", { contentId: item.id })} />
  );

  const header = (
    <View>
      <View style={catalogStyles.topBar}>
        <Text style={components.brand}>LowBudgetFlix</Text>
        <Pressable onPress={() => void handleLogout()} style={catalogStyles.logoutButton} accessibilityRole="button">
          <Text style={catalogStyles.logoutText}>Sair</Text>
        </Pressable>
      </View>
      <Text style={catalogStyles.greeting}>Olá, {user?.nome?.split(" ")[0] ?? "por aí"} 👋</Text>
      <Text style={catalogStyles.pageTitle}>O que vamos assistir?</Text>
      <Text style={catalogStyles.pageSubtitle}>Encontre seu próximo filme ou série favorita.</Text>
      <View style={catalogStyles.searchBox}>
        <Text style={catalogStyles.searchIcon}>⌕</Text>
        <TextInput
          style={catalogStyles.searchInput}
          value={search}
          onChangeText={(value) => {
            setSearch(value);
            setPage(0);
          }}
          placeholder="Buscar filmes e séries"
          placeholderTextColor={theme.colors.textMuted}
          returnKeyType="search"
          accessibilityLabel="Buscar filmes e séries"
        />
        {search ? (
          <Pressable onPress={() => setSearch("")} accessibilityRole="button" accessibilityLabel="Limpar busca">
            <Text style={catalogStyles.clearSearch}>×</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={catalogStyles.quickLinks}>
        <Pressable
          style={catalogStyles.quickLink}
          onPress={() => navigation.navigate("Categories")}
          accessibilityRole="button"
        >
          <Text style={catalogStyles.quickLinkText}>▦  Categorias</Text>
        </Pressable>
        <Pressable
          style={catalogStyles.quickLink}
          onPress={() => navigation.navigate("Artists")}
          accessibilityRole="button"
        >
          <Text style={catalogStyles.quickLinkText}>◉  Artistas</Text>
        </Pressable>
      </View>
      {logoutError ? <Text style={components.errorMsg}>{logoutError}</Text> : null}
      <View style={catalogStyles.sectionHeading}>
        <View>
          <Text style={catalogStyles.sectionTitle}>{debouncedSearch ? "Resultados" : "Catálogo"}</Text>
          <Text style={catalogStyles.sectionCaption}>
            {contents.length > 0 ? `${contents.length} títulos para explorar` : "Escolha algo para sua próxima sessão"}
          </Text>
        </View>
        <View style={catalogStyles.liveBadge}>
          <View style={catalogStyles.liveDot} />
          <Text style={catalogStyles.liveText}>PARA VOCÊ</Text>
        </View>
      </View>
      {error ? (
        <View style={catalogStyles.errorCard}>
          <Text style={catalogStyles.errorText}>{error}</Text>
          <Pressable onPress={() => setReloadKey((current) => current + 1)} accessibilityRole="button">
            <Text style={catalogStyles.retryText}>Tentar novamente</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={components.screen} edges={["top"]}>
      <FlatList
        data={contents}
        renderItem={renderItem}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        columnWrapperStyle={catalogStyles.gridRow}
        contentContainerStyle={catalogStyles.listContent}
        ListHeaderComponent={header}
        ListEmptyComponent={
          loading ? (
            <View style={catalogStyles.status}>
              <ActivityIndicator size="large" color={theme.colors.accentPrimary} />
              <Text style={components.textSecondary}>Buscando títulos...</Text>
            </View>
          ) : !error ? (
            <View style={catalogStyles.empty}>
              <Text style={catalogStyles.emptyIcon}>⌕</Text>
              <Text style={catalogStyles.emptyTitle}>Nada por aqui ainda</Text>
              <Text style={components.textSecondary}>Tente outro título ou volte mais tarde.</Text>
            </View>
          ) : undefined
        }
        ListFooterComponent={
          loading && contents.length > 0 ? (
            <ActivityIndicator style={catalogStyles.footerLoader} color={theme.colors.accentPrimary} />
          ) : undefined
        }
        onEndReached={() => {
          if (!loading && page + 1 < totalPages) setPage((current) => current + 1);
        }}
        onEndReachedThreshold={0.45}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}
