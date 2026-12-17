import { Pool, PoolClient } from "pg";
import { pool } from "../db";
import { Faixa, TipoFaixa, ResolucaoVideo } from "./faixas.entity";

export async function getByFilme(
    id_conteudo: number,
    tipo: TipoFaixa | null | undefined,
    resolucao: ResolucaoVideo | null | undefined,
    linguagem: string | null | undefined,
    flag_original: boolean | null | undefined,
    db: Pool | PoolClient = pool
)
{
    const select_clause = "SELECT * FROM faixas";
    const filter_values: any[] = [id_conteudo];
    const conditionals: string[] = ["id_conteudo = $1"];
    if (tipo)
    {
        filter_values.push(tipo);
        conditionals.push(`tipo = $${filter_values.length}`);
    }
    if (resolucao)
    {
        filter_values.push(resolucao);
        conditionals.push(`resolucao = $${filter_values.length}`);
    }
    if (linguagem)
    {
        filter_values.push(linguagem);
        conditionals.push(`linguagem = $${filter_values.length}`);
    }
    if (flag_original)
    {
        filter_values.push(flag_original);
        conditionals.push(`flag_original = $${filter_values.length}`);
    }
    const where_clause = ` WHERE ${conditionals.join(" AND ")}`;
    const query = select_clause + where_clause + ';';
    const result = await db.query(query, filter_values);
    const faixas = result.rows.map((f) => new Faixa(f));
    return faixas;
}

export async function getByEpisodio(
    id_episodio: number,
    tipo: TipoFaixa | null | undefined,
    resolucao: ResolucaoVideo | null | undefined,
    linguagem: string | null | undefined,
    flag_original: boolean | null | undefined,
    db = pool
)
{
    const select_clause = "SELECT * FROM faixas";
    const filter_values: any[] = [id_episodio];
    const conditionals: string[] = ["id_episodio = $1"];
    if (tipo)
    {
        filter_values.push(tipo);
        conditionals.push(`tipo = $${filter_values.length}`);
    }
    if (resolucao)
    {
        filter_values.push(resolucao);
        conditionals.push(`resolucao = $${filter_values.length}`);
    }
    if (linguagem)
    {
        filter_values.push(linguagem);
        conditionals.push(`linguagem = $${filter_values.length}`);
    }
    if (flag_original != null && flag_original != undefined)
    {
        filter_values.push(flag_original);
        conditionals.push(`flag_original = $${filter_values.length}`);
    }
    const where_clause = ` WHERE ${conditionals.join(" AND ")}`;
    const query = select_clause + where_clause + ';';
    const result = await db.query(query, filter_values);
    const faixas = result.rows.map((f) => new Faixa(f));
    return faixas;
}

export async function getById(id: number, db: Pool | PoolClient = pool)
{
    const query = "SELECT * FROM faixas WHERE id = $1;";
    const values = [id];
    const result = await db.query(query, values);
    if (!result.rowCount)
    {
        return null;
    }
    const faixa = new Faixa(result.rows[0]);
    return faixa;
}

export async function create(obj: Faixa, db: Pool | PoolClient = pool)
{
    const query = `INSERT INTO faixas
    (id_conteudo, id_episodio, url_faixa, tipo, resolucao, flag_original, linguagem)
    VALUES
    ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *;`;
    const values = [obj.id_conteudo, obj.id_episodio, obj.url_faixa, obj.tipo, obj.resolucao, obj.flag_original, obj.linguagem];
    try
    {
        const result = await db.query(query, values);
        const faixa = new Faixa(result.rows[0]);
        return faixa;
    }
    catch (err: any)
    {
        if (err.code === '23503' && err.constraint === 'fk_faixa_conteudo')
        {
            const error: any = new Error("MEDIA_NON_EXISTING_CONTENT_REFERENCE");
            error.code = 'MEDIA_NON_EXISTING_CONTENT_REFERENCE';
            throw error;
        }
        else if (err.code === '23503' && err.constraint === 'fk_faixa_episodio')
        {
            const error: any = new Error("MEDIA_NON_EXISTING_EPISODE_REFERENCE");
            error.code = 'MEDIA_NON_EXISTING_EPISODE_REFERENCE';
            throw error;
        }
        else if (err.code === '23514' && err.constraint === 'faixa_referencia_unica')
        {
            const error: any = new Error("MEDIA_MULTIPLE_REFERENCE");
            error.code = 'MEDIA_MULTIPLE_REFERENCE';
            throw error;
        }
        else if (err.code === '23514' && err.constraint === 'faixa_resolucao_video')
        {
            const error: any = new Error("MEDIA_VIDEO_RESOLUTION");
            error.code = 'MEDIA_VIDEO_RESOLUTION';
            throw error;
        }
        else if (err.code === '23514' && err.constraint === 'faixa_original_video')
        {
            const error: any = new Error("MEDIA_ORIGINAL_VIDEO");
            error.code = 'MEDIA_ORIGINAL_VIDEO';
            throw error;
        }
        else if (err.code === '23514' && err.constraint === 'faixa_linguagem')
        {
            const error: any = new Error("MEDIA_LANGUAGE");
            error.code = 'MEDIA_LANGUAGE';
            throw error;
        }
        else if (err.code === '23505' && err.constraint === 'faixa_unica_video_conteudo')
        {
            const error: any = new Error("MEDIA_MULTIPLE_VIDEO_PER_MOVIE");
            error.code = 'MEDIA_MULTIPLE_VIDEO_PER_MOVIE';
            throw error;
        }
        else if (err.code === '23505' && err.constraint === 'faixa_unica_video_episodio')
        {
            const error: any = new Error("MEDIA_MULTIPLE_VIDEO_PER_EPISODE");
            error.code = 'MEDIA_MULTIPLE_VIDEO_PER_EPISODE';
            throw error;
        }
        else if (err.code === '23505' && err.constraint === 'unq_legenda_conteudo')
        {
            const error: any = new Error("MEDIA_MULTIPLE_SUBTITLE_PER_MOVIE");
            error.code = 'MEDIA_MULTIPLE_SUBTITLE_PER_MOVIE';
            throw error;
        }
        else if (err.code === '23505' && err.constraint === 'unq_legenda_episodio')
        {
            const error: any = new Error("MEDIA_MULTIPLE_SUBTITLE_PER_EPISODE");
            error.code = 'MEDIA_MULTIPLE_SUBTITLE_PER_EPISODE';
            throw error;
        }
        else if (err.code === '23505' && err.constraint === 'unq_thumbnail_conteudo')
        {
            const error: any = new Error("MEDIA_MULTIPLE_THUMBNAIL_PER_MOVIE");
            error.code = 'MEDIA_MULTIPLE_THUMBNAIL_PER_MOVIE';
            throw error;
        }
        else if (err.code === '23505' && err.constraint === 'unq_thumbnail_episodio')
        {
            const error: any = new Error("MEDIA_MULTIPLE_THUMBNAIL_PER_EPISODE");
            error.code = 'MEDIA_MULTIPLE_THUMBNAIL_PER_EPISODE';
            throw error;
        }
        else
        {
            throw err;
        }
    }
}

