import * as z from "zod"

export const QueryConteudoSchema = z.object({
    titulo: z.string().min(1).max(200),
    sinopse: z.string().min(1).max(1000),
    tipo: z.enum(["filme", "serie"]),
    lancamentoInicial: z.iso.date(),
    lancamentoFinal: z.iso.date(),
    duracaoMinima: z.int(),
    duracaoMaxima: z.int(),
    skip: z.coerce.number().int().min(0).default(0),
    limit: z.coerce.number().int().min(1).max(1000).default(100)
}).partial();

export const CreateConteudoSchema = z.object({
    titulo: z.string().min(1).max(200),
    sinopse: z.string().min(1).max(1000),
    tipo: z.enum(["filme", "serie"]),
    lancamento: z.iso.date(),
    duracao: z.int().nullable()
});

export const UpdateConteudoSchema = CreateConteudoSchema.omit({ tipo: true }).partial().strict().refine(
    ({titulo, sinopse, lancamento, duracao}) =>
        titulo !== undefined || sinopse !== undefined || lancamento !== undefined || duracao !== undefined,
    { message: "One of the fields must be defined" }
);

export const ConteudoResponseSchema = z.object({
    id: z.int(),
    titulo: z.string(),
    sinopse: z.string(),
    tipo: z.enum(["filme", "serie"]),
    lancamento: z.iso.date(),
    duracao: z.int().nullable(),
    criado_em: z.date(),
    url_thumbnail: z.string().nullable().optional()
})

export const ConteudoComThumbnailResponseSchema = ConteudoResponseSchema.extend({
    url_thumbnail: z.string().nullable()
})

export const QueryCategoriasConteudoSchema = z.object({
    skip: z.coerce.number().int().min(0).default(0),
    limit: z.coerce.number().int().min(1).max(1000).default(100)
})

export const InsertCategoriaConteudoSchema = z.object({
    id_categoria: z.coerce.number().int()
});

export const RemoveCategoriaConteudoSchema = InsertCategoriaConteudoSchema;

export const IdSchema = z.object({
    id: z.coerce.number().int()
});

export type QueryConteudoDTO = z.infer<typeof QueryConteudoSchema>;
export type CreateConteudoDTO = z.infer<typeof CreateConteudoSchema>;
export type UpdateConteudoDTO = z.infer<typeof UpdateConteudoSchema>;