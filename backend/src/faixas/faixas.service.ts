import fs from "fs";
import path from "path";
import { QueryFaixaDTO, ShortResponseFaixaEpisodioSchema, ShortResponseFaixaFilmeSchema, FullResponseFaixaSchema, UpdateFaixaDTO } from "./faixas.schema";
import * as faixasRepository from "./faixas.repository";
import * as appErrors from "../errors/AppErrors";
import { _assertFilmeIdExiste } from "../conteudos/conteudos.service";
import { Faixa } from "./faixas.entity";
import { transaction } from "../db";

export async function getByFilme(
    id_conteudo: number,
    dto: QueryFaixaDTO
)
{
    const {tipo, resolucao, linguagem, flag_original} = dto;
    const result = await faixasRepository.getByFilme(
        id_conteudo,
        tipo,
        resolucao,
        linguagem,
        flag_original
    );
    if (result == null)
    {
        throw new appErrors.NotFoundError("Faixa não encontrada");
    }
    const faixa = result.map((f) => ShortResponseFaixaFilmeSchema.parse(f));
    return faixa;
}

export async function getByEpisodio(
    id_episodio: number,
    dto: QueryFaixaDTO
)
{
    const {tipo, resolucao, linguagem, flag_original} = dto;
    const result = await faixasRepository.getByEpisodio(
        id_episodio,
        tipo,
        resolucao,
        linguagem,
        flag_original
    );
    if (result == null)
    {
        throw new appErrors.NotFoundError("Faixa não encontrada");
    }
    const faixa = result.map((f) => ShortResponseFaixaEpisodioSchema.parse(f));
    return faixa;
}

export async function getById(id: number)
{
    const result = await faixasRepository.getById(id);
    if (!result)
    {
        throw new appErrors.NotFoundError("Faixa não encontrada");
    }
    const faixa = FullResponseFaixaSchema.parse(result);
    return faixa;
}

async function _create(dto: Faixa, db: any)
{
    if (dto.id_conteudo && dto.tipo != "thumbnail")
    {
        await _assertFilmeIdExiste(dto.id_conteudo, db);
    }
    try
    {
        const result = await faixasRepository.create(dto, db);
        const faixa = FullResponseFaixaSchema.parse(result);
        return faixa;
    }
    catch (err: any)
    {
        if (err.code === 'MEDIA_NON_EXISTING_EPISODE_REFERENCE')
        {
            throw new appErrors.NotFoundError("Episódio não encontrado");
        }
        else if (err.code === 'MEDIA_NON_EXISTING_CONTENT_REFERENCE')
        {
            throw new appErrors.NotFoundError("Conteúdo não encontrado");
        }
        else if (err.code === 'MEDIA_MULTIPLE_REFERENCE')
        {
            throw new appErrors.UnprocessableEntityError("Faixa não pode pertencer a um episódio e um filme simultaneamente");
        }
        else if (err.code === 'MEDIA_VIDEO_RESOLUTION')
        {
            throw new appErrors.UnprocessableEntityError("Faixas de vídeo devem ter resolução e são as únicas que podem");
        }
        else if (err.code === 'MEDIA_ORIGINAL_VIDEO')
        {
            throw new appErrors.UnprocessableEntityError("Faixas de vídeo devem ter flag_original e são as únicas que podem");
        }
        else if (err.code === 'MEDIA_LANGUAGE')
        {
            throw new appErrors.UnprocessableEntityError("Faixas de vídeo e legenda devem ter linguagem; thumbnails não podem ter");
        }
        else if (err.code === 'MEDIA_MULTIPLE_VIDEO_PER_MOVIE')
        {
            throw new appErrors.ConflictError("Já existe um vídeo para este filme com esta resolução e idioma");
        }
        else if (err.code === 'MEDIA_MULTIPLE_VIDEO_PER_EPISODE')
        {
            throw new appErrors.ConflictError("Já existe um vídeo para este episódio com esta resolução e idioma");
        }
        else if (err.code === 'MEDIA_MULTIPLE_SUBTITLE_PER_MOVIE')
        {
            throw new appErrors.ConflictError("Só é permitido uma legenda por idioma para um filme");
        }
        else if (err.code === 'MEDIA_MULTIPLE_SUBTITLE_PER_EPISODE')
        {
            throw new appErrors.ConflictError("Só é permitido uma legenda por idioma para um episódio");
        }
        else if (err.code === 'MEDIA_MULTIPLE_THUMBNAIL_PER_MOVIE')
        {
            throw new appErrors.ConflictError("Só é permitido uma thumbnail para um filme");
        }
        else if (err.code === 'MEDIA_MULTIPLE_THUMBNAIL_PER_EPISODE')
        {
            throw new appErrors.ConflictError("Só é permitido uma thumbnail para um episódio");
        }
        else
        {
            throw err;
        }
    }
}

export async function create(dto: Faixa)
{
    return await transaction(_create, dto);
}