export async function update(id: number, fields: any, db: Pool | PoolClient = pool)
{
    const update_clause = "UPDATE faixas";
    const values = [];
    const updates = [];
    if (fields.url_faixa)
    {
        values.push(fields.url_faixa);
        updates.push(`url_faixa = $${values.length}`);
    }
    if (fields.tipo)
    {
        values.push(fields.tipo);
        updates.push(`tipo = $${values.length}`);
    }
    if (fields.resolucao)
    {
        values.push(fields.resolucao);
        updates.push(`resolucao = $${values.length}`);
    }
    if (fields.linguagem)
    {
        values.push(fields.linguagem);
        updates.push(`linguagem = $${values.length}`);
    }
    if (fields.flag_original != null && fields.flag_original != undefined)
    {
        values.push(fields.flag_original);
        updates.push(`flag_original = $${values.length}`);
    }
    values.push(id);
    const set_clause = ` SET ${updates.join(', ')}`;
    const where_clause = ` WHERE id = $${values.length}`;
    const return_clause = " RETURNING *;";
    try
    {   
        const query = update_clause + set_clause + where_clause + return_clause;
        const result = await db.query(query, values);
        if (!result.rowCount)
        {
            return null;
        }
        const faixa = new Faixa(result.rows[0]);
        return faixa;
    }
    catch (err: any)
    {
        if (err.code === '23514' && err.constraint === 'faixa_resolucao_video')
        {
            const error: any = new Error("MEDIA_VIDEO_RESOLUTION");
            error.code = 'MEDIA_VIDEO_RESOLUTION';
            throw error;
        }
        else if (err.code === '23514' && err.constraint === 'faixa_original_video')
        {
            const error: any = new Error("MEDIA_ORIGINAL_VIDEO");
            error.code = 'MEDIA_ORIGINAL_VIDEO';
            throw error;
        }
        else if (err.code === '23514' && err.constraint === 'faixa_linguagem')
        {
            const error: any = new Error("MEDIA_LANGUAGE");
            error.code = 'MEDIA_LANGUAGE';
            throw error;
        }
        else if (err.code === '23505' && err.constraint === 'faixa_unica_video_conteudo')
        {
            const error: any = new Error("MEDIA_MULTIPLE_VIDEO_PER_MOVIE");
            error.code = 'MEDIA_MULTIPLE_VIDEO_PER_MOVIE';
            throw error;
        }
        else if (err.code === '23505' && err.constraint === 'faixa_unica_video_episodio')
        {
            const error: any = new Error("MEDIA_MULTIPLE_VIDEO_PER_EPISODE");
            error.code = 'MEDIA_MULTIPLE_VIDEO_PER_EPISODE';
            throw error;
        }
        else if (err.code === '23505' && err.constraint === 'unq_legenda_conteudo')
        {
            const error: any = new Error("MEDIA_MULTIPLE_SUBTITLE_PER_MOVIE");
            error.code = 'MEDIA_MULTIPLE_SUBTITLE_PER_MOVIE';
            throw error;
        }
        else if (err.code === '23505' && err.constraint === 'unq_legenda_episodio')
        {
            const error: any = new Error("MEDIA_MULTIPLE_SUBTITLE_PER_EPISODE");
            error.code = 'MEDIA_MULTIPLE_SUBTITLE_PER_EPISODE';
            throw error;
        }
        else if (err.code === '23505' && err.constraint === 'unq_thumbnail_conteudo')
        {
            const error: any = new Error("MEDIA_MULTIPLE_THUMBNAIL_PER_MOVIE");
            error.code = 'MEDIA_MULTIPLE_THUMBNAIL_PER_MOVIE';
            throw error;
        }
        else if (err.code === '23505' && err.constraint === 'unq_thumbnail_episodio')
        {
            const error: any = new Error("MEDIA_MULTIPLE_THUMBNAIL_PER_EPISODE");
            error.code = 'MEDIA_MULTIPLE_THUMBNAIL_PER_EPISODE';
            throw error;
        }
        else
        {
            throw err;
        }
    }
}

export async function remove(id: number, db: Pool | PoolClient = pool)
{
    const query = "DELETE FROM faixas WHERE id = $1 RETURNING *";
    const values = [id];
    const deleted = await db.query(query, values);
    if (deleted.rowCount === 0)
    {
        return null;
    }
    return new Faixa(deleted.rows[0]);
}