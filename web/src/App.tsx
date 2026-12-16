import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { PrivateRoute } from "./routes/PrivateRoute";
import { HomePage } from "./pages/HomePage";
import { AuthProvider } from "./contexts/AuthContext";
import { CategoriaConteudosPage } from "./pages/CategoriaConteudosPage";
import { ArtistasPage } from "./pages/ArtistasPage";
import { ArtistaPage } from "./pages/ArtistaPage";
import { ConteudoPage } from "./pages/ConteudoPage";
import { AdminRoute } from "./routes/AdminRoute";
import { UploadFaixaPage } from "./pages/UploadFaixaPage";
import { AdminPage } from "./pages/AdminPage";
import { AdminCrudPage } from "./pages/AdminCrudPage";

const FilmePlayerPage = lazy(() =>
  import("./pages/VideoPlayerPage").then((module) => ({
    default: module.FilmePlayerPage,
  })),
);
const EpisodioPlayerPage = lazy(() =>
  import("./pages/VideoPlayerPage").then((module) => ({
    default: module.EpisodioPlayerPage,
  })),
);

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage/>}/>
          <Route path="/cadastro" element={<RegisterPage/>}/>
          <Route path="/" element={<PrivateRoute/>}>
            <Route path="/admin" element={<AdminRoute/>}>
              <Route index element={<AdminPage/>} />
              <Route path=":entity" element={<AdminCrudPage/>} />
              <Route path="/admin/upload" element={<UploadFaixaPage/>} />
              <Route path="/admin/upload/:alvo/:id" element={<UploadFaixaPage/>} />
            </Route>
            <Route path="/" element={<HomePage/>}/>
            <Route path="/conteudo/:id" element={<ConteudoPage/>}/>
            <Route
              path="/assistir/:id"
              element={
                <Suspense fallback={<p className="container playback-status">Carregando player...</p>}>
                  <FilmePlayerPage />
                </Suspense>
              }
            />
            <Route
              path="/episodios/:id"
              element={
                <Suspense fallback={<p className="container playback-status">Carregando player...</p>}>
                  <EpisodioPlayerPage />
                </Suspense>
              }
            />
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