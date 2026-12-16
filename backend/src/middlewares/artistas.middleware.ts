import { Request, Response, NextFunction } from "express";

export async function catchURLFoto(req: Request, res: Response, next: NextFunction)
{
    if (req.file) 
    {
        req.body.url_foto = `/uploads/images/${req.file.filename}`;
    }
    next();
}