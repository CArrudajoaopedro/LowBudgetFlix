import { useEffect } from "react";
import { ActivityIndicator, Platform, Pressable, Text, View } from "react-native";
import * as ScreenOrientation from "expo-screen-orientation";
import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { AuthProvider, useAuth } from "./src/contexts/AuthContext";
import { CatalogScreen } from "./src/screens/CatalogScreen";
import { DetailsScreen } from "./src/screens/DetailsScreen";
import { LoginScreen, RegisterScreen } from "./src/screens/AuthScreens";
import { PlayerScreen } from "./src/screens/PlayerScreen";
import { ArtistsScreen, ArtistDetailsScreen } from "./src/screens/ArtistsScreens";
import { CategoriesScreen, CategoryContentsScreen } from "./src/screens/CategoryScreens";
import type { RootStackParamList } from "./src/navigation/types";
import { theme } from "./src/styles/theme";
import { mobileStyles } from "./src/styles/mobile";

const Stack = createNativeStackNavigator<RootStackParamList>();

function AppNavigation() {
  const { isLoading, isAuthenticated, initializationError, retryInitialization } = useAuth();

  useEffect(() => {
    if (Platform.OS !== "web") {
      void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch((reason: unknown) => {
        console.error("Não foi possível definir a orientação retrato inicial.", reason);
      });
    }
  }, []);

  if (isLoading) {
    return (
      <View style={mobileStyles.loadingScreen}>
        <ActivityIndicator size="large" color={theme.colors.accentPrimary} />
        <Text style={mobileStyles.loadingText}>Preparando sua sessão...</Text>
      </View>
    );
  }

  if (initializationError) {
    return (
      <View style={mobileStyles.loadingScreen}>
        <Text style={mobileStyles.errorTitle}>Não foi possível conectar</Text>
        <Text style={mobileStyles.loadingText}>{initializationError}</Text>
        <Pressable style={mobileStyles.primaryButton} onPress={retryInitialization}>
          <Text style={mobileStyles.primaryButtonText}>Tentar novamente</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <NavigationContainer
      theme={{
        ...DarkTheme,
        colors: { ...DarkTheme.colors, background: theme.colors.bgPrimary, card: theme.colors.bgSecondary, text: theme.colors.textPrimary, border: theme.colors.border, primary: theme.colors.accentPrimary },
      }}
    >
      <Stack.Navigator
        key={isAuthenticated ? "authenticated" : "guest"}
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.bgSecondary },
          headerTintColor: theme.colors.textPrimary,
          headerTitleStyle: { fontWeight: "700" },
          contentStyle: { backgroundColor: theme.colors.bgPrimary },
          animation: "slide_from_right",
        }}
      >
        {isAuthenticated ? (
          <>
            <Stack.Screen name="Catalog" component={CatalogScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Categories" component={CategoriesScreen} options={{ title: "Categorias" }} />
            <Stack.Screen name="CategoryContents" component={CategoryContentsScreen} options={({ route }) => ({ title: route.params.categoryName })} />
            <Stack.Screen name="Artists" component={ArtistsScreen} options={{ title: "Artistas" }} />
            <Stack.Screen name="ArtistDetails" component={ArtistDetailsScreen} options={{ title: "Artista" }} />
            <Stack.Screen name="Details" component={DetailsScreen} options={{ title: "Detalhes" }} />
            <Stack.Screen name="Player" component={PlayerScreen} options={{ title: "Assistir" }} />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ title: "Criar conta" }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <AppNavigation />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
