import * as z from "zod";

const ArtistaPhotoUrlSchema = z.union([
    z.url().max(2048),
    z.string().regex(/^\/uploads\/images\/[^/]+$/).max(2048)
]);

export const QueryArtistaSchema = z.object({
    nome: z.string(),
    skip: z.coerce.number().int().min(0).default(0),
    limit: z.coerce.number().int().min(1).default(100)
}).partial()
export const CreateArtistaSchema = z.object({
    nome: z.string().min(1).max(100),
    nascimento: z.iso.date().refine(
        (date) => date <= new Date().toISOString().slice(0, 10),
        { message: "A data de nascimento não pode estar no futuro" }
    ),
    nacionalidade: z.string().min(3).max(3),
    url_foto: ArtistaPhotoUrlSchema.nullable().default(null)
})
export const UpdateArtistaSchema = CreateArtistaSchema.partial();
export const ResponseArtistaSchema = CreateArtistaSchema.extend({
    id: z.coerce.number().int()
})
export type CreateArtistaDTO = z.infer<typeof CreateArtistaSchema>;
export type UpdateArtistaDTO = z.infer<typeof UpdateArtistaSchema>;