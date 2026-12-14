import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LoginPage } from "./pages/LoginPage";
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

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage/>}/>
          <Route path="/" element={<PrivateRoute/>}>
            <Route path="/admin" element={<AdminRoute/>}>
              <Route index element={<AdminPage/>} />
              <Route path=":entity" element={<AdminCrudPage/>} />
              <Route path="/admin/upload" element={<UploadFaixaPage/>} />
              <Route path="/admin/upload/:alvo/:id" element={<UploadFaixaPage/>} />
            </Route>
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