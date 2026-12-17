import { Faixa } from "./faixas.entity";
import * as faixasService from "./faixas.service";
import { Request, Response, NextFunction } from "express";
import fs from "node:fs/promises";

export async function getByEpisodio(req: Request, res: Response, next: NextFunction)
{
    const id_episodio = res.locals.params.id;
    const query = res.locals.query;
    const faixa = await faixasService.getByEpisodio(id_episodio, query);
    res.status(200).json(faixa);
}

export async function getByFilme(req: Request, res: Response, next: NextFunction)
{
    const id_filme = res.locals.params.id;
    const query = res.locals.query;
    const faixa = await faixasService.getByFilme(id_filme, query);
    res.status(200).json(faixa);
}

export async function getById(req: Request, res: Response, next: NextFunction)
{
    const id_faixa = res.locals.params.id;
    const faixa = await faixasService.getById(id_faixa);
    res.status(200).json(faixa);
}

export async function update(req: Request, res: Response, next: NextFunction)
{
    const id_faixa = res.locals.params.id;
    const dto = req.body;
    const faixa = await faixasService.update(id_faixa, dto);
    res.status(200).json(faixa);
}

export async function createFaixaEpisodio(req: Request, res: Response, next: NextFunction)
{
    const id_episodio = res.locals.params.id;
    const dto = req.body;
    const faixa_dto = new Faixa({...dto, id_episodio: id_episodio});
    const faixa = await faixasService.create(faixa_dto);
    res.status(201).json(faixa);  
}

export async function createFaixaUploadStorageEpisodio(req: Request, res: Response, next: NextFunction)
{
    const id_episodio = res.locals.params.id;
    const url_faixa = req.file?.filename;
    const dto = req.body;
    const faixa_dto = new Faixa({...dto, url_faixa, id_episodio: id_episodio});
    try
    {
        const faixa = await faixasService.create(faixa_dto);
        res.status(201).json(faixa);
    }
    catch (err: any)
    {
        if (req.file?.path)
        {
            await fs.unlink(req.file.path).catch(() => {});
        }
        throw err;
    }
}

export function createFaixaUploadStaticEpisodio(type: string)
{
    return async (req: Request, res: Response, next: NextFunction) =>
    {
        const id_episodio = res.locals.params.id;
        const url_faixa = `/uploads/${type}/${!req.file?.filename}`;
        const dto = req.body;
        const faixa_dto = new Faixa({...dto, url_faixa, id_episodio: id_episodio});
        try
        {
            const faixa = await faixasService.create(faixa_dto);
            res.status(201).json(faixa);
        }
        catch (err: any)
        {
            if (req.file?.path)
            {
                await fs.unlink(req.file.path).catch(() => {});
            }
            throw err;
        }
    }
}

export async function createFaixaFilme(req: Request, res: Response, next: NextFunction)
{
    const id_conteudo = res.locals.params.id;
    const dto = req.body;
    const faixa_dto = new Faixa({...dto, id_conteudo: id_conteudo});
    const faixa = await faixasService.create(faixa_dto);
    res.status(201).json(faixa);  
}

export async function createFaixaUploadStorageFilme(req: Request, res: Response, next: NextFunction)
{
    const id_conteudo = res.locals.params.id;
    const url_faixa = req.file?.filename;
    const dto = req.body;
    const faixa_dto = new Faixa({...dto, url_faixa, id_conteudo: id_conteudo});
    try
    {
        const faixa = await faixasService.create(faixa_dto);
        res.status(201).json(faixa);
    }
    catch (err: any)
    {
        if (req.file?.path)
        {
            await fs.unlink(req.file.path).catch(() => {});
        }
        throw err;
    }
}

export function createFaixaUploadStaticFilme(type: string)
{
    return async (req: Request, res: Response, next: NextFunction) =>
    {
        const id_conteudo = res.locals.params.id;
        const url_faixa = `/uploads/${type}/${req.file!.filename}`;
        const dto = req.body;
        const faixa_dto = new Faixa({...dto, url_faixa, id_conteudo: id_conteudo});
        try
        {
            const faixa = await faixasService.create(faixa_dto);
            res.status(201).json(faixa);
        }
        catch (err: any)
        {
            if (req.file?.path)
            {
                await fs.unlink(req.file.path).catch(() => {});
            }
            throw err;
        }
    }
}

export async function play(req: Request, res: Response, next: NextFunction)
{
    const id = res.locals.params.id;
    const range = res.locals.headers.range;
    const {fileStream, chunkSize, fileSize, start, partial} = await faixasService.play(
        id,
        range?.start ?? null,
        range?.end ?? null
    );
    const faixa = await faixasService.getById(id);
    const extension = faixa?.url_faixa.toLowerCase().split(".").pop();
    const contentType =
        extension === "webm"
            ? "video/webm"
            : extension === "mkv"
                ? "video/x-matroska"
                : "video/mp4";
    const headers: Record<string, string | number> = {
        "Accept-Ranges": "bytes",
        "Content-Length": partial ? chunkSize : fileSize,
        "Content-Type": contentType
    };
    if (partial) {
        headers["Content-Range"] = `bytes ${start}-${start + chunkSize - 1}/${fileSize}`;
    }
    res.writeHead(partial ? 206 : 200, headers);
    return fileStream.pipe(res);
}

export async function track(req: Request, res: Response, next: NextFunction)
{
    const id = res.locals.params.id;
    const filePath = await faixasService.track(id);
    res.setHeader("Content-Type", "text/vtt; charset=utf-8");
    return res.sendFile(filePath);
}

export async function remove(req: Request, res: Response, next: NextFunction)
{
    const id_faixa = res.locals.params.id;
    await faixasService.remove(id_faixa);
    res.status(204).end();
}