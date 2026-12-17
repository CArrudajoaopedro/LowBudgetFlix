import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { apiFetch } from "../services/api";

type FormValue = string | boolean;
type RecordData = Record<string, unknown>;
type Draft = Record<string, FormValue>;
type FieldKind = "text" | "email" | "password" | "date" | "number" | "textarea" | "select" | "checkbox";

interface Field {
  name: string;
  label: string;
  kind?: FieldKind;
  required?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  step?: number;
  disabledOnEdit?: boolean;
  options?: { value: string; label: string }[];
}

interface SimpleEntityConfig {
  title: string;
  description: string;
  endpoint: string;
  responseKey?: string;
  fields: Field[];
  initialDraft: Draft;
  editable: boolean;
  removable?: boolean;
  photoUpload?: boolean;
  createEndpoint?: (draft: Draft) => string;
  toPayload?: (draft: Draft, editing: boolean) => Record<string, unknown>;
  display: (record: RecordData) => string;
}

const simpleEntities: Record<string, SimpleEntityConfig> = {
  conteudos: {
    title: "Conteúdos",
    description: "Cadastre e mantenha os filmes e séries do catálogo.",
    endpoint: "/api/conteudos?skip=0&limit=1000",
    responseKey: "conteudos",
    fields: [
      { name: "titulo", label: "Título", required: true, maxLength: 200 },
      { name: "tipo", label: "Tipo", kind: "select", required: true, disabledOnEdit: true, options: [
        { value: "filme", label: "Filme" },
        { value: "serie", label: "Série" },
      ] },
      { name: "sinopse", label: "Sinopse", kind: "textarea", required: true, maxLength: 1000 },
      { name: "lancamento", label: "Data de lançamento", kind: "date", required: true },
      { name: "duracao", label: "Duração em segundos (opcional)", kind: "number", min: 1 },
    ],
    initialDraft: { titulo: "", tipo: "filme", sinopse: "", lancamento: "", duracao: "" },
    editable: true,
    display: (record) => `${String(record.titulo)} · ${record.tipo === "serie" ? "Série" : "Filme"}`,
    toPayload: (draft, editing) => ({
      titulo: draft.titulo,
      ...(!editing ? { tipo: draft.tipo } : {}),
      sinopse: draft.sinopse,
      lancamento: draft.lancamento,
      duracao: draft.duracao === "" ? null : Number(draft.duracao),
    }),
  },
  artistas: {
    title: "Artistas",
    description: "Cadastre pessoas e mantenha seus dados atualizados.",
    endpoint: "/api/artistas?skip=0&limit=1000",
    responseKey: "artistas",
    fields: [
      { name: "nome", label: "Nome", required: true, maxLength: 100 },
      { name: "nascimento", label: "Data de nascimento", kind: "date", required: true },
      { name: "nacionalidade", label: "Nacionalidade (código de 3 letras)", required: true, min: 3, max: 3 },
    ],
    initialDraft: { nome: "", nascimento: "", nacionalidade: "" },
    editable: true,
    photoUpload: true,
    display: (record) => String(record.nome),
    toPayload: (draft) => ({
      nome: draft.nome,
      nascimento: draft.nascimento,
      nacionalidade: draft.nacionalidade,
    }),
  },
  categorias: {
    title: "Categorias",
    description: "Cadastre e mantenha as categorias do catálogo.",
    endpoint: "/api/categorias?skip=0&limit=1000",
    responseKey: "categorias",
    fields: [{ name: "nome", label: "Nome da categoria", required: true, maxLength: 100 }],
    initialDraft: { nome: "" },
    editable: true,
    display: (record) => String(record.nome),
  },
  usuarios: {
    title: "Usuários",
    description: "Crie contas comuns ou administrativas e remova usuários.",
    endpoint: "/api/usuarios",
    fields: [
      { name: "nome", label: "Nome", required: true, maxLength: 150 },
      { name: "email", label: "E-mail", kind: "email", required: true, maxLength: 350 },
      { name: "senha", label: "Senha (mínimo 8 caracteres)", kind: "password", required: true, min: 8 },
      { name: "administrador", label: "Criar como administrador", kind: "checkbox" },
    ],
    initialDraft: { nome: "", email: "", senha: "", administrador: false },
    editable: false,
    removable: true,
    responseKey: undefined,
    display: (record) => `${String(record.nome)} · ${String(record.email)}${record.flag_administrador ? " · Admin" : ""}`,
    createEndpoint: (draft) => `/api/usuarios/${draft.administrador ? "admin" : "comum"}`,
    toPayload: (draft) => ({ nome: draft.nome, email: draft.email, senha: draft.senha }),
  },
};

function errorMessage(data: unknown, fallback: string) {
  if (data && typeof data === "object") {
    const body = data as { message?: unknown; error?: { message?: unknown } };
    if (typeof body.error?.message === "string") return body.error.message;
    if (typeof body.message === "string") return body.message;
  }
  return fallback;
}

async function request(endpoint: string, options: RequestInit = {}) {
  const response = await apiFetch(endpoint, options);
  if (!response.ok) {
    let data: unknown;
    try {
      data = await response.json();
    } catch {
      data = undefined;
    }
    throw new Error(errorMessage(data, `A solicitação falhou (HTTP ${response.status}).`));
  }
  if (response.status === 204) return null;
  return response.json();
}

