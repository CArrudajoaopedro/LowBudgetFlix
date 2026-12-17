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
import { useAuth } from "../contexts/AuthContext";
import type { RootStackParamList } from "../navigation/types";
import type { Category, Content, PaginationResponse } from "../types";
import { apiRequest, getMediaUrl } from "../services/api";
import { components } from "../styles/components";
import { theme } from "../styles/theme";
import { catalogStyles, categoryStyles } from "../styles/screens";

type CategoriesProps = NativeStackScreenProps<RootStackParamList, "Categories">;
type ContentsProps = NativeStackScreenProps<RootStackParamList, "CategoryContents">;

interface CategoryResponse {
  categorias: Category[];
}

function SearchBox({ value, onChangeText, placeholder }: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
}) {
  return (
    <View style={[catalogStyles.searchBox, categoryStyles.search]}>
      <Text style={catalogStyles.searchIcon}>⌕</Text>
      <TextInput
        style={catalogStyles.searchInput}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        returnKeyType="search"
      />
      {value ? (
        <Pressable onPress={() => onChangeText("")} accessibilityRole="button">
          <Text style={catalogStyles.clearSearch}>×</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function CategoriesScreen({ navigation }: CategoriesProps) {
  const { token } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (query !== search.trim()) return;
    const controller = new AbortController();
    async function load() {
      await Promise.resolve();
      if (controller.signal.aborted) return;
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ skip: "0", limit: "100" });
        if (query) params.set("nome", query);
        const result = await apiRequest<CategoryResponse>(`/api/categorias?${params}`, { signal: controller.signal }, token);
        if (!controller.signal.aborted) setCategories(result.categorias ?? []);
      } catch (reason) {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : "Não foi possível carregar as categorias.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [query, search, token]);

  return (
    <FlatList
      style={components.screen}
      contentContainerStyle={categoryStyles.list}
      data={categories}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={
        <View>
          <Text style={categoryStyles.heading}>Explore por gênero</Text>
          <Text style={categoryStyles.description}>Escolha uma categoria e descubra algo novo.</Text>
          <SearchBox value={search} onChangeText={setSearch} placeholder="Buscar categoria" />
          {error ? <Text style={components.errorMsg}>{error}</Text> : null}
        </View>
      }
      renderItem={({ item }) => (
        <Pressable
          style={categoryStyles.categoryCard}
          onPress={() => navigation.navigate("CategoryContents", { categoryId: item.id, categoryName: item.nome })}
        >
          <View style={categoryStyles.categoryIcon}>
            <Text style={categoryStyles.categoryIconText}>{item.nome.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={categoryStyles.categoryName}>{item.nome}</Text>
          <Text style={categoryStyles.arrow}>›</Text>
        </Pressable>
      )}
      ListEmptyComponent={loading ? (
        <ActivityIndicator style={categoryStyles.loader} color={theme.colors.accentPrimary} />
      ) : !error ? (
        <Text style={categoryStyles.empty}>Nenhuma categoria encontrada.</Text>
      ) : undefined}
      showsVerticalScrollIndicator={false}
    />
  );
}

export function CategoryContentsScreen({ route, navigation }: ContentsProps) {
  const { categoryId, categoryName } = route.params;
  const { token } = useAuth();
  const [contents, setContents] = useState<Content[]>([]);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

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
        if (query) params.set("titulo", query);
        const result = await apiRequest<PaginationResponse<Content>>(
          `/api/categorias/${categoryId}/conteudos?${params}`,
          { signal: controller.signal },
          token,
        );
        if (controller.signal.aborted) return;
        const pageContents = result.conteudos ?? [];
        setContents((current) => firstPage ? pageContents : [...current, ...pageContents]);
        setTotalPages(result.totalPaginas ?? 0);
      } catch (reason) {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : "Não foi possível carregar esta categoria.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [categoryId, page, query, reloadKey, search, token]);

  const renderItem: ListRenderItem<Content> = ({ item }) => {
    const imageUri = getMediaUrl(item.url_thumbnail);
    return (
      <Pressable
        style={components.conteudoCard}
        onPress={() => navigation.navigate("Details", { contentId: item.id })}
      >
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={components.conteudoCardImage} />
        ) : (
          <View style={[components.conteudoCardImage, catalogStyles.posterFallback]}>
            <Text style={catalogStyles.fallbackMark}>LB</Text>
          </View>
        )}
        <View style={catalogStyles.cardInfo}>
          <Text style={catalogStyles.cardTitle} numberOfLines={2}>{item.titulo}</Text>
          <Text style={catalogStyles.cardMeta}>{item.tipo === "serie" ? "Série" : "Filme"}</Text>
        </View>
      </Pressable>
    );
  };

  return (
    <FlatList
      style={components.screen}
      contentContainerStyle={categoryStyles.list}
      data={contents}
      renderItem={renderItem}
      keyExtractor={(item) => String(item.id)}
      numColumns={2}
      columnWrapperStyle={catalogStyles.gridRow}
      ListHeaderComponent={
        <View>
          <Text style={categoryStyles.heading}>{categoryName}</Text>
          <Text style={categoryStyles.description}>Títulos selecionados para você.</Text>
          <SearchBox
            value={search}
            onChangeText={(value) => {
              setSearch(value);
              setPage(0);
            }}
            placeholder={`Buscar em ${categoryName}`}
          />
          {error ? (
            <View style={categoryStyles.errorCard}>
              <Text style={components.errorMsg}>{error}</Text>
              <Pressable onPress={() => setReloadKey((current) => current + 1)}>
                <Text style={catalogStyles.retryText}>Tentar novamente</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      }
      ListEmptyComponent={loading ? (
        <ActivityIndicator style={categoryStyles.loader} color={theme.colors.accentPrimary} />
      ) : !error ? (
        <Text style={categoryStyles.empty}>Nenhum título encontrado nesta categoria.</Text>
      ) : undefined}
      ListFooterComponent={contents.length > 0 && loading ? (
        <ActivityIndicator style={categoryStyles.loader} color={theme.colors.accentPrimary} />
      ) : contents.length > 0 && page + 1 < totalPages ? (
        <Pressable style={categoryStyles.loadMore} onPress={() => setPage((current) => current + 1)}>
          <Text style={categoryStyles.loadMoreText}>Carregar mais</Text>
        </Pressable>
      ) : undefined}
      onEndReached={() => {
        if (!loading && page + 1 < totalPages) setPage((current) => current + 1);
      }}
      onEndReachedThreshold={0.45}
      showsVerticalScrollIndicator={false}
    />
  );
}
