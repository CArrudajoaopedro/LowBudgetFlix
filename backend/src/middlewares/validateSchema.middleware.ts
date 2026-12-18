import {ZodType, ZodError, object, coerce} from "zod"
import { Request, Response, NextFunction } from "express"
import fs from "node:fs/promises";
import path from "node:path";

function normalizeSrtTimestamp(timestamp: string): string
{
    const partes = timestamp.trim().replace(",", ".").split(":");
    if (partes.length === 2)
    {
        return `00:${partes[0].padStart(2, "0")}:${partes[1].padStart(3, "0")}`;
    }
    return timestamp.trim().replace(",", ".");
}

async function converterSrtParaVtt(file: Express.Multer.File): Promise<void>
{
    if (!/\.srt$/i.test(file.originalname))
    {
        return;
    }

    const conteudo = (await fs.readFile(file.path, "utf8")).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const blocos = conteudo.trim().split(/\n{2,}/);
    const linhasVtt = ["WEBVTT", ""];

    for (const bloco of blocos)
    {
        const linhas = bloco.split("\n");
        const indiceTimestamp = linhas.findIndex((linha) => linha.includes("-->"));
        if (indiceTimestamp < 0)
        {
            continue;
        }

        const [inicio, fimEConfiguracoes] = linhas[indiceTimestamp].split("-->");
        if (!inicio || !fimEConfiguracoes)
        {
            continue;
        }

        const fimPartes = fimEConfiguracoes.trim().split(/\s+/);
        const timestampFim = normalizeSrtTimestamp(fimPartes.shift() ?? "");
        const configuracoes = fimPartes.length > 0 ? ` ${fimPartes.join(" ")}` : "";
        linhasVtt.push(`${normalizeSrtTimestamp(inicio)} --> ${timestampFim}${configuracoes}`);
        linhasVtt.push(...linhas.slice(indiceTimestamp + 1));
        linhasVtt.push("");
    }

    const novoPath = file.path.replace(/\.srt$/i, ".vtt");
    await fs.writeFile(novoPath, linhasVtt.join("\n"), "utf8");
    await fs.unlink(file.path);

    file.filename = path.basename(novoPath);
    file.path = novoPath;
    file.mimetype = "text/vtt";
    file.originalname = file.originalname.replace(/\.srt$/i, ".vtt");
    file.size = (await fs.stat(novoPath)).size;
}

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
                return res.status(400).json({ errors: error.flatten((issue) => issue.message).fieldErrors });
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
                return res.status(400).json({ errors: error.flatten((issue) => issue.message).fieldErrors });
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
                return res.status(400).json({ errors: error.flatten((issue) => issue.message).fieldErrors });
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
                return res.status(400).json({ errors: error.flatten((issue) => issue.message).fieldErrors });
            }
            else
            {
                next(error);
            }
        }
    }
    return validateFunction;
}

export function validateUpload(bodySchema: ZodType | undefined, fileSchema?: ZodType, fileRequired = true) {
    const validateFunction = async (req: Request, res: Response, next: NextFunction) => {
        try
        {
            if (fileSchema && req.file)
            {
                fileSchema.parse(req.file);
                await converterSrtParaVtt(req.file);
            }
            else if (fileSchema && fileRequired)
            {
                return res.status(400).json({ erro: "Nenhum arquivo enviado." });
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
            if (err instanceof ZodError)
            {
                return res.status(400).json({ errors: err.flatten((issue) => issue.message).fieldErrors });
            }
            return res.status(400).json({ erro: "Falha na validação do upload." });
        }
    };
    return validateFunction;
}