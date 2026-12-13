import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LoginPage } from "./pages/LoginPage";
import { PrivateRoute } from "./routes/PrivateRoute";
import { HomePage } from "./pages/HomePage";
import { AuthProvider } from "./contexts/AuthContext";
import { CategoriaConteudosPage } from "./pages/CategoriaConteudosPage";
import { ArtistasPage } from "./pages/ArtistasPage";
import { ArtistaPage } from "./pages/ArtistaPage";
import { ConteudoPage } from "./pages/ConteudoPage";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage/>}/>
          <Route path="/" element={<PrivateRoute/>}>
            <Route path="/" element={<HomePage/>}/>
            <Route path="/conteudo/:id" element={<ConteudoPage/>}/>
            <Route path="/categorias/:id/conteudos" element={<CategoriaConteudosPage/>}/>
            <Route path="/artistas" element={<ArtistasPage />} />
            <Route path="/artistas/:id" element={<ArtistaPage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;