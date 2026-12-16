import {ZodType, ZodError, object, coerce} from "zod"
import { Request, Response, NextFunction } from "express"
import fs from "node:fs/promises";

export const IdSchema = object({
    id: coerce.number().int()
})
export function validateBodySchema(schema: ZodType)
{
    const validateFunction = async (req: Request, res: Response, next: NextFunction) => {
        try
        {
            req.body = schema.parse(req.body);
            return next();
        }
        catch (error)
        {
            if (error instanceof ZodError)
            {
                return res.status(400).json({ errors: error.flatten((val) => val).fieldErrors });
            }
            else
            {
                next(error);
            }
        }
    }
    return validateFunction;
}

export function validateParamsSchema(schema: ZodType)
{
    const validateFunction = async (req: Request, res: Response, next: NextFunction) => {
        try
        {
            res.locals.params = schema.parse(req.params);
            return next();
        }
        catch (error)
        {
            if (error instanceof ZodError)
            {
                return res.status(400).json({ errors: error.flatten((val) => val).fieldErrors });
            }
            else
            {
                next(error);
            }
        }
    }
    return validateFunction;
}

export function validateQuerySchema(schema: ZodType)
{
    const validateFunction = async (req: Request, res: Response, next: NextFunction) => {
        try
        {
            res.locals.query = schema.parse(req.query);
            return next();
        }
        catch (error)
        {
            if (error instanceof ZodError)
            {
                return res.status(400).json({ errors: error.flatten((val) => val).fieldErrors });
            }
            else
            {
                next(error);
            }
        }
    }
    return validateFunction;
}

export function validateHeadersSchema(schema: ZodType)
{
    const validateFunction = async (req: Request, res: Response, next: NextFunction) => {
        try
        {
            res.locals.headers = schema.parse(req.headers);
            return next();
        }
        catch (error)
        {
            if (error instanceof ZodError)
            {
                return res.status(400).json({ errors: error.flatten((val) => val).fieldErrors });
            }
            else
            {
                next(error);
            }
        }
    }
    return validateFunction;
}

export function validateUpload(bodySchema: ZodType | undefined, fileSchema?: ZodType) {
    const validateFunction = async (req: Request, res: Response, next: NextFunction) => {
        try
        {
            if (fileSchema)
            {
                if (!req.file)
                {
                    return res.status(400).json({ erro: "Nenhum arquivo enviado." });
                }
                fileSchema.parse(req.file);
            }
            if (req.body && bodySchema)
            {
                req.body = bodySchema.parse(req.body);
            }
            return next();
        }
        catch (err: any)
        {
            console.error("ERRO VALIDACAO UPLOAD:", err);
            if (req.file?.path)
            {
                await fs.unlink(req.file.path).catch(() => {});
            }
            if (err?.errors)
            {
                return res.status(400).json({
                    erro: "Dados de upload inválidos",
                    detalhes: err.errors.map((e: any) => ({
                        campo: e.path.join("."),
                        mensagem: e.message,
                    })),
                });
            }
            return res.status(400).json({ erro: "Falha na validação do upload." });
        }
    };
    return validateFunction;
}