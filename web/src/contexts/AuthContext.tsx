import { createContext, useState, useEffect, useContext, type ReactNode } from "react";
import { getToken, removeToken, saveToken } from "../services/auth.service";
import { apiFetch } from "../services/api";
import { setOnUnauthorizedCallback } from "../services/api";
import type {UsuarioResponseDTO as Usuario} from "../../../backend/src/usuarios/usuarios.entity";

const AuthContext = createContext<any>({} as any);

export function AuthProvider({children}: {children: ReactNode})
{
    const [usuario, setUsuario] = useState<Usuario | null>(null);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        const loadContext = async () => {
            setOnUnauthorizedCallback(() => {
                setUsuario(null);
            })
            const token = getToken();
            if (!token)
            {
                setLoading(false);
                return;
            }
            try
            {
                const response = await apiFetch("/api/usuarios/me");
                const data = await response.json();
                setUsuario(data);
            }
            catch (err: any)
            {
                removeToken();
                setUsuario(null);
            }
            finally
            {
                setLoading(false);
            }
        }
        loadContext();
    }, []);
    const login = async (email: string, senha: string) => {
        const loginResponse = await apiFetch(
            "/api/auth/login",
            {
                method: "POST",
                body: JSON.stringify({email, senha})
            }
        );
        const loginData = await loginResponse.json();
        if (!loginResponse.ok)
        {
            throw Error(`${JSON.stringify(loginData.error.message)}`);
        }
        saveToken(loginData.token);
        const userResponse = await apiFetch("/api/usuarios/me");
        const userData = await userResponse.json();
        setUsuario(userData);
    }
    const register = async (nome: string, email: string, senha: string) => {
        const response = await apiFetch(
            "/api/usuarios/comum",
            {
                method: "POST",
                body: JSON.stringify({nome, email, senha})
            }
        );
        const data = await response.json();
        if (!response.ok)
        {
            throw Error(data.error?.message || "Não foi possível criar a conta.");
        }
    }
    const logout = async () => {
        removeToken();
        setUsuario(null);
    }
    return <AuthContext.Provider value={
            {
                usuario,
                loading,
                isAuthenticated: !!usuario,
                isAdmin: !!usuario?.flag_administrador,
                login,
                register,
                logout
            }
        }
        >
            {children}
        </AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);