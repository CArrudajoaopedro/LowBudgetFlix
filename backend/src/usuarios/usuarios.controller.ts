import {Request, Response, NextFunction} from "express";
import * as z from "zod"
import * as usuarioService from "./usuarios.service";
import * as usuariosEntity from "./usuarios.entity"
import * as appErrors from "../errors/AppErrors";

export async function createComum(req: Request, res: Response, next: NextFunction)
{
    const dto = req.body;
    const usuario = await usuarioService.create(dto, false);
    res.status(201).json(usuario);
}
export async function createAdmin(req: Request, res: Response, next: NextFunction)
{
    const dto = req.body;
    const usuario = await usuarioService.create(dto, true);
    res.status(201).json(usuario);
}
export async function getById(req: Request, res: Response, next: NextFunction)
{
    try
    {
        const id = z.coerce.number().int().parse(req.params.id);
        const usuario = await usuarioService.getById(id);
        res.status(200).json(usuario);
    }
    catch (error)
    {
        if (error instanceof z.ZodError)
        {
            return res.status(400).json({ errors: error.flatten((issue) => issue.message).fieldErrors });
        }
        else
        {
            next(error);
        }
    }
}
export async function getAll(req: Request, res: Response, next: NextFunction)
{
    const usuarios = await usuarioService.getAll();
    res.status(200).json(usuarios);
}
export async function getMe(req: Request, res: Response, next: NextFunction)
{
    const usuario = await usuarioService.getById(req.user!.id);
    res.status(200).json(usuario);
}
export async function update(req: Request, res: Response, next: NextFunction)
{
    const dto = req.body;
    const usuario = await usuarioService.updateNome(dto.nome, req.user!.id);
    res.status(200).json(usuario);
}
export async function updateSenha(req: Request, res: Response, next: NextFunction)
{
    const dto = req.body;
    const usuario = await usuarioService.updateSenha(dto.senhaAntiga, dto.senhaNova, req.user!.id);
    res.status(200).json(usuario);
}
export async function remove(req: Request, res: Response, next: NextFunction)
{
    try
    {
        const id = z.coerce.number().int().parse(req.params.id);
        await usuarioService.remove(id);
        res.status(204).end();
    }
    catch (error)
    {
        if (error instanceof z.ZodError)
        {
            return res.status(400).json({ errors: error.flatten((issue) => issue.message).fieldErrors });
        }
        else
        {
            next(error);
        }
    }
}