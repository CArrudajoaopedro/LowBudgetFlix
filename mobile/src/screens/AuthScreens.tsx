import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAuth } from "../contexts/AuthContext";
import type { RootStackParamList } from "../navigation/types";
import { theme } from "../styles/theme";
import { components } from "../styles/components";
import { authStyles } from "../styles/screens";

type LoginProps = NativeStackScreenProps<RootStackParamList, "Login">;
type RegisterProps = NativeStackScreenProps<RootStackParamList, "Register">;

function Brand() {
  return (
    <View style={authStyles.brandBlock}>
      <Text style={authStyles.brand}>LowBudgetFlix</Text>
      <Text style={authStyles.tagline}>Histórias para curtir. Sem complicação.</Text>
    </View>
  );
}

export function LoginScreen({ navigation }: LoginProps) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    setError("");
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível entrar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={components.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={authStyles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Brand />
        <View style={[components.card, components.authCard, authStyles.card]}>
          <View style={components.authHeader}>
            <Text style={components.authTitle}>Boas-vindas de volta</Text>
            <Text style={components.authSubtitle}>Entre para continuar assistindo.</Text>
          </View>

          <View style={components.formGroup}>
            <Text style={components.formLabel}>E-mail</Text>
            <TextInput
              style={components.input}
              value={email}
              onChangeText={setEmail}
              placeholder="seuemail@exemplo.com"
              placeholderTextColor={theme.colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
            />
          </View>

          <View style={components.formGroup}>
            <Text style={components.formLabel}>Senha</Text>
            <TextInput
              style={components.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Sua senha"
              placeholderTextColor={theme.colors.textMuted}
              secureTextEntry
              autoComplete="password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={() => void submit()}
            />
          </View>

          {error ? <Text style={components.errorMsg} accessibilityRole="alert">{error}</Text> : null}
          <Pressable
            style={[components.btn, components.btnPrimary, authStyles.submitButton, loading && components.btnDisabled]}
            onPress={() => void submit()}
            disabled={loading || !email.trim() || !password}
          >
            {loading ? <ActivityIndicator color="#ffffff" /> : <Text style={components.btnPrimaryText}>Entrar</Text>}
          </Pressable>

          <View style={authStyles.footer}>
            <Text style={components.textSecondary}>Ainda não tem uma conta?</Text>
            <Pressable onPress={() => navigation.navigate("Register")} accessibilityRole="button">
              <Text style={authStyles.link}>Criar conta grátis</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function RegisterScreen({ navigation }: RegisterProps) {
  const { register, login } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    setError("");
    if (password.length < 8) {
      setError("A senha deve ter pelo menos 8 caracteres.");
      return;
    }
    if (password !== confirmation) {
      setError("As senhas não coincidem.");
      return;
    }

    setLoading(true);
    try {
      await register(name.trim(), email.trim(), password);
      await login(email.trim(), password);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível criar a conta.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={components.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[authStyles.scrollContent, authStyles.registerContent]}
        keyboardShouldPersistTaps="handled"
      >
        <Brand />
        <View style={[components.card, components.authCard, authStyles.card]}>
          <View style={components.authHeader}>
            <Text style={components.authTitle}>Crie sua conta</Text>
            <Text style={components.authSubtitle}>Seu próximo filme está a poucos passos.</Text>
          </View>

          <View style={components.formGroup}>
            <Text style={components.formLabel}>Nome</Text>
            <TextInput
              style={components.input}
              value={name}
              onChangeText={setName}
              placeholder="Como podemos chamar você?"
              placeholderTextColor={theme.colors.textMuted}
              autoComplete="name"
              textContentType="name"
              maxLength={150}
            />
          </View>
          <View style={components.formGroup}>
            <Text style={components.formLabel}>E-mail</Text>
            <TextInput
              style={components.input}
              value={email}
              onChangeText={setEmail}
              placeholder="seuemail@exemplo.com"
              placeholderTextColor={theme.colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              maxLength={350}
            />
          </View>
          <View style={components.formGroup}>
            <Text style={components.formLabel}>Senha</Text>
            <TextInput
              style={components.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Pelo menos 8 caracteres"
              placeholderTextColor={theme.colors.textMuted}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
            />
          </View>
          <View style={components.formGroup}>
            <Text style={components.formLabel}>Confirmar senha</Text>
            <TextInput
              style={components.input}
              value={confirmation}
              onChangeText={setConfirmation}
              placeholder="Digite a senha novamente"
              placeholderTextColor={theme.colors.textMuted}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              onSubmitEditing={() => void submit()}
            />
          </View>

          {error ? <Text style={components.errorMsg} accessibilityRole="alert">{error}</Text> : null}
          <Pressable
            style={[components.btn, components.btnPrimary, authStyles.submitButton, loading && components.btnDisabled]}
            onPress={() => void submit()}
            disabled={loading || !name.trim() || !email.trim() || !password || !confirmation}
          >
            {loading ? <ActivityIndicator color="#ffffff" /> : <Text style={components.btnPrimaryText}>Criar conta</Text>}
          </Pressable>

          <View style={authStyles.footer}>
            <Text style={components.textSecondary}>Já tem uma conta?</Text>
            <Pressable onPress={() => navigation.navigate("Login")} accessibilityRole="button">
              <Text style={authStyles.link}>Entrar</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