function asList(data: unknown, key?: string): RecordData[] {
  if (Array.isArray(data)) return data as RecordData[];
  if (data && typeof data === "object") {
    const body = data as Record<string, unknown>;
    const items = key ? body[key] : body.data;
    if (Array.isArray(items)) return items as RecordData[];
  }
  return [];
}

function draftFromRecord(record: RecordData, fields: Field[]): Draft {
  return Object.fromEntries(fields.map(({ name, kind }) => {
    const value = record[name];
    if (kind === "checkbox") return [name, Boolean(value)];
    if (value == null) return [name, ""];
    if (kind === "date") return [name, String(value).slice(0, 10)];
    return [name, String(value)];
  }));
}

function EntityField({
  field,
  value,
  onChange,
  disabled,
}: {
  field: Field;
  value: FormValue;
  onChange: (value: FormValue) => void;
  disabled?: boolean;
}) {
  if (field.kind === "checkbox") {
    return (
      <label className="admin-checkbox">
        <input type="checkbox" checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} />
        <span>{field.label}</span>
      </label>
    );
  }

  const commonProps = {
    className: "input",
    required: field.required,
    minLength: field.minLength,
    maxLength: field.maxLength,
    disabled,
  };

  return (
    <label className={`form-group${field.kind === "textarea" ? " admin-field-wide" : ""}`}>
      <span className="form-label">{field.label}</span>
      {field.kind === "textarea" ? (
        <textarea {...commonProps} rows={4} value={String(value)} onChange={(event) => onChange(event.target.value)} />
      ) : field.kind === "select" ? (
        <select {...commonProps} value={String(value)} onChange={(event) => onChange(event.target.value)}>
          {field.options?.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
        </select>
      ) : (
        <input
          {...commonProps}
          type={field.kind ?? "text"}
          min={field.min}
          max={field.max}
          step={field.step}
          value={String(value)}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </label>
  );
}

function SimpleCrudPage({ config }: { config: SimpleEntityConfig }) {
  const [records, setRecords] = useState<RecordData[]>([]);
  const [draft, setDraft] = useState<Draft>(config.initialDraft);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [editing, setEditing] = useState<RecordData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const carregar = useCallback(async () => {
    setLoading(true);
    setErro("");
    try {
      setRecords(asList(await request(config.endpoint), config.responseKey));
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível carregar os registros.");
    } finally {
      setLoading(false);
    }
  }, [config]);

  useEffect(() => {
    let ativo = true;
    request(config.endpoint)
      .then((data) => {
        if (ativo) setRecords(asList(data, config.responseKey));
      })
      .catch((error: unknown) => {
        if (ativo) setErro(error instanceof Error ? error.message : "Não foi possível carregar os registros.");
      })
      .finally(() => {
        if (ativo) setLoading(false);
      });
    return () => { ativo = false; };
  }, [config]);

  function iniciarEdicao(record: RecordData) {
    setEditing(record);
    setDraft(draftFromRecord(record, config.fields));
    setPhotoFile(null);
    setErro("");
    setSucesso("");
  }

  function limparFormulario() {
    setEditing(null);
    setDraft(config.initialDraft);
    setPhotoFile(null);
  }

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setErro("");
    setSucesso("");
    try {
      const endpoint = editing
        ? `${config.endpoint.split("?")[0]}/${editing.id}`
        : config.createEndpoint?.(draft) ?? config.endpoint.split("?")[0];
      const payload = config.toPayload?.(draft, Boolean(editing)) ?? draft;
      let body: BodyInit = JSON.stringify(payload);
      if (config.photoUpload) {
        const formData = new FormData();
        Object.entries(payload).forEach(([key, value]) => {
          if (value !== null && value !== undefined) formData.append(key, String(value));
        });
        if (photoFile) formData.append("foto", photoFile);
        body = formData;
      }
      const saved = await request(endpoint, {
        method: editing ? "PATCH" : "POST",
        body,
      });
      const savedId = saved && typeof saved === "object" ? (saved as RecordData).id : undefined;
      setSucesso(editing ? "Registro atualizado." : savedId != null ? `Registro criado com ID ${String(savedId)}.` : "Registro criado.");
      limparFormulario();
      await carregar();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível salvar o registro.");
    } finally {
      setSaving(false);
    }
  }

  async function remover(record: RecordData) {
    if (!window.confirm(`Remover "${config.display(record)}"?`)) return;
    setErro("");
    setSucesso("");
    try {
      await request(`${config.endpoint.split("?")[0]}/${record.id}`, { method: "DELETE" });
      setSucesso("Registro removido.");
      if (editing?.id === record.id) limparFormulario();
      await carregar();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível remover o registro.");
    }
  }

  return (
    <AdminLayout title={config.title} description={config.description}>
      <section className="card admin-form-card">
        <h2>{editing ? "Editar registro" : "Novo registro"}</h2>
        <form className="admin-form-grid" onSubmit={salvar}>
          {config.fields.map((field) => (
            <EntityField
              field={field}
              key={field.name}
              value={draft[field.name] ?? ""}
              disabled={Boolean(editing && field.disabledOnEdit)}
              onChange={(value) => setDraft((current) => ({ ...current, [field.name]: value }))}
            />
          ))}
          {config.photoUpload && (
            <label className="form-group">
              <span className="form-label">Foto do artista (JPG, PNG ou WebP, até 5 MB)</span>
              <input
                className="input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setPhotoFile(event.target.files?.[0] ?? null)}
              />
              {photoFile ? (
                <span className="admin-muted">Arquivo selecionado: {photoFile.name}</span>
              ) : editing?.url_foto ? (
                <span className="admin-muted">A foto atual será mantida se nenhum arquivo for selecionado.</span>
              ) : null}
            </label>
          )}
          <div className="admin-form-actions admin-field-wide">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Salvando..." : editing ? "Salvar alterações" : "Criar registro"}
            </button>
            {editing && <button type="button" className="btn btn-secondary" onClick={limparFormulario}>Cancelar</button>}
          </div>
        </form>
        {erro && <p className="error-msg" role="alert">{erro}</p>}
        {sucesso && <p className="admin-success" role="status">{sucesso}</p>}
      </section>

      <section className="admin-records-section">
        <div className="admin-records-heading">
          <h2>Registros</h2>
          <button type="button" className="btn btn-secondary" onClick={() => void carregar()} disabled={loading}>
            Atualizar lista
          </button>
        </div>
        {loading ? <p className="admin-muted">Carregando registros...</p> : records.length === 0 ? (
          <p className="admin-muted">Nenhum registro cadastrado.</p>
        ) : (
          <div className="admin-record-list">
            {records.map((record) => (
              <article className="card admin-record-row" key={String(record.id)}>
                <div>
                  <strong>{config.display(record)}</strong>
                  <span className="admin-record-id">ID {String(record.id)}</span>
                </div>
                <div className="admin-record-actions">
                  {config.editable && <button className="btn btn-secondary" type="button" onClick={() => iniciarEdicao(record)}>Editar</button>}
                  {config.removable !== false && (
                    <button className="btn btn-danger" type="button" onClick={() => void remover(record)}>Excluir</button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </AdminLayout>
  );
}

function AdminLayout({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="container">
      <Navbar />
      <header className="admin-page-heading admin-entity-heading">
        <Link to="/admin" className="admin-back-link">← Painel administrativo</Link>
        <span className="admin-eyebrow">Gerenciamento</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </header>
      {children}
    </div>
  );
}

interface SelectOption {
  id: number;
  label: string;
}

function useOptions(endpoint: string, responseKey: string, labelKey: string) {
  const [options, setOptions] = useState<SelectOption[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let ativo = true;
    request(endpoint).then((data) => {
      if (ativo) {
        setOptions(asList(data, responseKey).map((item) => ({
          id: Number(item.id),
          label: String(item[labelKey]),
        })));
      }
    }).catch((err: unknown) => {
      if (ativo) setError(err instanceof Error ? err.message : "Não foi possível carregar as opções.");
    });
    return () => { ativo = false; };
  }, [endpoint, responseKey, labelKey]);
  return { options, error };
}

function EpisodeAdminPage() {
  const { options: series, error: seriesError } = useOptions("/api/conteudos?tipo=serie&skip=0&limit=1000", "conteudos", "titulo");
  const [serieId, setSerieId] = useState("");
  const [records, setRecords] = useState<RecordData[]>([]);
  const [draft, setDraft] = useState<Draft>({ titulo: "", sinopse: "", lancamento: "", duracao: "", temporada: "1", numero: "1" });
  const [editing, setEditing] = useState<RecordData | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const carregar = useCallback(async () => {
    if (!serieId) { setRecords([]); return; }
    setLoading(true);
    setErro("");
    try {
      setRecords(asList(await request(`/api/episodios/serie/${serieId}`)));
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível carregar os episódios.");
    } finally {
      setLoading(false);
    }
  }, [serieId]);
  useEffect(() => {
    let ativo = true;
    if (serieId) {
      request(`/api/episodios/serie/${serieId}`)
        .then((data) => { if (ativo) setRecords(asList(data)); })
        .catch((error: unknown) => {
          if (ativo) setErro(error instanceof Error ? error.message : "Não foi possível carregar os episódios.");
        })
        .finally(() => { if (ativo) setLoading(false); });
    }
    return () => { ativo = false; };
  }, [serieId]);

  function resetar() {
    setEditing(null);
    setDraft({ titulo: "", sinopse: "", lancamento: "", duracao: "", temporada: "1", numero: "1" });
  }

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!serieId) { setErro("Selecione uma série."); return; }
    setSaving(true);
    setErro("");
    setSucesso("");
    const payload = {
      id_conteudo: Number(serieId),
      titulo: draft.titulo,
      sinopse: draft.sinopse,
      lancamento: draft.lancamento,
      duracao: Number(draft.duracao),
      temporada: Number(draft.temporada),
      numero: Number(draft.numero),
    };
    try {
      const saved = await request(editing ? `/api/episodios/${editing.id}` : "/api/episodios", {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      const savedId = saved && typeof saved === "object" ? (saved as RecordData).id : undefined;
      setSucesso(editing ? "Episódio atualizado." : savedId != null ? `Episódio criado com ID ${String(savedId)}.` : "Episódio criado.");
      resetar();
      await carregar();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível salvar o episódio.");
    } finally {
      setSaving(false);
    }
  }

  async function remover(record: RecordData) {
    if (!window.confirm(`Remover o episódio "${String(record.titulo)}"?`)) return;
    try {
      await request(`/api/episodios/${record.id}`, { method: "DELETE" });
      setSucesso("Episódio removido.");
      await carregar();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível remover o episódio.");
    }
  }

  const fields: Field[] = [
    { name: "titulo", label: "Título", required: true, maxLength: 200 },
    { name: "sinopse", label: "Sinopse", kind: "textarea", required: true, maxLength: 360 },
    { name: "lancamento", label: "Data de lançamento", kind: "date", required: true },
    { name: "duracao", label: "Duração em segundos", kind: "number", required: true, min: 1 },
    { name: "temporada", label: "Temporada", kind: "number", required: true, min: 1 },
    { name: "numero", label: "Número do episódio", kind: "number", required: true, min: 1 },
  ];

  return (
    <AdminLayout title="Episódios" description="Cadastre e gerencie episódios dentro de cada série.">
      <section className="card admin-form-card">
        <h2>{editing ? "Editar episódio" : "Novo episódio"}</h2>
        <label className="form-group">
          <span className="form-label">Série</span>
          <select className="input" value={serieId} onChange={(event) => { setSerieId(event.target.value); setRecords([]); setLoading(Boolean(event.target.value)); resetar(); }}>
            <option value="">Selecione uma série</option>
            {series.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <form className="admin-form-grid" onSubmit={salvar}>
          {fields.map((field) => (
            <EntityField field={field} key={field.name} value={draft[field.name] ?? ""} onChange={(value) => setDraft((current) => ({ ...current, [field.name]: value }))} />
          ))}
          <div className="admin-form-actions admin-field-wide">
            <button className="btn btn-primary" type="submit" disabled={saving || !serieId}>{saving ? "Salvando..." : editing ? "Salvar alterações" : "Criar episódio"}</button>
            {editing && <button type="button" className="btn btn-secondary" onClick={resetar}>Cancelar</button>}
          </div>
        </form>
        {seriesError && <p className="error-msg" role="alert">{seriesError}</p>}
        {erro && <p className="error-msg" role="alert">{erro}</p>}
        {sucesso && <p className="admin-success" role="status">{sucesso}</p>}
      </section>
      <section className="admin-records-section">
        <div className="admin-records-heading"><h2>Episódios da série</h2></div>
        {!serieId ? <p className="admin-muted">Selecione uma série para ver seus episódios.</p> : loading ? <p className="admin-muted">Carregando episódios...</p> : records.length === 0 ? (
          <p className="admin-muted">Nenhum episódio cadastrado para esta série.</p>
        ) : (
          <div className="admin-record-list">
            {records.map((record) => (
              <article className="card admin-record-row" key={String(record.id)}>
                <div><strong>T{String(record.temporada)} · E{String(record.numero)} — {String(record.titulo)}</strong><span className="admin-record-id">ID {String(record.id)}</span></div>
                <div className="admin-record-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => { setEditing(record); setDraft(draftFromRecord(record, fields)); }}>Editar</button>
                  <button type="button" className="btn btn-danger" onClick={() => void remover(record)}>Excluir</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </AdminLayout>
  );
}

function CategoryContentAdminPage() {
  const { options: contents, error: contentError } = useOptions("/api/conteudos?skip=0&limit=1000", "conteudos", "titulo");
  const { options: categories, error: categoryError } = useOptions("/api/categorias?skip=0&limit=1000", "categorias", "nome");
  const [contentId, setContentId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [linked, setLinked] = useState<RecordData[]>([]);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [loading, setLoading] = useState(false);

  const carregar = useCallback(async () => {
    if (!contentId) { setLinked([]); return; }
    setLoading(true);
    setErro("");
    try {
      const data = await request(`/api/conteudos/${contentId}/categorias?skip=0&limit=1000`);
      setLinked(asList(data, "categorias"));
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível carregar as categorias do conteúdo.");
    } finally {
      setLoading(false);
    }
  }, [contentId]);
  useEffect(() => {
    let ativo = true;
    if (contentId) {
      request(`/api/conteudos/${contentId}/categorias?skip=0&limit=1000`)
        .then((data) => { if (ativo) setLinked(asList(data, "categorias")); })
        .catch((error: unknown) => {
          if (ativo) setErro(error instanceof Error ? error.message : "Não foi possível carregar as categorias do conteúdo.");
        })
        .finally(() => { if (ativo) setLoading(false); });
    }
    return () => { ativo = false; };
  }, [contentId]);

  async function adicionar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");
    setSucesso("");
    try {
      await request(`/api/conteudos/${contentId}/categorias`, { method: "PUT", body: JSON.stringify({ id_categoria: Number(categoryId) }) });
      setSucesso("Categoria associada ao conteúdo.");
      await carregar();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível associar a categoria.");
    }
  }

  async function remover(category: RecordData) {
    if (!window.confirm(`Remover a categoria "${String(category.nome)}" deste conteúdo?`)) return;
    setErro("");
    setSucesso("");
    try {
      await request(`/api/conteudos/${contentId}/categorias`, { method: "DELETE", body: JSON.stringify({ id_categoria: Number(category.id) }) });
      setSucesso("Associação removida.");
      await carregar();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível remover a associação.");
    }
  }

  const categoriesNotLinked = useMemo(() => categories.filter((category) => !linked.some((item) => Number(item.id) === category.id)), [categories, linked]);

  return (
    <AdminLayout title="Categorias dos conteúdos" description="Gerencie as associações entre conteúdos e categorias.">
      <section className="card admin-form-card">
        <h2>Selecionar conteúdo</h2>
        <label className="form-group">
          <span className="form-label">Conteúdo</span>
          <select className="input" value={contentId} onChange={(event) => { setContentId(event.target.value); setLinked([]); setLoading(Boolean(event.target.value)); }}>
            <option value="">Selecione um conteúdo</option>
            {contents.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}
          </select>
        </label>
        {contentId && <form className="admin-inline-form" onSubmit={adicionar}>
          <label className="form-group">
            <span className="form-label">Categoria a associar</span>
            <select className="input" required value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
              <option value="">Selecione uma categoria</option>
              {categoriesNotLinked.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}
            </select>
          </label>
          <button type="submit" className="btn btn-primary" disabled={!categoryId}>Associar categoria</button>
        </form>}
        {contentError && <p className="error-msg" role="alert">{contentError}</p>}
        {categoryError && <p className="error-msg" role="alert">{categoryError}</p>}
        {erro && <p className="error-msg" role="alert">{erro}</p>}
        {sucesso && <p className="admin-success" role="status">{sucesso}</p>}
      </section>
      <section className="admin-records-section">
        <div className="admin-records-heading"><h2>Categorias associadas</h2></div>
        {!contentId ? <p className="admin-muted">Selecione um conteúdo para gerenciar suas categorias.</p> : loading ? <p className="admin-muted">Carregando categorias...</p> : linked.length === 0 ? (
          <p className="admin-muted">Este conteúdo ainda não possui categorias.</p>
        ) : (
          <div className="admin-record-list">
            {linked.map((category) => (
              <article className="card admin-record-row" key={String(category.id)}>
                <div><strong>{String(category.nome)}</strong><span className="admin-record-id">ID {String(category.id)}</span></div>
                <button type="button" className="btn btn-danger" onClick={() => void remover(category)}>Remover associação</button>
              </article>
            ))}
          </div>
        )}
      </section>
    </AdminLayout>
  );
}

function CreditsAdminPage() {
  const { options: contents, error: contentError } = useOptions("/api/conteudos?skip=0&limit=1000", "conteudos", "titulo");
  const { options: artists, error: artistError } = useOptions("/api/artistas?skip=0&limit=1000", "artistas", "nome");
  const [contentId, setContentId] = useState("");
  const [artistId, setArtistId] = useState("");
  const [papel, setPapel] = useState("ator");
  const [credits, setCredits] = useState<RecordData[]>([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const carregar = useCallback(async () => {
    if (!contentId) { setCredits([]); return; }
    setLoading(true);
    setErro("");
    try {
      const data = await request(`/api/conteudos/${contentId}/creditos`);
      const grouped = data && typeof data === "object" ? (data as { creditos?: Record<string, RecordData[]> }).creditos : undefined;
      setCredits(Object.values(grouped ?? {}).flat());
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível carregar os créditos.");
    } finally {
      setLoading(false);
    }
  }, [contentId]);
  useEffect(() => {
    let ativo = true;
    if (contentId) {
      request(`/api/conteudos/${contentId}/creditos`)
        .then((data) => {
          if (!ativo) return;
          const grouped = data && typeof data === "object" ? (data as { creditos?: Record<string, RecordData[]> }).creditos : undefined;
          setCredits(Object.values(grouped ?? {}).flat());
        })
        .catch((error: unknown) => {
          if (ativo) setErro(error instanceof Error ? error.message : "Não foi possível carregar os créditos.");
        })
        .finally(() => { if (ativo) setLoading(false); });
    }
    return () => { ativo = false; };
  }, [contentId]);

  async function adicionar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");
    setSucesso("");
    try {
      const saved = await request(`/api/conteudos/${contentId}/creditos`, { method: "PUT", body: JSON.stringify({ id_artista: Number(artistId), papel }) });
      const savedId = saved && typeof saved === "object" ? (saved as RecordData).id : undefined;
      setSucesso(savedId != null ? `Crédito cadastrado com ID ${String(savedId)}.` : "Crédito cadastrado.");
      await carregar();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível cadastrar o crédito.");
    }
  }

  async function remover(credit: RecordData) {
    if (!window.confirm(`Remover o crédito de "${String(credit.nome)}"?`)) return;
    setErro("");
    setSucesso("");
    try {
      await request(`/api/creditos/${credit.id_credito}`, { method: "DELETE" });
      setSucesso("Crédito removido.");
      await carregar();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível remover o crédito.");
    }
  }

  return (
    <AdminLayout title="Créditos" description="Associe artistas e papéis aos conteúdos.">
      <section className="card admin-form-card">
        <h2>Adicionar crédito</h2>
        <label className="form-group">
          <span className="form-label">Conteúdo</span>
          <select className="input" value={contentId} onChange={(event) => { setContentId(event.target.value); setCredits([]); setLoading(Boolean(event.target.value)); }}>
            <option value="">Selecione um conteúdo</option>
            {contents.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <form className="admin-inline-form" onSubmit={adicionar}>
          <label className="form-group">
            <span className="form-label">Artista</span>
            <select className="input" required value={artistId} onChange={(event) => setArtistId(event.target.value)}>
              <option value="">Selecione um artista</option>
              {artists.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          <label className="form-group">
            <span className="form-label">Papel</span>
            <select className="input" value={papel} onChange={(event) => setPapel(event.target.value)}>
              <option value="ator">Ator</option>
              <option value="diretor">Diretor</option>
              <option value="roteirista">Roteirista</option>
            </select>
          </label>
          <button type="submit" className="btn btn-primary" disabled={!contentId || !artistId}>Adicionar crédito</button>
        </form>
        {contentError && <p className="error-msg" role="alert">{contentError}</p>}
        {artistError && <p className="error-msg" role="alert">{artistError}</p>}
        {erro && <p className="error-msg" role="alert">{erro}</p>}
        {sucesso && <p className="admin-success" role="status">{sucesso}</p>}
      </section>
      <section className="admin-records-section">
        <div className="admin-records-heading"><h2>Créditos do conteúdo</h2></div>
        {!contentId ? <p className="admin-muted">Selecione um conteúdo para visualizar os créditos.</p> : loading ? <p className="admin-muted">Carregando créditos...</p> : credits.length === 0 ? (
          <p className="admin-muted">Nenhum crédito cadastrado.</p>
        ) : (
          <div className="admin-record-list">
            {credits.map((credit) => (
              <article className="card admin-record-row" key={String(credit.id_credito)}>
                <div><strong>{String(credit.nome)} · {String(credit.papel)}</strong><span className="admin-record-id">ID {String(credit.id_credito)}</span></div>
                <button type="button" className="btn btn-danger" onClick={() => void remover(credit)}>Excluir</button>
              </article>
            ))}
          </div>
        )}
      </section>
    </AdminLayout>
  );
}

function MediaAdminPage() {
  const [targetType, setTargetType] = useState<"conteudos" | "episodios">("conteudos");
  const [targetId, setTargetId] = useState("");
  const [contents, setContents] = useState<RecordData[]>([]);
  const [contentSearch, setContentSearch] = useState("");
  const [seriesId, setSeriesId] = useState("");
  const [episodes, setEpisodes] = useState<RecordData[]>([]);
  const [episodeSearch, setEpisodeSearch] = useState("");
  const [optionsError, setOptionsError] = useState("");
  const [loadingContents, setLoadingContents] = useState(true);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [records, setRecords] = useState<RecordData[]>([]);
  const [type, setType] = useState("video");
  const [draft, setDraft] = useState<Draft>({ url_faixa: "", linguagem: "pt-BR", flag_original: false, resolucao: "1080p" });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const endpoint = targetId ? `/api/${targetType}/${targetId}/faixas` : "";
  const normalizedContentSearch = contentSearch.trim().toLocaleLowerCase();
  const filteredContents = contents.filter((content) =>
    String(content.titulo ?? "").toLocaleLowerCase().includes(normalizedContentSearch)
  );
  const series = contents.filter((content) => content.tipo === "serie");
  const filteredSeries = series.filter((serie) =>
    String(serie.titulo ?? "").toLocaleLowerCase().includes(normalizedContentSearch)
  );
  const normalizedEpisodeSearch = episodeSearch.trim().toLocaleLowerCase();
  const filteredEpisodes = episodes.filter((episode) =>
    String(episode.titulo ?? "").toLocaleLowerCase().includes(normalizedEpisodeSearch)
  );

  useEffect(() => {
    let ativo = true;
    request("/api/conteudos?skip=0&limit=1000")
      .then((data) => {
        if (ativo) setContents(asList(data, "conteudos"));
      })
      .catch((error: unknown) => {
        if (ativo) setOptionsError(error instanceof Error ? error.message : "Não foi possível carregar os conteúdos.");
      })
      .finally(() => { if (ativo) setLoadingContents(false); });
    return () => { ativo = false; };
  }, []);

  useEffect(() => {
    let ativo = true;
    if (targetType !== "episodios" || !seriesId) return () => { ativo = false; };
    request(`/api/episodios/serie/${seriesId}`)
      .then((data) => {
        if (ativo) setEpisodes(asList(data));
      })
      .catch((error: unknown) => {
        if (ativo) setOptionsError(error instanceof Error ? error.message : "Não foi possível carregar os episódios.");
      })
      .finally(() => { if (ativo) setLoadingEpisodes(false); });
    return () => { ativo = false; };
  }, [seriesId, targetType]);

  const carregar = useCallback(async () => {
    if (!endpoint) { setRecords([]); return; }
    setLoading(true);
    setErro("");
    try {
      setRecords(asList(await request(endpoint)));
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível carregar as faixas.");
    } finally {
      setLoading(false);
    }
  }, [endpoint]);
  useEffect(() => {
    let ativo = true;
    if (endpoint) {
      request(endpoint)
        .then((data) => { if (ativo) setRecords(asList(data)); })
        .catch((error: unknown) => {
          if (ativo) setErro(error instanceof Error ? error.message : "Não foi possível carregar as faixas.");
        })
        .finally(() => { if (ativo) setLoading(false); });
    }
    return () => { ativo = false; };
  }, [endpoint]);

  function selectType(value: string) {
    setType(value);
    setEditingId(null);
    setDraft({ url_faixa: "", linguagem: "pt-BR", flag_original: false, resolucao: "1080p" });
  }

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!targetId) { setErro("Informe o ID do conteúdo ou episódio."); return; }
    const payload: Record<string, unknown> = { url_faixa: draft.url_faixa };
    if (type === "video" || type === "legenda") payload.linguagem = draft.linguagem;
    if (type === "video") {
      payload.resolucao = draft.resolucao;
      payload.flag_original = draft.flag_original;
    }
    setSaving(true);
    setErro("");
    setSucesso("");
    try {
      const url = editingId ? `/api/faixas/${editingId}` : `${endpoint}/${type}`;
      const saved = await request(url, { method: editingId ? "PATCH" : "POST", body: JSON.stringify(payload) });
      const savedId = saved && typeof saved === "object" ? (saved as RecordData).id : undefined;
      setSucesso(editingId ? "Faixa atualizada." : savedId != null ? `Faixa cadastrada com ID ${String(savedId)}.` : "Faixa cadastrada.");
      setEditingId(null);
      setDraft({ url_faixa: "", linguagem: "pt-BR", flag_original: false, resolucao: "1080p" });
      await carregar();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível salvar a faixa.");
    } finally {
      setSaving(false);
    }
  }

  async function editar(record: RecordData) {
    setErro("");
    try {
      const full = await request(`/api/faixas/${record.id}`) as RecordData;
      setEditingId(Number(record.id));
      setType(String(full.tipo));
      setDraft({
        url_faixa: String(full.url_faixa ?? ""),
        linguagem: String(full.linguagem ?? ""),
        flag_original: Boolean(full.flag_original),
        resolucao: String(full.resolucao ?? "1080p"),
      });
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível abrir a faixa.");
    }
  }

  async function remover(record: RecordData) {
    if (!window.confirm(`Remover a faixa #${String(record.id)}?`)) return;
    try {
      await request(`/api/faixas/${record.id}`, { method: "DELETE" });
      setSucesso("Faixa removida.");
      if (editingId === Number(record.id)) setEditingId(null);
      await carregar();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível remover a faixa.");
    }
  }

  return (
    <AdminLayout title="Faixas e mídias" description="Gerencie URLs e metadados das faixas associadas a conteúdos ou episódios.">
      <section className="card admin-form-card">
        <h2>{editingId ? `Editar faixa #${editingId}` : "Nova faixa"}</h2>
        <div className="admin-inline-form">
          <label className="form-group">
            <span className="form-label">Tipo de destino</span>
            <select className="input" value={targetType} onChange={(event) => {
              setTargetType(event.target.value as "conteudos" | "episodios");
              setTargetId("");
              setSeriesId("");
              setContentSearch("");
              setEpisodeSearch("");
              setEpisodes([]);
              setLoadingEpisodes(false);
              setOptionsError("");
            }}>
              <option value="conteudos">Conteúdo</option>
              <option value="episodios">Episódio</option>
            </select>
          </label>
          {targetType === "conteudos" ? (
            <>
              <label className="form-group">
                <span className="form-label">Buscar conteúdo pelo nome</span>
                <input className="input" type="search" value={contentSearch} onChange={(event) => {
                  setContentSearch(event.target.value);
                  setTargetId("");
                }} placeholder="Digite o título" />
              </label>
              <label className="form-group">
                <span className="form-label">Conteúdo</span>
                <select className="input" required value={targetId} onChange={(event) => setTargetId(event.target.value)} disabled={loadingContents}>
                  <option value="">{loadingContents ? "Carregando conteúdos..." : "Selecione um conteúdo"}</option>
                  {filteredContents.map((content) => <option key={String(content.id)} value={String(content.id)}>{String(content.titulo)}</option>)}
                </select>
              </label>
            </>
          ) : (
            <>
              <label className="form-group">
                <span className="form-label">Buscar série pelo nome</span>
                <input className="input" type="search" value={contentSearch} onChange={(event) => {
                  setContentSearch(event.target.value);
                  setSeriesId("");
                  setTargetId("");
                  setEpisodes([]);
                  setLoadingEpisodes(false);
                }} placeholder="Digite o título da série" />
              </label>
              <label className="form-group">
                <span className="form-label">Série</span>
                <select className="input" value={seriesId} onChange={(event) => {
                  setSeriesId(event.target.value);
                  setTargetId("");
                  setEpisodeSearch("");
                  setEpisodes([]);
                  setLoadingEpisodes(Boolean(event.target.value));
                  setOptionsError("");
                }} disabled={loadingContents} required>
                  <option value="">{loadingContents ? "Carregando séries..." : "Selecione uma série"}</option>
                  {filteredSeries.map((serie) => <option key={String(serie.id)} value={String(serie.id)}>{String(serie.titulo)}</option>)}
                </select>
              </label>
              <label className="form-group">
                <span className="form-label">Buscar episódio pelo nome</span>
                <input className="input" type="search" value={episodeSearch} onChange={(event) => {
                  setEpisodeSearch(event.target.value);
                  setTargetId("");
                }} placeholder="Digite o título do episódio" disabled={!seriesId} />
              </label>
              <label className="form-group">
                <span className="form-label">Episódio</span>
                <select className="input" required value={targetId} onChange={(event) => setTargetId(event.target.value)} disabled={!seriesId || loadingEpisodes}>
                  <option value="">{loadingEpisodes ? "Carregando episódios..." : "Selecione um episódio"}</option>
                  {filteredEpisodes.map((episode) => (
                    <option key={String(episode.id)} value={String(episode.id)}>
                      {String(episode.titulo)} · T{String(episode.temporada)} E{String(episode.numero)}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          <label className="form-group">
            <span className="form-label">Tipo de faixa</span>
            <select className="input" value={type} onChange={(event) => selectType(event.target.value)} disabled={editingId !== null}>
              <option value="legenda">Legenda</option>
              <option value="video">Vídeo</option>
              <option value="thumbnail">Thumbnail</option>
            </select>
          </label>
        </div>
        <form className="admin-form-grid" onSubmit={salvar}>
          <EntityField field={{ name: "url_faixa", label: "URL da faixa", required: true, maxLength: 2048 }} value={draft.url_faixa ?? ""} onChange={(value) => setDraft((current) => ({ ...current, url_faixa: value }))} />
          {(type === "video" || type === "legenda") && <EntityField field={{ name: "linguagem", label: "Idioma", required: true, maxLength: 35 }} value={draft.linguagem ?? ""} onChange={(value) => setDraft((current) => ({ ...current, linguagem: value }))} />}
          {type === "video" && <EntityField field={{ name: "resolucao", label: "Resolução", kind: "select", required: true, options: ["240p", "360p", "480p", "720p", "1080p", "1440p", "2160p", "4320p"].map((item) => ({ value: item, label: item })) }} value={draft.resolucao ?? "1080p"} onChange={(value) => setDraft((current) => ({ ...current, resolucao: value }))} />}
          {type === "video" && <EntityField field={{ name: "flag_original", label: "Vídeo original", kind: "checkbox" }} value={draft.flag_original ?? false} onChange={(value) => setDraft((current) => ({ ...current, flag_original: value }))} />}
          <div className="admin-form-actions admin-field-wide">
            <button type="submit" className="btn btn-primary" disabled={saving || !targetId}>{saving ? "Salvando..." : editingId ? "Salvar alterações" : "Cadastrar faixa"}</button>
            {editingId && <button type="button" className="btn btn-secondary" onClick={() => { setEditingId(null); setDraft({ url_faixa: "", linguagem: "pt-BR", flag_original: false, resolucao: "1080p" }); }}>Cancelar</button>}
            {targetId && <Link className="btn btn-secondary" to={`/admin/upload/${targetType}/${targetId}?tipo=${type}`}>Enviar arquivo</Link>}
          </div>
        </form>
        {optionsError && <p className="error-msg" role="alert">{optionsError}</p>}
        {erro && <p className="error-msg" role="alert">{erro}</p>}
        {sucesso && <p className="admin-success" role="status">{sucesso}</p>}
      </section>
      <section className="admin-records-section">
        <div className="admin-records-heading"><h2>Faixas do destino</h2><button className="btn btn-secondary" type="button" onClick={() => void carregar()} disabled={loading || !targetId}>Atualizar lista</button></div>
        {!targetId ? <p className="admin-muted">Selecione um conteúdo ou episódio para visualizar suas faixas.</p> : loading ? <p className="admin-muted">Carregando faixas...</p> : records.length === 0 ? (
          <p className="admin-muted">Nenhuma faixa cadastrada para este destino.</p>
        ) : (
          <div className="admin-record-list">
            {records.map((record) => (
              <article className="card admin-record-row" key={String(record.id)}>
                <div><strong>{String(record.tipo)}{record.linguagem ? ` · ${String(record.linguagem)}` : ""}{record.resolucao ? ` · ${String(record.resolucao)}` : ""}</strong><span className="admin-record-id">ID {String(record.id)} · {String(record.url_faixa)}</span></div>
                <div className="admin-record-actions">
                  <button className="btn btn-secondary" type="button" onClick={() => void editar(record)}>Editar</button>
                  <button className="btn btn-danger" type="button" onClick={() => void remover(record)}>Excluir</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </AdminLayout>
  );
}

export function AdminCrudPage() {
  const { entity = "" } = useParams<{ entity: string }>();
  const config = simpleEntities[entity];

  if (config) return <SimpleCrudPage key={entity} config={config} />;
  if (entity === "episodios") return <EpisodeAdminPage />;
  if (entity === "categorias-conteudos") return <CategoryContentAdminPage />;
  if (entity === "creditos") return <CreditsAdminPage />;
  if (entity === "faixas") return <MediaAdminPage />;

  return (
    <AdminLayout title="Seção não encontrada" description="A entidade solicitada não está disponível.">
      <Link to="/admin" className="btn btn-secondary">Voltar ao painel</Link>
    </AdminLayout>
  );
}
