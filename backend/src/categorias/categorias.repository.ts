import { pool } from "../db";
import { Pool, PoolClient } from "pg";
import { Categoria } from "./categorias.entity";
import { Conteudo } from "../conteudos/conteudos.entity";

export async function getFilteredPaged(
    nome: string | null | undefined,
    skip: number = 0,
    limit: number = 100,
    db: Pool | PoolClient = pool
)
{
    const select_clause = "SELECT * FROM categorias";
    let where_clause = "";
    const values = [];
    if (nome)
    {
        values.push(`%${nome}%`);
        where_clause = ` WHERE nome ILIKE $${values.length}`;
    }
    const countValues = [...values];
    const offset_clause = ` ORDER BY nome OFFSET $${values.length + 1} ROWS FETCH FIRST $${values.length + 2} ROWS ONLY`;
    values.push(skip * limit);
    values.push(limit);
    const query = select_clause + where_clause + offset_clause + ';';
    const countQuery = `SELECT COUNT(*) AS total FROM categorias${where_clause};`;
    const [result, countResult] = await Promise.all([
        db.query(query, values),
        db.query(countQuery, countValues)
    ]);
    return {
        items: result.rows,
        total: Number(countResult.rows[0].total)
    };
}

export async function getById(id: number, db: Pool | PoolClient = pool)
{
    const query = "SELECT * FROM categorias WHERE id = $1;";
    const result = await db.query(query, [id]);
    if (!result.rows[0])
    {
        return null;
    }
    return new Categoria(result.rows[0]);
}

export async function getConteudos(id_categoria: number, titulo: string | null | undefined, skip = 0, limit = 100)
{
    const values: (number | string)[] = [id_categoria];
    let where_clause = "cat_con.id_categoria = $1";
    if (titulo)
    {
        values.push(`%${titulo}%`);
        where_clause += ` AND con.titulo ILIKE $${values.length}`;
    }
    const query = `SELECT con.*,
        (
            SELECT faixa.url_faixa
            FROM faixas AS faixa
            WHERE faixa.id_conteudo = con.id
                AND faixa.tipo = 'thumbnail'
            ORDER BY faixa.id
            LIMIT 1
        ) AS url_thumbnail
    FROM categorias_conteudos AS cat_con
    JOIN conteudos AS con
    ON cat_con.id_conteudo = con.id
    WHERE ${where_clause}
    ORDER BY con.titulo OFFSET $${values.length + 1} ROWS FETCH FIRST $${values.length + 2} ROWS ONLY;`;
    const countQuery = `SELECT COUNT(*) AS total FROM categorias_conteudos AS cat_con
    JOIN conteudos AS con
    ON cat_con.id_conteudo = con.id
    WHERE ${where_clause};`;
    const countValues = [...values];
    values.push(skip * limit, limit);
    const [result, countResult] = await Promise.all([
        pool.query(query, values),
        pool.query(countQuery, countValues)
    ]);
    return {
        items: result.rows,
        total: Number(countResult.rows[0].total)
    };
}

export async function create(nome: string, db: Pool | PoolClient = pool)
{
    const query = "INSERT INTO categorias (nome) VALUES ($1) RETURNING *;";
    const values = [nome];
    const result = await db.query(query, values);
    const categoria = new Categoria(result.rows[0]);
    return categoria;
}

export async function update(id: number, nome: string, db: Pool | PoolClient = pool)
{
    const query = "UPDATE categorias SET nome = $1 WHERE id = $2 RETURNING *;";
    const values = [nome, id];
    const result = await db.query(query, values);
    if (!result.rowCount)
    {
        return null;
    }
    const categoria = new Categoria(result.rows[0]);
    return categoria;
}

export async function remove(id: number, db: Pool | PoolClient = pool)
{
    const query = "DELETE FROM categorias WHERE id = $1 RETURNING id;";
    const values = [id];
    const deleted = await db.query(query, values);
    return deleted.rowCount;
}