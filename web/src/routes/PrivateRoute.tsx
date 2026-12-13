import { Outlet, Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export function PrivateRoute()
{
    const {isAuthenticated, loading} = useAuth();
    if (loading)
    {
        return <h1>Carregando...</h1>;
    }
    if (isAuthenticated)
    {
        return <Outlet/>;
    }
    else
    {
        return <Navigate to="/login"/>;
    }
}