export interface User {
  id: number;
  nome: string;
  email: string;
  flag_administrador: boolean;
}

export interface Content {
  id: number;
  titulo: string;
  sinopse: string;
  tipo: "filme" | "serie";
  lancamento: string;
  duracao: number | null;
  url_thumbnail?: string | null;
  classificacao?: string | null;
}

export interface Category {
  id: number;
  nome: string;
}

export interface Artist {
  id: number;
  nome: string;
  nascimento: string;
  nacionalidade: string;
  url_foto: string | null;
}

export interface Credit {
  id: number;
  nome: string;
  url_foto: string | null;
  papel: string;
}

export interface Episode {
  id: number;
  titulo: string;
  sinopse?: string;
  temporada: number;
  numero: number;
  duracao?: number | null;
}

export interface VideoTrack {
  id: number;
  tipo: string;
  resolucao: string | null;
  linguagem: string | null;
  flag_original: boolean | null;
}

export interface SubtitleFileTrack {
  id: number;
  tipo: "legenda";
  linguagem: string | null;
}

export interface PaginationResponse<T> {
  conteudos?: T[];
  totalPaginas: number;
}
