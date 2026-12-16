import { Request } from "express";
import multer, { FileFilterCallback } from "multer";
import crypto from "node:crypto";
import path from "node:path";
import fs from "node:fs";

type DestinationCallback = (error: Error | null, destination: string) => void;
type FileNameCallback = (error: Error | null, filename: string) => void;

function genFilename(req: Request, file: Express.Multer.File, cb: FileNameCallback) {
    crypto.randomBytes(16, function (err, raw) {
    if (err)
    {
        return cb(err, "");
    }
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${file.fieldname}-${raw.toString("hex")}${ext}`);
    });
}
/*
function fileFilter(extentionTypes: string[])
{
    return (req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
        for (let i = 0; i < extentionTypes.length; i++)
        {
            if (file.mimetype === extentionTypes[i])
            {
                cb(null, true);
                break
            }
        }
        cb(null, false);
    }
}
*/
function destinationSetter(destiny: string)
{
    return (req: Request, file: Express.Multer.File, cb: DestinationCallback) => {
    const pastaDestino = path.resolve(process.cwd(), destiny);
    fs.mkdirSync(pastaDestino, { recursive: true });
    cb(null, pastaDestino);
  }
}

const videoStorage = multer.diskStorage({
    destination: destinationSetter("storage/video"),
    filename: genFilename
})

const subtitleStorage = multer.diskStorage({
    destination: destinationSetter("storage/legenda"),
    filename: genFilename
})

const imageStorage = multer.diskStorage({
    destination: destinationSetter("uploads/images"),
    filename: genFilename
})

const MAX_VIDEO_SIZE = 10 * 1024 * 1024 * 1024;

export const uploadVideo = multer({
    storage: videoStorage,
    limits: { fileSize: MAX_VIDEO_SIZE },
    //fileFilter: fileFilter(["video/mp4"])
})

export const uploadSubtitle = multer({
    storage: subtitleStorage,
    //fileFilter: fileFilter(["text/vtt"])
})

export const uploadImage = multer({
    storage: imageStorage,
    //fileFilter: fileFilter(["image/jpeg", "image/png"])
})