import * as artistasRepository from "./artistas.repository";
import * as appErrors from "../errors/AppErrors";
import { ResponseArtistaSchema, UpdateArtistaDTO } from "./artistas.schema";
import { Artista } from "./artistas.entity";
import { getPaginationMetadata } from "../pagination";
import fs from "node:fs/promises"

export async function create(dto: Artista)
{
    const result = await artistasRepository.create(dto);
    const artista = ResponseArtistaSchema.parse(result);
    return artista;
}

export async function getFilteredPaged(nome: string | null | undefined, skip: number = 0, limit: number = 100)
{
    const result = await artistasRepository.getFilteredPaged(nome, skip, limit);
    const artistas = result.items.map((a) => ResponseArtistaSchema.parse(a));
    return {
        ...getPaginationMetadata(skip, limit, result.total),
        artistas
    };
}

export async function getById(id: number)
{
    const result = await artistasRepository.getById(id);
    if (!result)
    {
        throw new appErrors.NotFoundError("Artista não encontrado");
    }
    return ResponseArtistaSchema.parse(result);
}

export async function update(id: number, dto: UpdateArtistaDTO)
{
    const result = await artistasRepository.update(id, dto);
    if (!result)
    {
        throw new appErrors.NotFoundError("Artista não encontrado");
    }
    const artista = ResponseArtistaSchema.parse(result);
    return artista;
}

export async function remove(id: number)
{
    const deleted = await artistasRepository.remove(id);
    if (!deleted)
    {
        throw new appErrors.NotFoundError("Artista não encontrado");
    }
    if (deleted.url_foto)
    {
        await fs.unlink(deleted.url_foto).catch(() => {});
    }
}