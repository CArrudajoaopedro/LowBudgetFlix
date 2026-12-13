import * as z from "zod";

export const QueryCategoriaSchema = z.object({
    nome: z.string(),
    skip: z.coerce.number().int().min(0).default(0),
    limit: z.coerce.number().int().min(1).default(100)
}).partial();
export const CreateCategoriaSchema = z.object({
    nome: z.string().min(1).max(100)
});
export const UpdateCategoriaSchema = CreateCategoriaSchema;
export const ResponseCategoriaSchema = z.object({
    id: z.coerce.number().int(),
    nome: z.string()
});
export const QueryConteudosCategoriaSchema = z.object({
    titulo: z.string().min(1).max(200).optional(),
    skip: z.coerce.number().int().min(0).default(0),
    limit: z.coerce.number().int().min(1).max(1000).default(100)
});
export type CreateCategoriaDTO = z.infer<typeof CreateCategoriaSchema>;
export type UpdateCategoriaDTO = z.infer<typeof UpdateCategoriaSchema>;