export async function update(id: number, dto: UpdateFaixaDTO)
{
    try
    {   
        const result = await faixasRepository.update(id, dto);
        if (!result)
        {
            throw new appErrors.NotFoundError("Faixa não encontrada");
        }
        const faixa = FullResponseFaixaSchema.parse(result);
        return faixa;
    }
    catch (err: any)
    {
        if (err.code === 'MEDIA_VIDEO_RESOLUTION')
        {
            throw new appErrors.UnprocessableEntityError("Faixas de vídeo devem ter resolução e são as únicas que podem");
        }
        else if (err.code === 'MEDIA_ORIGINAL_VIDEO')
        {
            throw new appErrors.UnprocessableEntityError("Faixas de vídeo devem ter flag_original e são as únicas que podem");
        }
        else if (err.code === 'MEDIA_LANGUAGE')
        {
            throw new appErrors.UnprocessableEntityError("Faixas de vídeo e legenda devem ter linguagem; thumbnails não podem ter");
        }
        else if (err.code === 'MEDIA_MULTIPLE_VIDEO_PER_MOVIE')
        {
            throw new appErrors.ConflictError("Já existe um vídeo para este filme com esta resolução e idioma");
        }
        else if (err.code === 'MEDIA_MULTIPLE_VIDEO_PER_EPISODE')
        {
            throw new appErrors.ConflictError("Já existe um vídeo para este episódio com esta resolução e idioma");
        }
        else if (err.code === 'MEDIA_MULTIPLE_SUBTITLE_PER_MOVIE')
        {
            throw new appErrors.ConflictError("Só é permitido uma legenda por idioma para um filme");
        }
        else if (err.code === 'MEDIA_MULTIPLE_SUBTITLE_PER_EPISODE')
        {
            throw new appErrors.ConflictError("Só é permitido uma legenda por idioma para um episódio");
        }
        else if (err.code === 'MEDIA_MULTIPLE_THUMBNAIL_PER_MOVIE')
        {
            throw new appErrors.ConflictError("Só é permitido uma thumbnail para um filme");
        }
        else if (err.code === 'MEDIA_MULTIPLE_THUMBNAIL_PER_EPISODE')
        {
            throw new appErrors.ConflictError("Só é permitido uma thumbnail para um episódio");
        }
        else
        {
            throw err;
        }
    }
}

export async function remove(id: number)
{
    const deleted = await faixasRepository.remove(id);
    if (!deleted)
    {
        throw new appErrors.NotFoundError("Faixa não encontrada");
    }
    let filePath = deleted.url_faixa;
    if (deleted.tipo !== 'thumbnail')
    {
        filePath = path.resolve(process.cwd(), "storage", deleted.tipo, filePath);
    }
    await fs.promises.unlink(filePath).catch(() => {});
}

export async function removeFaixasFilesBatch(faixas: {url_faixa: string, tipo: string}[])
{
    const paths = faixas.map((faixa) => {
        if (faixa.tipo === 'thumbnail')
        {
            return faixa.url_faixa;
        }
        return path.resolve(process.cwd(), "storage", faixa.tipo, path.basename(faixa.url_faixa));
    })
    const deleteFiles = Promise.allSettled(
        paths.map(async (filePath) => {
            await fs.promises.unlink(filePath);
        })
    )
    const results = await deleteFiles;
    results.forEach((result, index) => {
        if (result.status === "rejected" && result.reason?.code !== "ENOENT") {
            console.error(`Erro ao remover arquivo físico (${paths[index]}):`, result.reason);
        }
    });
}

function streamVideo(filePath: string, start: number | null, requestedEnd: number | null) {
    if (!fs.existsSync(filePath))
    {
        throw new appErrors.NotFoundError("Arquivo não encontrado.");
    }
    const MAX_CHUNK_SIZE = 4 * 1024 * 1024; // 4 MB
    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    if (start === null)
    {
        return {
            fileStream: fs.createReadStream(filePath),
            chunkSize: fileSize,
            fileSize,
            start: 0,
            partial: false
        };
    }
    if (start >= fileSize)
    {
        throw new appErrors.RangeNotSatisfiableError("Parte solicitada fora dos limites do arquivo", fileSize);
    }
    const end = requestedEnd !== null
        ? Math.min(requestedEnd, start + MAX_CHUNK_SIZE - 1, fileSize - 1)
        : Math.min(start + MAX_CHUNK_SIZE - 1, fileSize - 1);
    const chunkSize = end - start + 1;
    return {
        fileStream: fs.createReadStream(filePath, { start, end }),
        chunkSize,
        fileSize,
        start,
        partial: true
    };
}

export async function play(id: number, start: number | null, requestedEnd: number | null)
{
    const faixa = await faixasRepository.getById(id);
    if (!faixa || faixa.tipo != 'video')
    {
        throw new appErrors.NotFoundError("Vídeo não encontrado");
    }
    const nomeSeguro = path.basename(faixa.url_faixa);
    const filePath = path.resolve(process.cwd(), "storage", "video", nomeSeguro);
    return streamVideo(filePath, start, requestedEnd);
}

export async function track(id: number)
{
    const faixa = await faixasRepository.getById(id);
    if (!faixa || faixa.tipo != 'legenda')
    {
        throw new appErrors.NotFoundError("Legenda não encontrada");
    }
    const nomeSeguro = path.basename(faixa.url_faixa);
    const filePath = path.resolve(process.cwd(), "storage", "legenda", nomeSeguro);
    return filePath;
}