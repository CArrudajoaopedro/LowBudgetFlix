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

export async function getConteudos(id_categoria: number, skip = 0, limit = 100)
{
    const query = `SELECT con.* FROM categorias_conteudos AS cat_con
    JOIN conteudos AS con
    ON cat_con.id_conteudo = con.id
    WHERE cat_con.id_categoria = $1
    ORDER BY con.titulo OFFSET $2 ROWS FETCH FIRST $3 ROWS ONLY;`;
    const values = [id_categoria, skip * limit, limit];
    const countQuery = "SELECT COUNT(*) AS total FROM categorias_conteudos WHERE id_categoria = $1;";
    const [result, countResult] = await Promise.all([
        pool.query(query, values),
        pool.query(countQuery, [id_categoria])
    ]);
    return {
        items: result.rows.map((c) => new Conteudo(c)),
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