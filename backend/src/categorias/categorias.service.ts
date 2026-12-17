import * as categoriasRepository from "./categorias.repository";
import * as appErrors from "../errors/AppErrors";
import { ResponseCategoriaSchema } from "./categorias.schema";
import { getPaginationMetadata } from "../pagination";
import { ConteudoComThumbnailResponseSchema } from "../conteudos/conteudos.schema";

export async function create(nome: string)
{
    const result = await categoriasRepository.create(nome);
    const categoria = ResponseCategoriaSchema.parse(result);
    return categoria;
}

export async function getFilteredPaged(nome: string | null | undefined, skip: number = 0, limit: number = 100)
{
    const result = await categoriasRepository.getFilteredPaged(nome, skip, limit);
    const categorias = result.items.map((c) => ResponseCategoriaSchema.parse(c));
    return {
        ...getPaginationMetadata(skip, limit, result.total),
        categorias
    };
}

export async function getById(id: number)
{
    const result = await categoriasRepository.getById(id);
    if (!result)
    {
        throw new appErrors.NotFoundError("Categoria não encontrada");
    }
    return ResponseCategoriaSchema.parse(result);
}

export async function getConteudos(id_categoria: number, titulo: string | null | undefined, skip = 0, limit = 100)
{
    const result = await categoriasRepository.getConteudos(id_categoria, titulo, skip, limit);
    const conteudos = result.items.map((i) => ConteudoComThumbnailResponseSchema.parse(i));
    return {
        id_categoria: id_categoria,
        ...getPaginationMetadata(skip, limit, result.total),
        conteudos
    };
}

export async function update(id: number, nome: string)
{
    const result = await categoriasRepository.update(id, nome);
    if (!result)
    {
        throw new appErrors.NotFoundError("Categoria não encontrada");
    }
    const categoria = ResponseCategoriaSchema.parse(result);
    return categoria;
}

export async function remove(id: number)
{
    const deleted = await categoriasRepository.remove(id);
    if (!deleted)
    {
        throw new appErrors.NotFoundError("Categoria não encontrada");
    }
}