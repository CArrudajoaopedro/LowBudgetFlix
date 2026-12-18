import { Pool, PoolClient } from "pg";
import { pool } from "../db";
import { Conteudo, TipoConteudo } from "./conteudos.entity";
import { Categoria } from "../categorias/categorias.entity";

export async function getFilteredPaged(
    titulo: string | null | undefined,
    sinopse: string | null | undefined,
    tipo: TipoConteudo | null | undefined,
    lancamentoInicial: string | null | undefined,
    lancamentoFinal: string | null | undefined,
    duracaoMinima: number | null | undefined,
    duracaoMaxima: number | null | undefined,
    skip: number = 0,
    limit: number = 100
)
{
    const baseQuery = `SELECT con.*,
        (
            SELECT faixa.url_faixa
            FROM faixas AS faixa
            WHERE faixa.id_conteudo = con.id
                AND faixa.tipo = 'thumbnail'
            ORDER BY faixa.id
            LIMIT 1
        ) AS url_thumbnail
        FROM conteudos AS con`;
    let filterValues = [];
    let filterQueries = [];
    if (titulo)
    {
        filterQueries.push(`titulo ILIKE $${filterValues.length + 1}`);
        filterValues.push(`%${titulo}%`);
    }
    if (sinopse)
    {
        filterQueries.push(`sinopse ILIKE $${filterValues.length + 1}`);
        filterValues.push(`%${sinopse}%`);
    }
    if (tipo)
    {
        filterQueries.push(`tipo = $${filterValues.length + 1}`);
        filterValues.push(tipo);
    }
    if (lancamentoInicial)
    {
        filterQueries.push(`lancamento >= $${filterValues.length + 1}`);
        filterValues.push(lancamentoInicial);
    }
    if (lancamentoFinal)
    {
        filterQueries.push(`lancamento <= $${filterValues.length + 1}`);
        filterValues.push(lancamentoFinal);
    }
    if (duracaoMinima)
    {
        filterQueries.push(`duracao >= $${filterValues.length + 1}`);
        filterValues.push(duracaoMinima);
    }
    if (duracaoMaxima)
    {
        filterQueries.push(`duracao <= $${filterValues.length + 1}`);
        filterValues.push(duracaoMaxima);
    }
    const filterFullQuery = filterValues.length > 0 ? ` WHERE ${filterQueries.join(" AND ")}` : "";
    const offsetQuery = ` ORDER BY id OFFSET $${filterValues.length + 1} ROWS FETCH FIRST $${filterValues.length + 2} ROWS ONLY`;
    const query = baseQuery + filterFullQuery + offsetQuery + ';';
    const countQuery = `SELECT COUNT(*) AS total FROM conteudos${filterFullQuery};`;
    const values = filterValues.concat([skip * limit, limit]);
    const [result, countResult] = await Promise.all([
        pool.query(query, values),
        pool.query(countQuery, filterValues)
    ]);
    return {
        items: result.rows,
        total: Number(countResult.rows[0].total)
    };
}
export async function getById(id: number, db: Pool | PoolClient = pool)
{
    const query = `SELECT con.*,
        (
            SELECT faixa.url_faixa
            FROM faixas AS faixa
            WHERE faixa.id_conteudo = con.id
                AND faixa.tipo = 'thumbnail'
            ORDER BY faixa.id
            LIMIT 1
        ) AS url_thumbnail
        FROM conteudos AS con
        WHERE con.id = $1;`;
    const result = await db.query(query, [id]);
    if (!result.rows[0])
    {
        return null;
    }
    const conteudo = new Conteudo(result.rows[0]);
    return Object.assign(conteudo, { url_thumbnail: result.rows[0].url_thumbnail });
}
export async function getCategorias(id_conteudo: number, skip = 0, limit = 100)
{
    const query = `SELECT cat.id, cat.nome FROM categorias_conteudos AS cat_con
    JOIN categorias AS cat
    ON cat_con.id_categoria = cat.id
    WHERE cat_con.id_conteudo = $1
    ORDER BY cat.nome OFFSET $2 ROWS FETCH FIRST $3 ROWS ONLY;`;
    const values = [id_conteudo, skip * limit, limit];
    const countQuery = `SELECT COUNT(*) AS total
    FROM categorias_conteudos AS cat_con
    WHERE cat_con.id_conteudo = $1;`;
    const [result, countResult] = await Promise.all([
        pool.query(query, values),
        pool.query(countQuery, [id_conteudo])
    ]);
    return {
        items: result.rows.map((c) => new Categoria(c)),
        total: Number(countResult.rows[0].total)
    };
}
export async function getFaixasAssociadasDeep(id: number)
{
    const query = `SELECT url_faixa, tipo
     FROM public.faixas
     WHERE id_conteudo = $1
        OR id_episodio IN (
          SELECT id FROM public.episodios WHERE id_conteudo = $1
        )`;
    const result = await pool.query(query, [id]);
    const faixas = result.rows;
    return faixas;
}
export async function create(
    titulo: string,
    sinopse: string,
    tipo: TipoConteudo,
    lancamento: string,
    duracao: number | null
)
{
    const query = "INSERT INTO conteudos (titulo, sinopse, tipo, lancamento, duracao) VALUES ($1, $2, $3, $4, $5) RETURNING *;";
    const values = [titulo, sinopse, tipo, lancamento, duracao];
    const result = await pool.query(query, values);
    const conteudo = new Conteudo(result.rows[0]);
    return conteudo;
}
export async function insertCategoria(id_conteudo: number, id_categoria: number)
{
    try
    {   
        const query = `INSERT INTO categorias_conteudos
        (id_categoria, id_conteudo)
        VALUES
        ($1, $2)
        ON CONFLICT DO NOTHING;`;
        const values = [id_categoria, id_conteudo];
        await pool.query(query, values);
    }
    catch (err: any)
    {
        if (err.code === '23503' && err.constraint === 'fk_cat_cont_categoria')
        {
            const error: any = new Error("CATEGORY_CONTENT_NON_EXISTING_CATEGORY_REFERENCE");
            error.code = 'CATEGORY_CONTENT_NON_EXISTING_CATEGORY_REFERENCE';
            throw error;
        }
        else if (err.code === '23503' && err.constraint === 'fk_cat_cont_conteudo')
        {
            const error: any = new Error("CATEGORY_CONTENT_NON_EXISTING_CONTENT_REFERENCE");
            error.code = 'CATEGORY_CONTENT_NON_EXISTING_CONTENT_REFERENCE';
            throw error;
        }
        else
        {
            throw err;
        }
    }
}
export async function update(
    id: number,
    titulo: string | null | undefined,
    sinopse: string | null | undefined,
    lancamento: string | null | undefined,
    duracao: number | null | undefined
)
{
    const baseQuery = "UPDATE conteudos";
    let updatedValues = [];
    let updateQueries = [];
    if (titulo)
    {
        updateQueries.push(`titulo = $${updatedValues.length + 1}`);
        updatedValues.push(titulo);
    }
    if (sinopse)
    {
        updateQueries.push(`sinopse = $${updatedValues.length + 1}`);
        updatedValues.push(sinopse);
    }
    if (lancamento)
    {
        updateQueries.push(`lancamento = $${updatedValues.length + 1}`);
        updatedValues.push(lancamento);
    }
    if (duracao)
    {
        updateQueries.push(`duracao = $${updatedValues.length + 1}`);
        updatedValues.push(duracao);
    }
    if (updatedValues.length == 0)
    {
        const result = await pool.query("SELECT * FROM conteudos WHERE id = $1", [id]);
        if (!result.rowCount)
        {
            return null;
        }
        const row = result.rows[0]
        const conteudo = new Conteudo(row);
        return conteudo;
    }
    const updateFullQuery = ` SET ${updateQueries.join(",")}`;
    const query = baseQuery + updateFullQuery + ` WHERE id = $${updatedValues.length + 1} RETURNING *;`;
    const values = updatedValues.concat([id]);
    const result = await pool.query(query, values);
    if (!result.rowCount)
    {
        return null;
    }
    const row = result.rows[0]
    const conteudo = new Conteudo(row);
    return conteudo;
}
export async function removeCategoria(id_conteudo: number, id_categoria: number)
{
    const query = "DELETE FROM categorias_conteudos WHERE id_categoria = $1 AND id_conteudo = $2;";
    await pool.query(query, [id_categoria, id_conteudo]);
}
export async function remove(id: number)
{
    const query = "DELETE FROM conteudos WHERE id = $1 RETURNING id;";
    const deleted = await pool.query(query, [id]);
    return deleted.rowCount;
}