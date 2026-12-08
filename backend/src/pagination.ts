export function getPaginationMetadata(skip: number, limit: number, total: number)
{
    return {
        paginaAtual: skip + 1,
        totalPaginas: Math.ceil(total / limit)
    };
}
