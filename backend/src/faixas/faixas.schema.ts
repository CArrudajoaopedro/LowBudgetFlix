import * as z from "zod";
const zResolucaoVideo = z.enum(['240p', '360p', '480p', '720p', '1080p', '1440p', '2160p', '4320p']);
const zTipoFaixa = z.enum(['audio', 'legenda', 'thumbnail', 'video']);
const zUrlFaixa = z.string().min(1).max(2048);
const zLinguagem = z.string().min(1).max(35);
const CreateFaixaSchema = z.object({
    url_faixa: zUrlFaixa
});
const CreateFaixaSchemaLinguagem = CreateFaixaSchema.extend({
    linguagem: zLinguagem
});
export const CreateAudioSchema = CreateFaixaSchemaLinguagem.extend({
    flag_original: z.boolean()
});
export const CreateLegendaSchema = CreateFaixaSchemaLinguagem;
export const CreateVideoSchema = CreateFaixaSchema.extend({
    resolucao: zResolucaoVideo
})
export const CreateThumbnailSchema = CreateFaixaSchema;
export const UpdateFaixaSchema = z.object({
    url_faixa: zUrlFaixa,
    linguagem: zLinguagem,
    flag_original: z.boolean(),
    resolucao: zResolucaoVideo
}).partial().strict();
export const UploadVideoBodySchema = z.object({
    linguagem: z.string().min(2, "Idioma obrigatório (ex: pt-BR, en-US)").default("pt-BR"),
    resolucao: zResolucaoVideo
});
export const UploadLegendaBodySchema = z.object({
    linguagem: z.string().min(2, "Idioma obrigatório (ex: pt-BR, en-US)").default("pt-BR"),
});
export const ArquivoVideoSchema = z.object({
    fieldname: z.string(),
    originalname: z.string(),
    mimetype: z.enum(["video/mp4", "video/webm", "video/x-matroska"], {
        error: () => ({ message: "Formato inválido. Envie MP4, WebM ou MKV." }),
    }),
    size: z.number(),
    filename: z.string(),
    path: z.string()
});
export const ArquivoLegendaSchema = z.object({
    fieldname: z.string(),
    originalname: z.string().regex(/\.(vtt|srt)$/i, {
        error: () => ({ message: "Formato inválido. Envie VTT ou SRT." }),
    }),
    mimetype: z.enum(["text/vtt", "application/x-subrip", "application/x-srt", "application/srt", "application/octet-stream", "text/plain", "text/x-srt", "text/x-subrip"], {
        error: () => ({ message: "Formato inválido. Envie VTT ou SRT." }),
    }),
    size: z.number(),
    filename: z.string(),
    path: z.string()
});
export const ArquivoImagemSchema = z.object({
    mimetype: z.enum(["image/jpeg", "image/png", "image/webp"], {
    error: () => ({ message: "Envie apenas JPG, PNG ou WebP." }),
    }),
    size: z.number().max(5 * 1024 * 1024, "A imagem não pode ultrapassar 5 MB"),
    filename: z.string(),
    path: z.string()
});
export const BaseFaixaShortSchema = z.object({
    id: z.coerce.number().int(),
    tipo: zTipoFaixa,
    linguagem: zLinguagem.nullable(),
    flag_original: z.boolean().nullable(),
    resolucao: zResolucaoVideo.nullable()
});
export const ShortResponseFaixaFilmeSchema = BaseFaixaShortSchema.extend({
    url_faixa: zUrlFaixa,
    id_conteudo: z.coerce.number().int()
})
export const ShortResponseFaixaEpisodioSchema = BaseFaixaShortSchema.extend({
    url_faixa: zUrlFaixa,
    id_episodio: z.coerce.number().int()
})
export const FullResponseFaixaSchema = BaseFaixaShortSchema.extend({
    url_faixa: zUrlFaixa,
    id_conteudo: z.coerce.number().int().nullable(),
    id_episodio: z.coerce.number().int().nullable()
})
export const QueryFaixaSchema = BaseFaixaShortSchema.extend({}).partial();
const ByteRangeSchema = z.string().regex(/^bytes=\d+-\d*$/).transform((range, ctx) => {
    const [, startValue, endValue] = range.match(/^bytes=(\d+)-(\d*)$/)!;
    const start = Number(startValue);
    const end = endValue ? Number(endValue) : null;
    if (!Number.isSafeInteger(start) || (end !== null && (!Number.isSafeInteger(end) || end < start)))
    {
        ctx.addIssue({ code: "custom", message: "Intervalo de bytes inválido." });
        return z.NEVER;
    }
    return { start, end };
});
export const PlayFaixaHeadersSchema = z.object({
    range: ByteRangeSchema.optional()
});
export type CreateAudioDTO = z.infer<typeof CreateAudioSchema>;
export type CreateVideoDTO = z.infer<typeof CreateVideoSchema>;
export type CreateLegendaDTO = z.infer<typeof CreateLegendaSchema>;
export type CreateThumbnailDTO = z.infer<typeof CreateThumbnailSchema>;
export type UpdateFaixaDTO = z.infer<typeof UpdateFaixaSchema>;
export type QueryFaixaDTO = z.infer<typeof QueryFaixaSchema>;