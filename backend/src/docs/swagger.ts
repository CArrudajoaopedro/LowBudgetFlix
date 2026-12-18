import swaggerJSDoc from 'swagger-jsdoc';

function errorResponse(
    description: string,
    examples: Record<string, { summary: string; code: string; message: string }>,
) {
    return {
        description,
        content: {
            'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
                examples: Object.fromEntries(
                    Object.entries(examples).map(([name, example]) => [
                        name,
                        {
                            summary: example.summary,
                            value: {
                                error: {
                                    code: example.code,
                                    message: example.message,
                                },
                            },
                        },
                    ]),
                ),
            },
        },
    };
}

function validationResponse(
    description: string,
    examples: Record<string, { summary: string; value: Record<string, unknown> }>,
) {
    return {
        description,
        content: {
            'application/json': {
                schema: { $ref: '#/components/schemas/ValidationError' },
                examples: Object.fromEntries(
                    Object.entries(examples).map(([name, example]) => [
                        name,
                        {
                            summary: example.summary,
                            value: example.value,
                        },
                    ]),
                ),
            },
        },
    };
}

const internalServerError = {
    internalServerError: {
        summary: 'Erro interno do servidor',
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Ocorreu um erro inesperado no servidor.',
    },
};

const options: swaggerJSDoc.Options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'LowBudgetFlix API',
            version: '1.0.0',
            description: 'Documentação da API de streaming LowBudgetFlix',
        },
        servers: [
            {
                url: 'http://localhost:3000',
                description: 'Servidor Local',
            },
        ],
        tags: [
            { name: 'Autenticação', description: 'Autenticação e emissão de tokens.' },
            { name: 'Usuários', description: 'Cadastro e gerenciamento de usuários.' },
            { name: 'Conteúdos', description: 'Filmes, séries e suas categorias.' },
            { name: 'Episódios', description: 'Episódios de séries e seus manifestos de reprodução.' },
            { name: 'Faixas', description: 'Vídeos, legendas e thumbnails.' },
            { name: 'Categorias', description: 'Categorias e conteúdos associados.' },
            { name: 'Artistas', description: 'Cadastro e consulta de artistas.' },
            { name: 'Créditos', description: 'Participações de artistas em conteúdos.' },
            { name: 'Avaliações', description: 'Avaliações de conteúdos.' },
            { name: 'Histórico', description: 'Progresso de reprodução dos usuários.' },
        ],
        paths: {
            '/api/auth/login': {
                post: {
                    tags: ['Autenticação'],
                    summary: 'Autenticar usuário',
                    description: 'Valida as credenciais e retorna um token JWT válido por 2 horas.',
                    operationId: 'login',
                    requestBody: {
                        required: true,
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/UsuarioLogin' },
                            },
                        },
                    },
                    responses: {
                        '200': {
                            description: 'Autenticação realizada com sucesso.',
                            content: {
                                'application/json': {
                                    schema: { $ref: '#/components/schemas/TokenResponse' },
                                },
                            },
                        },
                        '400': {
                            ...validationResponse('Corpo da requisição inválido.', {
                                invalidEmail: {
                                    summary: 'Email inválido',
                                    value: {
                                        errors: {
                                            email: [{
                                                origin: 'string',
                                                code: 'invalid_format',
                                                format: 'email',
                                                pattern: "/^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}$/",
                                                path: ['email'],
                                                message: 'Invalid email address',
                                            }],
                                        },
                                    },
                                },
                            }),
                        },
                        '401': {
                            ...errorResponse('Email ou senha incorretos.', {
                                invalidCredentials: {
                                    summary: 'Credenciais inválidas',
                                    code: 'UNAUTHORIZED',
                                    message: 'Email ou senha incorretos.',
                                },
                            }),
                        },
                        '500': {
                            ...errorResponse('Erro inesperado no servidor.', internalServerError),
                        },
                    },
                },
            },
            '/api/usuarios/comum': {
                post: {
                    tags: ['Usuários'],
                    summary: 'Cadastrar usuário comum',
                    operationId: 'createComum',
                    requestBody: {
                        required: true,
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/CreateUsuario' },
                            },
                        },
                    },
                    responses: {
                        '201': {
                            description: 'Usuário criado.',
                            content: {
                                'application/json': {
                                    schema: { $ref: '#/components/schemas/UsuarioResponse' },
                                },
                            },
                        },
                        '400': {
                            ...validationResponse('Corpo da requisição inválido.', {
                                invalidName: {
                                    summary: 'Nome vazio',
                                    value: {
                                        errors: {
                                            nome: [{
                                                origin: 'string',
                                                code: 'too_small',
                                                minimum: 1,
                                                inclusive: true,
                                                path: ['nome'],
                                                message: 'Too small: expected string to have >=1 characters',
                                            }],
                                        },
                                    },
                                },
                            }),
                        },
                        '422': {
                            ...errorResponse('Já existe um usuário com esse email.', {
                                duplicateEmail: {
                                    summary: 'Email já cadastrado',
                                    code: 'UNPROCESSABLE_ENTITY',
                                    message: 'Já existe um usuário com esse email.',
                                },
                            }),
                        },
                        '500': {
                            ...errorResponse('Erro inesperado no servidor.', internalServerError),
                        },
                    },
                },
            },
            '/api/usuarios/admin': {
                post: {
                    tags: ['Usuários'],
                    summary: 'Cadastrar administrador',
                    description: 'Cria um usuário com privilégios de administrador. Requer autenticação de administrador.',
                    operationId: 'createAdmin',
                    security: [{ bearerAuth: [] }],
                    requestBody: {
                        required: true,
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/CreateUsuario' },
                            },
                        },
                    },
                    responses: {
                        '201': {
                            description: 'Administrador criado.',
                            content: {
                                'application/json': {
                                    schema: { $ref: '#/components/schemas/UsuarioResponse' },
                                },
                            },
                        },
                        '400': {
                            ...validationResponse('Corpo da requisição inválido.', {
                                invalidName: {
                                    summary: 'Nome vazio',
                                    value: {
                                        errors: {
                                            nome: [{
                                                origin: 'string',
                                                code: 'too_small',
                                                minimum: 1,
                                                inclusive: true,
                                                path: ['nome'],
                                                message: 'Too small: expected string to have >=1 characters',
                                            }],
                                        },
                                    },
                                },
                            }),
                        },
                        '401': {
                            ...errorResponse('Autenticação ausente ou token inválido/expirado.', {
                                invalidToken: {
                                    summary: 'Token inválido ou expirado',
                                    code: 'UNAUTHORIZED',
                                    message: 'Token inválido ou expirado.',
                                },
                            }),
                        },
                        '403': {
                            ...errorResponse('O usuário autenticado não é administrador.', {
                                adminRequired: {
                                    summary: 'Acesso restrito a administradores',
                                    code: 'FORBIDDEN',
                                    message: 'Requer privilégios de administrador.',
                                },
                            }),
                        },
                        '422': {
                            ...errorResponse('Já existe um usuário com esse email.', {
                                duplicateEmail: {
                                    summary: 'Email já cadastrado',
                                    code: 'UNPROCESSABLE_ENTITY',
                                    message: 'Já existe um usuário com esse email.',
                                },
                            }),
                        },
                        '500': {
                            ...errorResponse('Erro inesperado no servidor.', internalServerError),
                        },
                    },
                },
            },
            '/api/usuarios': {
                get: {
                    tags: ['Usuários'],
                    summary: 'Listar usuários',
                    description: 'Retorna todos os usuários. Requer autenticação de administrador.',
                    operationId: 'getAllUsuarios',
                    security: [{ bearerAuth: [] }],
                    responses: {
                        '200': {
                            description: 'Lista de usuários.',
                            content: {
                                'application/json': {
                                    schema: {
                                        type: 'array',
                                        items: { $ref: '#/components/schemas/UsuarioResponse' },
                                    },
                                },
                            },
                        },
                        '401': {
                            ...errorResponse('Autenticação ausente ou token inválido/expirado.', {
                                invalidToken: {
                                    summary: 'Token inválido ou expirado',
                                    code: 'UNAUTHORIZED',
                                    message: 'Token inválido ou expirado.',
                                },
                            }),
                        },
                        '403': {
                            ...errorResponse('O usuário autenticado não é administrador.', {
                                adminRequired: {
                                    summary: 'Acesso restrito a administradores',
                                    code: 'FORBIDDEN',
                                    message: 'Requer privilégios de administrador.',
                                },
                            }),
                        },
                        '500': {
                            ...errorResponse('Erro inesperado no servidor.', internalServerError),
                        },
                    },
                },
            },
            '/api/usuarios/me': {
                get: {
                    tags: ['Usuários'],
                    summary: 'Consultar usuário autenticado',
                    operationId: 'getMe',
                    security: [{ bearerAuth: [] }],
                    responses: {
                        '200': {
                            description: 'Dados do usuário autenticado.',
                            content: {
                                'application/json': {
                                    schema: { $ref: '#/components/schemas/UsuarioResponse' },
                                },
                            },
                        },
                        '401': {
                            ...errorResponse('Autenticação ausente ou token inválido/expirado.', {
                                invalidToken: {
                                    summary: 'Token inválido ou expirado',
                                    code: 'UNAUTHORIZED',
                                    message: 'Token inválido ou expirado.',
                                },
                            }),
                        },
                        '404': {
                            ...errorResponse('Usuário do token não encontrado.', {
                                userNotFound: {
                                    summary: 'Usuário não encontrado',
                                    code: 'NOT_FOUND',
                                    message: 'Usuário não encontrado.',
                                },
                            }),
                        },
                        '500': {
                            ...errorResponse('Erro inesperado no servidor.', internalServerError),
                        },
                    },
                },
                patch: {
                    tags: ['Usuários'],
                    summary: 'Atualizar nome do usuário autenticado',
                    operationId: 'updateUsuario',
                    security: [{ bearerAuth: [] }],
                    requestBody: {
                        required: true,
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/UpdateNomeUsuario' },
                            },
                        },
                    },
                    responses: {
                        '200': {
                            description: 'Nome atualizado.',
                            content: {
                                'application/json': {
                                    schema: { $ref: '#/components/schemas/UsuarioResponse' },
                                },
                            },
                        },
                        '400': {
                            ...validationResponse('Corpo da requisição inválido.', {
                                invalidName: {
                                    summary: 'Nome vazio',
                                    value: {
                                        errors: {
                                            nome: [{
                                                origin: 'string',
                                                code: 'too_small',
                                                minimum: 1,
                                                inclusive: true,
                                                path: ['nome'],
                                                message: 'Too small: expected string to have >=1 characters',
                                            }],
                                        },
                                    },
                                },
                            }),
                        },
                        '401': {
                            ...errorResponse('Autenticação ausente ou token inválido/expirado.', {
                                invalidToken: {
                                    summary: 'Token inválido ou expirado',
                                    code: 'UNAUTHORIZED',
                                    message: 'Token inválido ou expirado.',
                                },
                            }),
                        },
                        '404': {
                            ...errorResponse('Usuário do token não encontrado.', {
                                userNotFound: {
                                    summary: 'Usuário não encontrado',
                                    code: 'NOT_FOUND',
                                    message: 'Usuário não encontrado.',
                                },
                            }),
                        },
                        '500': {
                            ...errorResponse('Erro inesperado no servidor.', internalServerError),
                        },
                    },
                },
            },
            '/api/usuarios/{id}': {
                get: {
                    tags: ['Usuários'],
                    summary: 'Consultar usuário por ID',
                    description: 'O ID do caminho é usado como identificador do crédito a remover. Requer autenticação de administrador.',
                    operationId: 'getUsuarioById',
                    security: [{ bearerAuth: [] }],
                    parameters: [
                        {
                            name: 'id',
                            in: 'path',
                            required: true,
                            description: 'ID inteiro do usuário.',
                            schema: { type: 'integer', minimum: 1 },
                        },
                    ],
                    responses: {
                        '200': {
                            description: 'Usuário encontrado.',
                            content: {
                                'application/json': {
                                    schema: { $ref: '#/components/schemas/UsuarioResponse' },
                                },
                            },
                        },
                        '400': {
                            ...validationResponse('ID inválido.', {
                                invalidId: {
                                    summary: 'ID não numérico',
                                    value: {},
                                },
                            }),
                        },
                        '401': {
                            ...errorResponse('Autenticação ausente ou token inválido/expirado.', {
                                invalidToken: {
                                    summary: 'Token inválido ou expirado',
                                    code: 'UNAUTHORIZED',
                                    message: 'Token inválido ou expirado.',
                                },
                            }),
                        },
                        '403': {
                            ...errorResponse('O usuário autenticado não é administrador.', {
                                adminRequired: {
                                    summary: 'Acesso restrito a administradores',
                                    code: 'FORBIDDEN',
                                    message: 'Requer privilégios de administrador.',
                                },
                            }),
                        },
                        '404': {
                            ...errorResponse('Usuário não encontrado.', {
                                userNotFound: {
                                    summary: 'Usuário não encontrado',
                                    code: 'NOT_FOUND',
                                    message: 'Usuário não encontrado.',
                                },
                            }),
                        },
                        '500': {
                            ...errorResponse('Erro inesperado no servidor.', internalServerError),
                        },
                    },
                },
                delete: {
                    tags: ['Usuários'],
                    summary: 'Remover usuário',
                    description: 'Requer autenticação de administrador. Administradores não podem ser removidos.',
                    operationId: 'removeUsuario',
                    security: [{ bearerAuth: [] }],
                    parameters: [
                        {
                            name: 'id',
                            in: 'path',
                            required: true,
                            description: 'ID inteiro do usuário.',
                            schema: { type: 'integer', minimum: 1 },
                        },
                    ],
                    responses: {
                        '204': { description: 'Usuário removido.' },
                        '400': {
                            ...validationResponse('ID inválido.', {
                                invalidId: {
                                    summary: 'ID não numérico',
                                    value: {},
                                },
                            }),
                        },
                        '401': {
                            ...errorResponse('Autenticação ausente ou token inválido/expirado.', {
                                invalidToken: {
                                    summary: 'Token inválido ou expirado',
                                    code: 'UNAUTHORIZED',
                                    message: 'Token inválido ou expirado.',
                                },
                            }),
                        },
                        '403': {
                            ...errorResponse(
                                'Usuário autenticado sem privilégios de administrador ou tentativa de remover um administrador.',
                                {
                                    adminRequired: {
                                        summary: 'Acesso restrito a administradores',
                                        code: 'FORBIDDEN',
                                        message: 'Requer privilégios de administrador.',
                                    },
                                    adminCannotBeRemoved: {
                                        summary: 'Não é permitido remover um administrador',
                                        code: 'FORBIDDEN',
                                        message: 'Não é possível deletar usuário administrador.',
                                    },
                                },
                            ),
                        },
                        '404': {
                            ...errorResponse('Usuário não encontrado.', {
                                userNotFound: {
                                    summary: 'Usuário não encontrado',
                                    code: 'NOT_FOUND',
                                    message: 'Usuário não encontrado.',
                                },
                            }),
                        },
                        '500': {
                            ...errorResponse('Erro inesperado no servidor.', internalServerError),
                        },
                    },
                },
            },
            '/api/usuarios/me/senha': {
                put: {
                    tags: ['Usuários'],
                    summary: 'Alterar senha do usuário autenticado',
                    operationId: 'updateUsuarioSenha',
                    security: [{ bearerAuth: [] }],
                    requestBody: {
                        required: true,
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/UpdateSenhaUsuario' },
                            },
                        },
                    },
                    responses: {
                        '200': {
                            description: 'Senha atualizada. A resposta contém somente os dados públicos do usuário.',
                            content: {
                                'application/json': {
                                    schema: { $ref: '#/components/schemas/UsuarioResponse' },
                                },
                            },
                        },
                        '400': {
                            ...validationResponse('Corpo da requisição inválido.', {
                                weakPassword: {
                                    summary: 'Nova senha menor que 8 caracteres',
                                    value: {
                                        errors: {
                                            senhaNova: [{
                                                origin: 'string',
                                                code: 'too_small',
                                                minimum: 8,
                                                inclusive: true,
                                                path: ['senhaNova'],
                                                message: 'Too small: expected string to have >=8 characters',
                                            }],
                                        },
                                    },
                                },
                            }),
                        },
                        '401': {
                            ...errorResponse(
                                'Autenticação ausente, token inválido/expirado ou senha antiga incorreta.',
                                {
                                    invalidToken: {
                                        summary: 'Token inválido ou expirado',
                                        code: 'UNAUTHORIZED',
                                        message: 'Token inválido ou expirado.',
                                    },
                                    wrongCurrentPassword: {
                                        summary: 'Senha antiga incorreta',
                                        code: 'UNAUTHORIZED',
                                        message: 'Senha incorreta.',
                                    },
                                },
                            ),
                        },
                        '404': {
                            ...errorResponse('Usuário do token não encontrado.', {
                                userNotFound: {
                                    summary: 'Usuário não encontrado',
                                    code: 'NOT_FOUND',
                                    message: 'Usuário não encontrado.',
                                },
                            }),
                        },
                        '500': {
                            ...errorResponse('Erro inesperado no servidor.', internalServerError),
                        },
                    },
                },
            },
            '/api/conteudos': {
                get: {
                    tags: ['Conteúdos'],
                    summary: 'Listar conteúdos',
                    description: 'Retorna conteúdos paginados. Todos os filtros são opcionais.',
                    operationId: 'getConteudos',
                    security: [{ bearerAuth: [] }],
                    parameters: [
                        { name: 'titulo', in: 'query', schema: { type: 'string', minLength: 1, maxLength: 200 } },
                        { name: 'sinopse', in: 'query', schema: { type: 'string', minLength: 1, maxLength: 1000 } },
                        { name: 'tipo', in: 'query', schema: { type: 'string', enum: ['filme', 'serie'] } },
                        { name: 'lancamentoInicial', in: 'query', description: 'Data inicial do lançamento.', schema: { type: 'string', format: 'date-time' } },
                        { name: 'lancamentoFinal', in: 'query', description: 'Data final do lançamento.', schema: { type: 'string', format: 'date-time' } },
                        { name: 'duracaoMinima', in: 'query', schema: { type: 'integer' } },
                        { name: 'duracaoMaxima', in: 'query', schema: { type: 'integer' } },
                        { name: 'skip', in: 'query', schema: { type: 'integer', minimum: 0, default: 0 } },
                        { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 1000, default: 100 } },
                    ],
                    responses: {
                        '200': {
                            description: 'Conteúdos encontrados e metadados da paginação.',
                            content: { 'application/json': { schema: { $ref: '#/components/schemas/PagedConteudos' } } },
                        },
                        '400': { ...validationResponse('Filtros inválidos.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                post: {
                    tags: ['Conteúdos'],
                    summary: 'Cadastrar conteúdo',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'createConteudo',
                    security: [{ bearerAuth: [] }],
                    requestBody: {
                        required: true,
                        content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateConteudo' } } },
                    },
                    responses: {
                        '201': {
                            description: 'Conteúdo criado.',
                            content: { 'application/json': { schema: { $ref: '#/components/schemas/Conteudo' } } },
                        },
                        '400': { ...validationResponse('Corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/conteudos/{id}': {
                get: {
                    tags: ['Conteúdos'],
                    summary: 'Consultar conteúdo por ID',
                    operationId: 'getConteudoById',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '200': { description: 'Conteúdo encontrado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Conteudo' } } } },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '404': { ...errorResponse('Conteúdo não encontrado.', { notFound: { summary: 'Conteúdo não encontrado', code: 'NOT_FOUND', message: 'Conteúdo não encontrado' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                patch: {
                    tags: ['Conteúdos'],
                    summary: 'Atualizar conteúdo',
                    description: 'Requer autenticação de administrador. Informe pelo menos um campo.',
                    operationId: 'updateConteudo',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: {
                        required: true,
                        content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateConteudo' } } },
                    },
                    responses: {
                        '200': { description: 'Conteúdo atualizado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Conteudo' } } } },
                        '400': { ...validationResponse('ID ou corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Conteúdo não encontrado.', { notFound: { summary: 'Conteúdo não encontrado', code: 'NOT_FOUND', message: 'Conteudo não encontrado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                delete: {
                    tags: ['Conteúdos'],
                    summary: 'Remover conteúdo',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'removeConteudo',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '204': { description: 'Conteúdo removido.' },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Conteúdo não encontrado.', { notFound: { summary: 'Conteúdo não encontrado', code: 'NOT_FOUND', message: 'Conteudo não encontrado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/conteudos/{id}/assistir': {
                get: {
                    tags: ['Conteúdos'],
                    summary: 'Obter manifesto de reprodução de filme',
                    description: 'Retorna dados do filme, progresso atual do usuário e faixas agrupadas por tipo.',
                    operationId: 'getManifestoFilme',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '200': { description: 'Manifesto do filme.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ManifestoFilme' } } } },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '404': { ...errorResponse('Filme não encontrado.', { notFound: { summary: 'Filme não encontrado', code: 'NOT_FOUND', message: 'Filme não encontrado' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/conteudos/{id}/categorias': {
                get: {
                    tags: ['Conteúdos'],
                    summary: 'Listar categorias do conteúdo',
                    operationId: 'getCategoriasConteudo',
                    security: [{ bearerAuth: [] }],
                    parameters: [
                        { $ref: '#/components/parameters/Id' },
                        { name: 'skip', in: 'query', schema: { type: 'integer', minimum: 0, default: 0 } },
                        { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 1000, default: 100 } },
                    ],
                    responses: {
                        '200': { description: 'Categorias associadas e metadados da paginação.', content: { 'application/json': { schema: { $ref: '#/components/schemas/PagedCategoriasConteudo' } } } },
                        '400': { ...validationResponse('ID ou parâmetros inválidos.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                put: {
                    tags: ['Conteúdos'],
                    summary: 'Associar categoria ao conteúdo',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'insertCategoriaConteudo',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ConteudoCategoria' } } } },
                    responses: {
                        '204': { description: 'Categoria associada.' },
                        '400': { ...validationResponse('ID ou corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Conteúdo ou categoria não encontrado.', { notFound: { summary: 'Referência não encontrada', code: 'NOT_FOUND', message: 'Conteúdo ou categoria não encontrado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                delete: {
                    tags: ['Conteúdos'],
                    summary: 'Desassociar categoria do conteúdo',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'removeCategoriaConteudo',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ConteudoCategoria' } } } },
                    responses: {
                        '204': { description: 'Associação removida.' },
                        '400': { ...validationResponse('ID ou corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/episodios/serie/{id}': {
                get: {
                    tags: ['Episódios'],
                    summary: 'Listar episódios de uma série',
                    description: 'Os filtros de temporada e número são opcionais.',
                    operationId: 'getEpisodiosBySerie',
                    security: [{ bearerAuth: [] }],
                    parameters: [
                        { $ref: '#/components/parameters/Id' },
                        { name: 'temporada', in: 'query', schema: { type: 'integer', minimum: 1 } },
                        { name: 'numero', in: 'query', schema: { type: 'integer', minimum: 1 } },
                    ],
                    responses: {
                        '200': { description: 'Episódios da série.', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Episodio' } } } } },
                        '400': { ...validationResponse('ID ou filtros inválidos.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '404': { ...errorResponse('Série não encontrada.', { notFound: { summary: 'Série não encontrada', code: 'NOT_FOUND', message: 'Série não encontrada' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/episodios': {
                post: {
                    tags: ['Episódios'],
                    summary: 'Cadastrar episódio',
                    description: 'Requer autenticação de administrador. O conteúdo informado deve ser uma série.',
                    operationId: 'createEpisodio',
                    security: [{ bearerAuth: [] }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateEpisodio' } } } },
                    responses: {
                        '201': { description: 'Episódio criado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Episodio' } } } },
                        '400': { ...validationResponse('Corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Série não encontrada.', { notFound: { summary: 'Série não encontrada', code: 'NOT_FOUND', message: 'Série não encontrada' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/episodios/{id}': {
                get: {
                    tags: ['Episódios'],
                    summary: 'Consultar episódio por ID',
                    operationId: 'getEpisodioById',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '200': { description: 'Episódio encontrado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Episodio' } } } },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '404': { ...errorResponse('Episódio não encontrado.', { notFound: { summary: 'Episódio não encontrado', code: 'NOT_FOUND', message: 'Episódio não encontrado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                patch: {
                    tags: ['Episódios'],
                    summary: 'Atualizar episódio',
                    description: 'Requer autenticação de administrador. Informe pelo menos um campo.',
                    operationId: 'updateEpisodio',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateEpisodio' } } } },
                    responses: {
                        '200': { description: 'Episódio atualizado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Episodio' } } } },
                        '400': { ...validationResponse('ID ou corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Episódio ou série não encontrado.', { notFound: { summary: 'Referência não encontrada', code: 'NOT_FOUND', message: 'Série não encontrada' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                delete: {
                    tags: ['Episódios'],
                    summary: 'Remover episódio',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'removeEpisodio',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '204': { description: 'Episódio removido.' },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Episódio não encontrado.', { notFound: { summary: 'Episódio não encontrado', code: 'NOT_FOUND', message: 'Episódio não encontrado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/episodios/{id}/assistir': {
                get: {
                    tags: ['Episódios'],
                    summary: 'Obter manifesto de reprodução de episódio',
                    description: 'Retorna dados do episódio, progresso atual do usuário e faixas agrupadas por tipo.',
                    operationId: 'getManifestoEpisodio',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '200': { description: 'Manifesto do episódio.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ManifestoEpisodio' } } } },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '404': { ...errorResponse('Episódio não encontrado.', { notFound: { summary: 'Episódio não encontrado', code: 'NOT_FOUND', message: 'Episodio não encontrado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/categorias': {
                get: {
                    tags: ['Categorias'],
                    summary: 'Listar categorias',
                    description: 'Retorna categorias paginadas. O filtro por nome é opcional.',
                    operationId: 'getCategorias',
                    security: [{ bearerAuth: [] }],
                    parameters: [
                        { name: 'nome', in: 'query', schema: { type: 'string' } },
                        { name: 'skip', in: 'query', schema: { type: 'integer', minimum: 0, default: 0 } },
                        { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, default: 100 } },
                    ],
                    responses: {
                        '200': { description: 'Categorias e metadados da paginação.', content: { 'application/json': { schema: { $ref: '#/components/schemas/PagedCategorias' } } } },
                        '400': { ...validationResponse('Filtros inválidos.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                post: {
                    tags: ['Categorias'],
                    summary: 'Cadastrar categoria',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'createCategoria',
                    security: [{ bearerAuth: [] }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CategoriaInput' } } } },
                    responses: {
                        '201': { description: 'Categoria criada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Categoria' } } } },
                        '400': { ...validationResponse('Corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/categorias/{id}': {
                get: {
                    tags: ['Categorias'],
                    summary: 'Consultar categoria por ID',
                    operationId: 'getCategoriaById',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '200': { description: 'Categoria encontrada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Categoria' } } } },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '404': { ...errorResponse('Categoria não encontrada.', { notFound: { summary: 'Categoria não encontrada', code: 'NOT_FOUND', message: 'Categoria não encontrada' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                patch: {
                    tags: ['Categorias'],
                    summary: 'Atualizar categoria',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'updateCategoria',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CategoriaInput' } } } },
                    responses: {
                        '200': { description: 'Categoria atualizada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Categoria' } } } },
                        '400': { ...validationResponse('ID ou corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Categoria não encontrada.', { notFound: { summary: 'Categoria não encontrada', code: 'NOT_FOUND', message: 'Categoria não encontrada' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                delete: {
                    tags: ['Categorias'],
                    summary: 'Remover categoria',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'removeCategoria',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '204': { description: 'Categoria removida.' },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Categoria não encontrada.', { notFound: { summary: 'Categoria não encontrada', code: 'NOT_FOUND', message: 'Categoria não encontrada' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/categorias/{id}/conteudos': {
                get: {
                    tags: ['Categorias'],
                    summary: 'Listar conteúdos da categoria',
                    operationId: 'getConteudosCategoria',
                    security: [{ bearerAuth: [] }],
                    parameters: [
                        { $ref: '#/components/parameters/Id' },
                        { name: 'titulo', in: 'query', schema: { type: 'string', minLength: 1, maxLength: 200 } },
                        { name: 'skip', in: 'query', schema: { type: 'integer', minimum: 0, default: 0 } },
                        { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 1000, default: 100 } },
                    ],
                    responses: {
                        '200': { description: 'Conteúdos da categoria e metadados da paginação.', content: { 'application/json': { schema: { $ref: '#/components/schemas/PagedConteudosCategoria' } } } },
                        '400': { ...validationResponse('ID ou filtros inválidos.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/artistas': {
                get: {
                    tags: ['Artistas'],
                    summary: 'Listar artistas',
                    description: 'Retorna artistas paginados. O filtro por nome é opcional.',
                    operationId: 'getArtistas',
                    security: [{ bearerAuth: [] }],
                    parameters: [
                        { name: 'nome', in: 'query', schema: { type: 'string' } },
                        { name: 'skip', in: 'query', schema: { type: 'integer', minimum: 0, default: 0 } },
                        { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, default: 100 } },
                    ],
                    responses: {
                        '200': { description: 'Artistas e metadados da paginação.', content: { 'application/json': { schema: { $ref: '#/components/schemas/PagedArtistas' } } } },
                        '400': { ...validationResponse('Filtros inválidos.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                post: {
                    tags: ['Artistas'],
                    summary: 'Cadastrar artista',
                    description: 'Requer autenticação de administrador. Envie os dados como multipart/form-data; a foto é opcional.',
                    operationId: 'createArtista',
                    security: [{ bearerAuth: [] }],
                    requestBody: { required: true, content: { 'multipart/form-data': { schema: { $ref: '#/components/schemas/ArtistaInput' } } } },
                    responses: {
                        '201': { description: 'Artista criado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Artista' } } } },
                        '400': { description: 'Dados inválidos ou imagem em formato/tamanho não permitido.', content: { 'application/json': { schema: { $ref: '#/components/schemas/UploadError' } } } },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/artistas/{id}': {
                get: {
                    tags: ['Artistas'],
                    summary: 'Consultar artista por ID',
                    operationId: 'getArtistaById',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '200': { description: 'Artista encontrado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Artista' } } } },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '404': { ...errorResponse('Artista não encontrado.', { notFound: { summary: 'Artista não encontrado', code: 'NOT_FOUND', message: 'Artista não encontrado' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                patch: {
                    tags: ['Artistas'],
                    summary: 'Atualizar artista',
                    description: 'Requer autenticação de administrador. Envie os campos desejados como multipart/form-data.',
                    operationId: 'updateArtista',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'multipart/form-data': { schema: { $ref: '#/components/schemas/UpdateArtista' } } } },
                    responses: {
                        '200': { description: 'Artista atualizado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Artista' } } } },
                        '400': { description: 'ID, dados ou imagem inválidos.', content: { 'application/json': { schema: { $ref: '#/components/schemas/UploadError' } } } },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Artista não encontrado.', { notFound: { summary: 'Artista não encontrado', code: 'NOT_FOUND', message: 'Artista não encontrado' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                delete: {
                    tags: ['Artistas'],
                    summary: 'Remover artista',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'removeArtista',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '204': { description: 'Artista removido.' },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Artista não encontrado.', { notFound: { summary: 'Artista não encontrado', code: 'NOT_FOUND', message: 'Artista não encontrado' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/conteudos/{id}/creditos': {
                get: {
                    tags: ['Créditos'],
                    summary: 'Listar créditos do conteúdo',
                    operationId: 'getCreditosByConteudo',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '200': { description: 'Créditos agrupados por papel.', content: { 'application/json': { schema: { $ref: '#/components/schemas/CreditosConteudo' } } } },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                put: {
                    tags: ['Créditos'],
                    summary: 'Registrar crédito',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'upsertCredito',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CreditoInput' } } } },
                    responses: {
                        '200': { description: 'Crédito registrado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/CreditoResponse' } } } },
                        '400': { ...validationResponse('ID ou corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Artista ou conteúdo não encontrado.', { notFound: { summary: 'Referência não encontrada', code: 'NOT_FOUND', message: 'Artista ou conteúdo não encontrado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                delete: {
                    tags: ['Créditos'],
                    summary: 'Remover crédito pelo ID informado',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'removeCreditosByConteudo',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '204': { description: 'Créditos removidos.' },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/artistas/{id}/creditos': {
                get: {
                    tags: ['Créditos'],
                    summary: 'Listar participações do artista',
                    operationId: 'getCreditosByArtista',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '200': { description: 'Participações agrupadas por papel.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ParticipacoesArtista' } } } },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/creditos/{id}': {
                delete: {
                    tags: ['Créditos'],
                    summary: 'Remover crédito por ID',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'removeCredito',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '204': { description: 'Crédito removido.' },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/conteudos/{id}/avaliacoes': {
                get: {
                    tags: ['Avaliações'],
                    summary: 'Consultar estatísticas de avaliações',
                    description: 'Inclui a média, o total e, quando existir, a nota do usuário autenticado.',
                    operationId: 'getEstatisticasAvaliacoes',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '200': { description: 'Estatísticas de avaliação.', content: { 'application/json': { schema: { $ref: '#/components/schemas/EstatisticasAvaliacoes' } } } },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                put: {
                    tags: ['Avaliações'],
                    summary: 'Criar ou atualizar avaliação',
                    operationId: 'upsertAvaliacao',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AvaliacaoInput' } } } },
                    responses: {
                        '200': { description: 'Avaliação criada ou atualizada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/AvaliacaoResponse' } } } },
                        '400': { ...validationResponse('ID ou corpo da requisição inválido. A nota deve estar entre 1 e 5.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '404': { ...errorResponse('Usuário ou conteúdo não encontrado.', { notFound: { summary: 'Referência não encontrada', code: 'NOT_FOUND', message: 'Usuario ou conteúdo não encontrado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                delete: {
                    tags: ['Avaliações'],
                    summary: 'Remover avaliação do usuário autenticado',
                    operationId: 'removeAvaliacao',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '204': { description: 'Avaliação removida.' },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/conteudos/{id}/historico': {
                put: {
                    tags: ['Histórico'],
                    summary: 'Atualizar progresso de reprodução do conteúdo',
                    description: 'O ID deve identificar um filme.',
                    operationId: 'upsertHistoricoConteudo',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/HistoricoInput' } } } },
                    responses: {
                        '200': { description: 'Histórico atualizado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/HistoricoResponse' } } } },
                        '400': { ...validationResponse('ID ou corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '404': { ...errorResponse('Filme não encontrado.', { notFound: { summary: 'Filme não encontrado', code: 'NOT_FOUND', message: 'Filme não encontrado' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/episodios/{id}/historico': {
                put: {
                    tags: ['Histórico'],
                    summary: 'Atualizar progresso de reprodução do episódio',
                    operationId: 'upsertHistoricoEpisodio',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/HistoricoInput' } } } },
                    responses: {
                        '200': { description: 'Histórico atualizado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/HistoricoResponse' } } } },
                        '400': { ...validationResponse('ID ou corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '404': { ...errorResponse('Episódio não encontrado.', { notFound: { summary: 'Episódio não encontrado', code: 'NOT_FOUND', message: 'Episodio não encontrado.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/historico/{id}': {
                delete: {
                    tags: ['Histórico'],
                    summary: 'Remover registro de histórico',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'removeHistorico',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '204': { description: 'Registro removido.' },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Registro não encontrado.', { notFound: { summary: 'Registro não encontrado', code: 'NOT_FOUND', message: 'Faixa não encontrada' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/conteudos/{id}/faixas': {
                get: {
                    tags: ['Faixas'],
                    summary: 'Listar faixas do conteúdo',
                    description: 'Filtros opcionais: tipo, resolução, idioma e indicação de faixa original.',
                    operationId: 'getFaixasConteudo',
                    security: [{ bearerAuth: [] }],
                    parameters: [
                        { $ref: '#/components/parameters/Id' },
                        { $ref: '#/components/parameters/TipoFaixa' },
                        { $ref: '#/components/parameters/ResolucaoFaixa' },
                        { $ref: '#/components/parameters/LinguagemFaixa' },
                        { $ref: '#/components/parameters/FaixaOriginal' },
                    ],
                    responses: {
                        '200': { description: 'Faixas do conteúdo.', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/FaixaConteudo' } } } } },
                        '400': { ...validationResponse('ID ou filtros inválidos.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '404': { ...errorResponse('Faixa não encontrada.', { notFound: { summary: 'Faixa não encontrada', code: 'NOT_FOUND', message: 'Faixa não encontrada' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/episodios/{id}/faixas': {
                get: {
                    tags: ['Faixas'],
                    summary: 'Listar faixas do episódio',
                    description: 'Filtros opcionais: tipo, resolução, idioma e indicação de faixa original.',
                    operationId: 'getFaixasEpisodio',
                    security: [{ bearerAuth: [] }],
                    parameters: [
                        { $ref: '#/components/parameters/Id' },
                        { $ref: '#/components/parameters/TipoFaixa' },
                        { $ref: '#/components/parameters/ResolucaoFaixa' },
                        { $ref: '#/components/parameters/LinguagemFaixa' },
                        { $ref: '#/components/parameters/FaixaOriginal' },
                    ],
                    responses: {
                        '200': { description: 'Faixas do episódio.', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/FaixaEpisodio' } } } } },
                        '400': { ...validationResponse('ID ou filtros inválidos.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '404': { ...errorResponse('Faixa não encontrada.', { notFound: { summary: 'Faixa não encontrada', code: 'NOT_FOUND', message: 'Faixa não encontrada' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/faixas/{id}': {
                get: {
                    tags: ['Faixas'],
                    summary: 'Consultar faixa por ID',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'getFaixaById',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '200': { description: 'Faixa encontrada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Faixa' } } } },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Faixa não encontrada.', { notFound: { summary: 'Faixa não encontrada', code: 'NOT_FOUND', message: 'Faixa não encontrada' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                patch: {
                    tags: ['Faixas'],
                    summary: 'Atualizar faixa',
                    description: 'Requer autenticação de administrador. Informe os metadados que deseja atualizar.',
                    operationId: 'updateFaixa',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateFaixa' } } } },
                    responses: {
                        '200': { description: 'Faixa atualizada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Faixa' } } } },
                        '400': { ...validationResponse('ID ou corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Faixa não encontrada.', { notFound: { summary: 'Faixa não encontrada', code: 'NOT_FOUND', message: 'Faixa não encontrada' } }) },
                        '409': { ...errorResponse('Já existe uma faixa equivalente.', { conflict: { summary: 'Faixa duplicada', code: 'CONFLICT', message: 'Já existe uma faixa com os mesmos dados.' } }) },
                        '422': { ...errorResponse('Metadados incompatíveis com o tipo da faixa.', { invalidMedia: { summary: 'Metadados incompatíveis', code: 'UNPROCESSABLE_ENTITY', message: 'Metadados da faixa incompatíveis com seu tipo.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
                delete: {
                    tags: ['Faixas'],
                    summary: 'Remover faixa',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'removeFaixa',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '204': { description: 'Faixa removida.' },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Faixa não encontrada.', { notFound: { summary: 'Faixa não encontrada', code: 'NOT_FOUND', message: 'Faixa não encontrada' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/faixas/{id}/play': {
                get: {
                    tags: ['Faixas'],
                    summary: 'Reproduzir faixa de vídeo',
                    description: 'Retorna o vídeo em streaming. Aceita requisições HTTP Range e limita cada trecho parcial a 4 MiB.',
                    operationId: 'playFaixa',
                    security: [{ bearerAuth: [] }],
                    parameters: [
                        { $ref: '#/components/parameters/Id' },
                        { name: 'Range', in: 'header', description: 'Intervalo de bytes, por exemplo bytes=0-1048575. Se ausente, retorna o arquivo completo.', schema: { type: 'string', pattern: '^bytes=\\d+-\\d*$' } },
                    ],
                    responses: {
                        '200': { description: 'Arquivo de vídeo completo.', headers: { 'Accept-Ranges': { schema: { type: 'string', example: 'bytes' } }, 'Content-Length': { schema: { type: 'integer' } } }, content: { 'video/mp4': { schema: { type: 'string', format: 'binary' } }, 'video/webm': { schema: { type: 'string', format: 'binary' } }, 'video/x-matroska': { schema: { type: 'string', format: 'binary' } } } },
                        '206': { description: 'Trecho parcial do vídeo.', headers: { 'Accept-Ranges': { schema: { type: 'string', example: 'bytes' } }, 'Content-Range': { schema: { type: 'string', example: 'bytes 0-1048575/7340032' } }, 'Content-Length': { schema: { type: 'integer' } } }, content: { 'video/mp4': { schema: { type: 'string', format: 'binary' } }, 'video/webm': { schema: { type: 'string', format: 'binary' } }, 'video/x-matroska': { schema: { type: 'string', format: 'binary' } } } },
                        '400': { ...validationResponse('ID ou cabeçalho Range inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '404': { ...errorResponse('Vídeo ou arquivo não encontrado.', { notFound: { summary: 'Vídeo não encontrado', code: 'NOT_FOUND', message: 'Vídeo não encontrado' } }) },
                        '416': { ...errorResponse('Intervalo solicitado fora dos limites do arquivo.', { invalidRange: { summary: 'Intervalo não satisfazível', code: 'RANGE_NOT_SATISFIABLE', message: 'Parte solicitada fora dos limites do arquivo' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/faixas/{id}/track': {
                get: {
                    tags: ['Faixas'],
                    summary: 'Obter arquivo de legenda',
                    description: 'Retorna o arquivo VTT da faixa.',
                    operationId: 'getFaixaTrack',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    responses: {
                        '200': { description: 'Arquivo de legenda.', content: { 'text/vtt': { schema: { type: 'string' } } } },
                        '400': { ...validationResponse('ID inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '404': { ...errorResponse('Legenda ou arquivo não encontrado.', { notFound: { summary: 'Legenda não encontrada', code: 'NOT_FOUND', message: 'Legenda não encontrada' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/conteudos/{id}/faixas/video': {
                post: {
                    tags: ['Faixas'],
                    summary: 'Cadastrar faixa de vídeo por URL',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'createFaixaVideoConteudo',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/VideoFaixaInput' } } } },
                    responses: {
                        '201': { description: 'Faixa criada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Faixa' } } } },
                        '400': { ...validationResponse('ID ou corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Filme não encontrado.', { notFound: { summary: 'Filme não encontrado', code: 'NOT_FOUND', message: 'Filme não encontrado' } }) },
                        '409': { ...errorResponse('Já existe uma faixa equivalente.', { conflict: { summary: 'Faixa duplicada', code: 'CONFLICT', message: 'Já existe uma faixa com os mesmos dados.' } }) },
                        '422': { ...errorResponse('Metadados incompatíveis com o tipo da faixa.', { invalidMedia: { summary: 'Metadados incompatíveis', code: 'UNPROCESSABLE_ENTITY', message: 'Metadados da faixa incompatíveis com seu tipo.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/episodios/{id}/faixas/video': {
                post: {
                    tags: ['Faixas'],
                    summary: 'Cadastrar faixa de vídeo por URL',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'createFaixaVideoEpisodio',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/VideoFaixaInput' } } } },
                    responses: {
                        '201': { description: 'Faixa criada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Faixa' } } } },
                        '400': { ...validationResponse('ID ou corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Episódio não encontrado.', { notFound: { summary: 'Episódio não encontrado', code: 'NOT_FOUND', message: 'Episódio não encontrado' } }) },
                        '409': { ...errorResponse('Já existe uma faixa equivalente.', { conflict: { summary: 'Faixa duplicada', code: 'CONFLICT', message: 'Já existe uma faixa com os mesmos dados.' } }) },
                        '422': { ...errorResponse('Metadados incompatíveis com o tipo da faixa.', { invalidMedia: { summary: 'Metadados incompatíveis', code: 'UNPROCESSABLE_ENTITY', message: 'Metadados da faixa incompatíveis com seu tipo.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/conteudos/{id}/faixas/legenda': {
                post: {
                    tags: ['Faixas'],
                    summary: 'Cadastrar faixa de legenda por URL',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'createFaixaLegendaConteudo',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/LegendaFaixaInput' } } } },
                    responses: {
                        '201': { description: 'Faixa criada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Faixa' } } } },
                        '400': { ...validationResponse('ID ou corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Filme não encontrado.', { notFound: { summary: 'Filme não encontrado', code: 'NOT_FOUND', message: 'Filme não encontrado' } }) },
                        '409': { ...errorResponse('Já existe uma legenda para este idioma.', { conflict: { summary: 'Legenda duplicada', code: 'CONFLICT', message: 'Só é permitido uma legenda por idioma para um filme' } }) },
                        '422': { ...errorResponse('Metadados incompatíveis com o tipo da faixa.', { invalidMedia: { summary: 'Metadados incompatíveis', code: 'UNPROCESSABLE_ENTITY', message: 'Metadados da faixa incompatíveis com seu tipo.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/episodios/{id}/faixas/legenda': {
                post: {
                    tags: ['Faixas'],
                    summary: 'Cadastrar faixa de legenda por URL',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'createFaixaLegendaEpisodio',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/LegendaFaixaInput' } } } },
                    responses: {
                        '201': { description: 'Faixa criada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Faixa' } } } },
                        '400': { ...validationResponse('ID ou corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Episódio não encontrado.', { notFound: { summary: 'Episódio não encontrado', code: 'NOT_FOUND', message: 'Episódio não encontrado' } }) },
                        '409': { ...errorResponse('Já existe uma legenda para este idioma.', { conflict: { summary: 'Legenda duplicada', code: 'CONFLICT', message: 'Só é permitido uma legenda por idioma para um episódio' } }) },
                        '422': { ...errorResponse('Metadados incompatíveis com o tipo da faixa.', { invalidMedia: { summary: 'Metadados incompatíveis', code: 'UNPROCESSABLE_ENTITY', message: 'Metadados da faixa incompatíveis com seu tipo.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/conteudos/{id}/faixas/thumbnail': {
                post: {
                    tags: ['Faixas'],
                    summary: 'Cadastrar faixa de thumbnail por URL',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'createFaixaThumbnailConteudo',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ThumbnailFaixaInput' } } } },
                    responses: {
                        '201': { description: 'Faixa criada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Faixa' } } } },
                        '400': { ...validationResponse('ID ou corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '409': { ...errorResponse('Já existe uma thumbnail para este filme.', { conflict: { summary: 'Thumbnail duplicada', code: 'CONFLICT', message: 'Só é permitido uma thumbnail para um filme' } }) },
                        '422': { ...errorResponse('Metadados incompatíveis com o tipo da faixa.', { invalidMedia: { summary: 'Metadados incompatíveis', code: 'UNPROCESSABLE_ENTITY', message: 'Metadados da faixa incompatíveis com seu tipo.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/episodios/{id}/faixas/thumbnail': {
                post: {
                    tags: ['Faixas'],
                    summary: 'Cadastrar faixa de thumbnail por URL',
                    description: 'Requer autenticação de administrador.',
                    operationId: 'createFaixaThumbnailEpisodio',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ThumbnailFaixaInput' } } } },
                    responses: {
                        '201': { description: 'Faixa criada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Faixa' } } } },
                        '400': { ...validationResponse('ID ou corpo da requisição inválido.', {}) },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Episódio não encontrado.', { notFound: { summary: 'Episódio não encontrado', code: 'NOT_FOUND', message: 'Episódio não encontrado' } }) },
                        '409': { ...errorResponse('Já existe uma thumbnail para este episódio.', { conflict: { summary: 'Thumbnail duplicada', code: 'CONFLICT', message: 'Só é permitido uma thumbnail para um episódio' } }) },
                        '422': { ...errorResponse('Metadados incompatíveis com o tipo da faixa.', { invalidMedia: { summary: 'Metadados incompatíveis', code: 'UNPROCESSABLE_ENTITY', message: 'Metadados da faixa incompatíveis com seu tipo.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/conteudos/{id}/upload/faixas/video': {
                post: {
                    tags: ['Faixas'],
                    summary: 'Enviar vídeo para o conteúdo',
                    description: 'Requer autenticação de administrador. Envie multipart/form-data com o arquivo video. Formatos aceitos: MP4, WebM e MKV; limite de 10 GB.',
                    operationId: 'uploadVideoConteudo',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'multipart/form-data': { schema: { $ref: '#/components/schemas/UploadVideo' } } } },
                    responses: {
                        '201': { description: 'Faixa criada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Faixa' } } } },
                        '400': { description: 'Arquivo ausente ou dados de upload inválidos.', content: { 'application/json': { schema: { $ref: '#/components/schemas/UploadError' } } } },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Filme não encontrado.', { notFound: { summary: 'Filme não encontrado', code: 'NOT_FOUND', message: 'Filme não encontrado' } }) },
                        '409': { ...errorResponse('Já existe uma faixa equivalente.', { conflict: { summary: 'Faixa duplicada', code: 'CONFLICT', message: 'Já existe uma faixa com os mesmos dados.' } }) },
                        '422': { ...errorResponse('Metadados incompatíveis com o tipo da faixa.', { invalidMedia: { summary: 'Metadados incompatíveis', code: 'UNPROCESSABLE_ENTITY', message: 'Metadados da faixa incompatíveis com seu tipo.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/episodios/{id}/upload/faixas/video': {
                post: {
                    tags: ['Faixas'],
                    summary: 'Enviar vídeo para o episódio',
                    description: 'Requer autenticação de administrador. Envie multipart/form-data com o arquivo video. Formatos aceitos: MP4, WebM e MKV; limite de 10 GB.',
                    operationId: 'uploadVideoEpisodio',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'multipart/form-data': { schema: { $ref: '#/components/schemas/UploadVideo' } } } },
                    responses: {
                        '201': { description: 'Faixa criada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Faixa' } } } },
                        '400': { description: 'Arquivo ausente ou dados de upload inválidos.', content: { 'application/json': { schema: { $ref: '#/components/schemas/UploadError' } } } },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Episódio não encontrado.', { notFound: { summary: 'Episódio não encontrado', code: 'NOT_FOUND', message: 'Episódio não encontrado' } }) },
                        '409': { ...errorResponse('Já existe uma faixa equivalente.', { conflict: { summary: 'Faixa duplicada', code: 'CONFLICT', message: 'Já existe uma faixa com os mesmos dados.' } }) },
                        '422': { ...errorResponse('Metadados incompatíveis com o tipo da faixa.', { invalidMedia: { summary: 'Metadados incompatíveis', code: 'UNPROCESSABLE_ENTITY', message: 'Metadados da faixa incompatíveis com seu tipo.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/conteudos/{id}/upload/faixas/legenda': {
                post: {
                    tags: ['Faixas'],
                    summary: 'Enviar legenda para o conteúdo',
                    description: 'Requer autenticação de administrador. Envie multipart/form-data com o arquivo legenda. Formatos aceitos: VTT e SRT; arquivos SRT são convertidos para VTT.',
                    operationId: 'uploadLegendaConteudo',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'multipart/form-data': { schema: { $ref: '#/components/schemas/UploadLegenda' } } } },
                    responses: {
                        '201': { description: 'Faixa criada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Faixa' } } } },
                        '400': { description: 'Arquivo ausente ou dados de upload inválidos.', content: { 'application/json': { schema: { $ref: '#/components/schemas/UploadError' } } } },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Filme não encontrado.', { notFound: { summary: 'Filme não encontrado', code: 'NOT_FOUND', message: 'Filme não encontrado' } }) },
                        '409': { ...errorResponse('Já existe uma legenda para este idioma.', { conflict: { summary: 'Legenda duplicada', code: 'CONFLICT', message: 'Só é permitido uma legenda por idioma para um filme' } }) },
                        '422': { ...errorResponse('Metadados incompatíveis com o tipo da faixa.', { invalidMedia: { summary: 'Metadados incompatíveis', code: 'UNPROCESSABLE_ENTITY', message: 'Metadados da faixa incompatíveis com seu tipo.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/episodios/{id}/upload/faixas/legenda': {
                post: {
                    tags: ['Faixas'],
                    summary: 'Enviar legenda para o episódio',
                    description: 'Requer autenticação de administrador. Envie multipart/form-data com o arquivo legenda. Formatos aceitos: VTT e SRT; arquivos SRT são convertidos para VTT.',
                    operationId: 'uploadLegendaEpisodio',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'multipart/form-data': { schema: { $ref: '#/components/schemas/UploadLegenda' } } } },
                    responses: {
                        '201': { description: 'Faixa criada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Faixa' } } } },
                        '400': { description: 'Arquivo ausente ou dados de upload inválidos.', content: { 'application/json': { schema: { $ref: '#/components/schemas/UploadError' } } } },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Episódio não encontrado.', { notFound: { summary: 'Episódio não encontrado', code: 'NOT_FOUND', message: 'Episódio não encontrado' } }) },
                        '409': { ...errorResponse('Já existe uma legenda para este idioma.', { conflict: { summary: 'Legenda duplicada', code: 'CONFLICT', message: 'Só é permitido uma legenda por idioma para um episódio' } }) },
                        '422': { ...errorResponse('Metadados incompatíveis com o tipo da faixa.', { invalidMedia: { summary: 'Metadados incompatíveis', code: 'UNPROCESSABLE_ENTITY', message: 'Metadados da faixa incompatíveis com seu tipo.' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/conteudos/{id}/upload/faixas/thumbnail': {
                post: {
                    tags: ['Faixas'],
                    summary: 'Enviar thumbnail para o conteúdo',
                    description: 'Requer autenticação de administrador. Envie multipart/form-data com o arquivo thumbnail. Formatos aceitos: JPG, PNG e WebP; limite de 5 MB.',
                    operationId: 'uploadThumbnailConteudo',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'multipart/form-data': { schema: { $ref: '#/components/schemas/UploadThumbnail' } } } },
                    responses: {
                        '201': { description: 'Faixa criada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Faixa' } } } },
                        '400': { description: 'Arquivo ausente ou imagem inválida.', content: { 'application/json': { schema: { $ref: '#/components/schemas/UploadError' } } } },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '409': { ...errorResponse('Já existe uma thumbnail para este conteúdo.', { conflict: { summary: 'Thumbnail duplicada', code: 'CONFLICT', message: 'Só é permitido uma thumbnail para um filme' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
            '/api/episodios/{id}/upload/faixas/thumbnail': {
                post: {
                    tags: ['Faixas'],
                    summary: 'Enviar thumbnail para o episódio',
                    description: 'Requer autenticação de administrador. Envie multipart/form-data com o arquivo thumbnail. Formatos aceitos: JPG, PNG e WebP; limite de 5 MB.',
                    operationId: 'uploadThumbnailEpisodio',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ $ref: '#/components/parameters/Id' }],
                    requestBody: { required: true, content: { 'multipart/form-data': { schema: { $ref: '#/components/schemas/UploadThumbnail' } } } },
                    responses: {
                        '201': { description: 'Faixa criada.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Faixa' } } } },
                        '400': { description: 'Arquivo ausente ou imagem inválida.', content: { 'application/json': { schema: { $ref: '#/components/schemas/UploadError' } } } },
                        '401': { ...errorResponse('Autenticação ausente ou token inválido/expirado.', { invalidToken: { summary: 'Token inválido ou expirado', code: 'UNAUTHORIZED', message: 'Não autenticado.' } }) },
                        '403': { ...errorResponse('O usuário autenticado não é administrador.', { adminRequired: { summary: 'Acesso restrito a administradores', code: 'FORBIDDEN', message: 'Requer privilégios de administrador.' } }) },
                        '404': { ...errorResponse('Episódio não encontrado.', { notFound: { summary: 'Episódio não encontrado', code: 'NOT_FOUND', message: 'Episódio não encontrado' } }) },
                        '409': { ...errorResponse('Já existe uma thumbnail para este episódio.', { conflict: { summary: 'Thumbnail duplicada', code: 'CONFLICT', message: 'Só é permitido uma thumbnail para um episódio' } }) },
                        '500': { ...errorResponse('Erro inesperado no servidor.', internalServerError) },
                    },
                },
            },
        },
        components: {
            parameters: {
                Id: {
                    name: 'id',
                    in: 'path',
                    required: true,
                    description: 'ID inteiro do recurso.',
                    schema: { type: 'integer' },
                },
                TipoFaixa:
                {
                    name: 'tipo',
                    in: 'query',
                    description: 'Tipo da faixa.',
                    schema: { type: 'string', enum: ['legenda', 'thumbnail', 'video'] },
                },
                ResolucaoFaixa: {
                    name: 'resolucao',
                    in: 'query',
                    schema: { type: 'string', enum: ['240p', '360p', '480p', '720p', '1080p', '1440p', '2160p', '4320p'] },
                },
                LinguagemFaixa: {
                    name: 'linguagem',
                    in: 'query',
                    schema: { type: 'string', minLength: 1, maxLength: 35 },
                },
                FaixaOriginal: {
                    name: 'flag_original',
                    in: 'query',
                    schema: { type: 'boolean' },
                },
            },
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                    description: 'No botão Authorize do Swagger, informe o token JWT retornado por /api/auth/login. O Swagger envia o token no formato Bearer; cole somente o token, sem o prefixo.',
                },
            },
            schemas: {
                Conteudo: {
                    type: 'object',
                    required: ['id', 'titulo', 'sinopse', 'tipo', 'lancamento', 'duracao', 'criado_em'],
                    properties: {
                        id: { type: 'integer', example: 1 },
                        titulo: { type: 'string', example: 'Filme de exemplo' },
                        sinopse: { type: 'string', example: 'Sinopse do conteúdo.' },
                        tipo: { type: 'string', enum: ['filme', 'serie'], example: 'filme' },
                        lancamento: { type: 'string', format: 'date-time' },
                        duracao: { type: 'integer', nullable: true, description: 'Duração em minutos; pode ser nula para séries.' },
                        criado_em: { type: 'string', format: 'date-time' },
                        url_thumbnail: { type: 'string', nullable: true },
                    },
                },
                ConteudoComThumbnail: {
                    allOf: [
                        { $ref: '#/components/schemas/Conteudo' },
                        { type: 'object', required: ['url_thumbnail'], properties: { url_thumbnail: { type: 'string', nullable: true } } },
                    ],
                },
                CreateConteudo: {
                    type: 'object',
                    required: ['titulo', 'sinopse', 'tipo', 'lancamento', 'duracao'],
                    properties: {
                        titulo: { type: 'string', minLength: 1, maxLength: 200 },
                        sinopse: { type: 'string', minLength: 1, maxLength: 1000 },
                        tipo: { type: 'string', enum: ['filme', 'serie'] },
                        lancamento: { type: 'string', format: 'date-time' },
                        duracao: { type: 'integer', nullable: true },
                    },
                },
                UpdateConteudo: {
                    type: 'object',
                    minProperties: 1,
                    additionalProperties: false,
                    properties: {
                        titulo: { type: 'string', minLength: 1, maxLength: 200 },
                        sinopse: { type: 'string', minLength: 1, maxLength: 1000 },
                        lancamento: { type: 'string', format: 'date-time' },
                        duracao: { type: 'integer', nullable: true },
                    },
                },
                PagedConteudos: {
                    type: 'object',
                    required: ['paginaAtual', 'totalPaginas', 'conteudos'],
                    properties: {
                        paginaAtual: { type: 'integer' },
                        totalPaginas: { type: 'integer' },
                        conteudos: { type: 'array', items: { $ref: '#/components/schemas/Conteudo' } },
                    },
                },
                Episodio: {
                    type: 'object',
                    required: ['id', 'id_conteudo', 'titulo', 'sinopse', 'lancamento', 'duracao', 'temporada', 'numero', 'criado_em'],
                    properties: {
                        id: { type: 'integer' },
                        id_conteudo: { type: 'integer' },
                        titulo: { type: 'string' },
                        sinopse: { type: 'string' },
                        lancamento: { type: 'string', format: 'date-time' },
                        duracao: { type: 'integer', description: 'Duração em minutos.' },
                        temporada: { type: 'integer' },
                        numero: { type: 'integer' },
                        criado_em: { type: 'string', format: 'date-time' },
                    },
                },
                CreateEpisodio: {
                    type: 'object',
                    required: ['id_conteudo', 'titulo', 'sinopse', 'lancamento', 'duracao', 'temporada', 'numero'],
                    properties: {
                        id_conteudo: { type: 'integer' },
                        titulo: { type: 'string', minLength: 1, maxLength: 200 },
                        sinopse: { type: 'string', minLength: 1, maxLength: 360 },
                        lancamento: { type: 'string', format: 'date-time' },
                        duracao: { type: 'integer', minimum: 1 },
                        temporada: { type: 'integer', minimum: 1 },
                        numero: { type: 'integer', minimum: 1 },
                    },
                },
                UpdateEpisodio: {
                    type: 'object',
                    minProperties: 1,
                    properties: {
                        id_conteudo: { type: 'integer' },
                        titulo: { type: 'string', minLength: 1, maxLength: 200 },
                        sinopse: { type: 'string', minLength: 1, maxLength: 360 },
                        lancamento: { type: 'string', format: 'date-time' },
                        duracao: { type: 'integer', minimum: 1 },
                        temporada: { type: 'integer', minimum: 1 },
                        numero: { type: 'integer', minimum: 1 },
                    },
                },
                Categoria: {
                    type: 'object',
                    required: ['id', 'nome'],
                    properties: { id: { type: 'integer' }, nome: { type: 'string' } },
                },
                CategoriaInput: {
                    type: 'object',
                    required: ['nome'],
                    properties: { nome: { type: 'string', minLength: 1, maxLength: 100, example: 'Drama' } },
                },
                PagedCategorias: {
                    type: 'object',
                    required: ['paginaAtual', 'totalPaginas', 'categorias'],
                    properties: {
                        paginaAtual: { type: 'integer' },
                        totalPaginas: { type: 'integer' },
                        categorias: { type: 'array', items: { $ref: '#/components/schemas/Categoria' } },
                    },
                },
                PagedCategoriasConteudo: {
                    type: 'object',
                    required: ['id_conteudo', 'paginaAtual', 'totalPaginas', 'categorias'],
                    properties: {
                        id_conteudo: { type: 'integer' },
                        paginaAtual: { type: 'integer' },
                        totalPaginas: { type: 'integer' },
                        categorias: { type: 'array', items: { $ref: '#/components/schemas/Categoria' } },
                    },
                },
                PagedConteudosCategoria: {
                    type: 'object',
                    required: ['id_categoria', 'paginaAtual', 'totalPaginas', 'conteudos'],
                    properties: {
                        id_categoria: { type: 'integer' },
                        paginaAtual: { type: 'integer' },
                        totalPaginas: { type: 'integer' },
                        conteudos: { type: 'array', items: { $ref: '#/components/schemas/ConteudoComThumbnail' } },
                    },
                },
                ConteudoCategoria: {
                    type: 'object',
                    required: ['id_categoria'],
                    properties: { id_categoria: { type: 'integer' } },
                },
                Artista: {
                    type: 'object',
                    required: ['id', 'nome', 'nascimento', 'nacionalidade', 'url_foto'],
                    properties: {
                        id: { type: 'integer' },
                        nome: { type: 'string', minLength: 1, maxLength: 100 },
                        nascimento: { type: 'string', format: 'date-time' },
                        nacionalidade: { type: 'string', minLength: 3, maxLength: 3, example: 'BRA' },
                        url_foto: { type: 'string', nullable: true },
                    },
                },
                ArtistaInput: {
                    type: 'object',
                    required: ['nome', 'nascimento', 'nacionalidade'],
                    properties: {
                        nome: { type: 'string', minLength: 1, maxLength: 100 },
                        nascimento: { type: 'string', format: 'date-time' },
                        nacionalidade: { type: 'string', minLength: 3, maxLength: 3 },
                        url_foto: { type: 'string', nullable: true, description: 'URL opcional da foto, quando não houver arquivo enviado.' },
                        foto: { type: 'string', format: 'binary', description: 'Imagem JPG, PNG ou WebP, até 5 MB.' },
                    },
                },
                UpdateArtista: {
                    type: 'object',
                    properties: {
                        nome: { type: 'string', minLength: 1, maxLength: 100 },
                        nascimento: { type: 'string', format: 'date-time' },
                        nacionalidade: { type: 'string', minLength: 3, maxLength: 3 },
                        url_foto: { type: 'string', nullable: true },
                        foto: { type: 'string', format: 'binary' },
                    },
                },
                PagedArtistas: {
                    type: 'object',
                    required: ['paginaAtual', 'totalPaginas', 'artistas'],
                    properties: {
                        paginaAtual: { type: 'integer' },
                        totalPaginas: { type: 'integer' },
                        artistas: { type: 'array', items: { $ref: '#/components/schemas/Artista' } },
                    },
                },
                CreditoInput: {
                    type: 'object',
                    required: ['id_artista', 'papel'],
                    properties: {
                        id_artista: { type: 'integer' },
                        papel: { type: 'string', enum: ['ator', 'diretor', 'roteirista'] },
                    },
                },
                CreditoResponse: {
                    type: 'object',
                    required: ['_id', '_id_artista', '_id_conteudo', '_papel', '_criado_em'],
                    properties: {
                        _id: { type: 'integer' },
                        _id_artista: { type: 'integer' },
                        _id_conteudo: { type: 'integer' },
                        _papel: { type: 'string', enum: ['ator', 'diretor', 'roteirista'] },
                        _criado_em: { type: 'string', format: 'date-time' },
                    },
                },
                CreditoConteudo: {
                    type: 'object',
                    properties: {
                        id_credito: { type: 'integer' },
                        id: { type: 'integer', description: 'ID do artista.' },
                        nome: { type: 'string' },
                        nascimento: { type: 'string', format: 'date-time' },
                        nacionalidade: { type: 'string' },
                        url_foto: { type: 'string', nullable: true },
                        papel: { type: 'string', enum: ['ator', 'diretor', 'roteirista'] },
                    },
                },
                CreditoParticipacao: {
                    allOf: [
                        { $ref: '#/components/schemas/ConteudoComThumbnail' },
                        { type: 'object', properties: { papel: { type: 'string', enum: ['ator', 'diretor', 'roteirista'] } } },
                    ],
                },
                CreditosConteudo: {
                    type: 'object',
                    required: ['id_conteudo', 'creditos'],
                    properties: {
                        id_conteudo: { type: 'integer' },
                        creditos: {
                            type: 'object',
                            properties: {
                                ator: { type: 'array', items: { $ref: '#/components/schemas/CreditoConteudo' } },
                                diretor: { type: 'array', items: { $ref: '#/components/schemas/CreditoConteudo' } },
                                roteirista: { type: 'array', items: { $ref: '#/components/schemas/CreditoConteudo' } },
                            },
                        },
                    },
                },
                ParticipacoesArtista: {
                    type: 'object',
                    required: ['id_artista', 'participacoes'],
                    properties: {
                        id_artista: { type: 'integer' },
                        participacoes: {
                            type: 'object',
                            properties: {
                                ator: { type: 'array', items: { $ref: '#/components/schemas/CreditoParticipacao' } },
                                diretor: { type: 'array', items: { $ref: '#/components/schemas/CreditoParticipacao' } },
                                roteirista: { type: 'array', items: { $ref: '#/components/schemas/CreditoParticipacao' } },
                            },
                        },
                    },
                },
                AvaliacaoInput: {
                    type: 'object',
                    required: ['nota'],
                    properties: { nota: { type: 'integer', minimum: 1, maximum: 5 } },
                },
                AvaliacaoResponse: {
                    type: 'object',
                    required: ['_id', '_id_usuario', '_id_conteudo', '_nota', '_criado_em'],
                    properties: {
                        _id: { type: 'integer' },
                        _id_usuario: { type: 'integer' },
                        _id_conteudo: { type: 'integer' },
                        _nota: { type: 'integer', minimum: 1, maximum: 5 },
                        _criado_em: { type: 'string', format: 'date-time' },
                    },
                },
                EstatisticasAvaliacoes: {
                    type: 'object',
                    required: ['id_conteudo', 'total_avaliacoes'],
                    properties: {
                        id_conteudo: { type: 'integer' },
                        media: { type: 'number', description: 'Média calculada; pode não estar presente quando não houver avaliações.' },
                        sua_nota: { type: 'integer', minimum: 1, maximum: 5, description: 'Presente quando o usuário já avaliou o conteúdo.' },
                        total_avaliacoes: { type: 'integer' },
                    },
                },
                HistoricoInput: {
                    type: 'object',
                    required: ['progresso'],
                    properties: { progresso: { type: 'integer', minimum: 0, description: 'Progresso de reprodução.' } },
                },
                HistoricoResponse: {
                    type: 'object',
                    required: ['_id', '_id_usuario', '_id_conteudo', '_id_episodio', '_progresso', '_atualizado_em', '_criado_em'],
                    properties: {
                        _id: { type: 'integer' },
                        _id_usuario: { type: 'integer' },
                        _id_conteudo: { type: 'integer', nullable: true },
                        _id_episodio: { type: 'integer', nullable: true },
                        _progresso: { type: 'integer', minimum: 0 },
                        _atualizado_em: { type: 'string', format: 'date-time' },
                        _criado_em: { type: 'string', format: 'date-time' },
                    },
                },
                BaseFaixa: {
                    type: 'object',
                    required: ['id', 'tipo', 'linguagem', 'flag_original', 'resolucao', 'url_faixa'],
                    properties: {
                        id: { type: 'integer' },
                        tipo: { type: 'string', enum: ['legenda', 'thumbnail', 'video'] },
                        linguagem: { type: 'string', nullable: true },
                        flag_original: { type: 'boolean', nullable: true },
                        resolucao: { type: 'string', enum: ['240p', '360p', '480p', '720p', '1080p', '1440p', '2160p', '4320p'], nullable: true },
                        url_faixa: { type: 'string' },
                    },
                },
                FaixaConteudo: {
                    allOf: [
                        { $ref: '#/components/schemas/BaseFaixa' },
                        { type: 'object', required: ['id_conteudo'], properties: { id_conteudo: { type: 'integer' } } },
                    ],
                },
                FaixaEpisodio: {
                    allOf: [
                        { $ref: '#/components/schemas/BaseFaixa' },
                        { type: 'object', required: ['id_episodio'], properties: { id_episodio: { type: 'integer' } } },
                    ],
                },
                Faixa: {
                    allOf: [
                        { $ref: '#/components/schemas/BaseFaixa' },
                        { type: 'object', properties: { id_conteudo: { type: 'integer', nullable: true }, id_episodio: { type: 'integer', nullable: true } } },
                    ],
                },
                FaixaManifesto: {
                    type: 'object',
                    required: ['_id', '_id_conteudo', '_id_episodio', '_url_faixa', '_linguagem', '_tipo', '_resolucao', '_flag_original', '_criado_em'],
                    properties: {
                        _id: { type: 'integer' },
                        _id_conteudo: { type: 'integer', nullable: true },
                        _id_episodio: { type: 'integer', nullable: true },
                        _url_faixa: { type: 'string' },
                        _linguagem: { type: 'string', nullable: true },
                        _tipo: { type: 'string', enum: ['legenda', 'thumbnail', 'video'] },
                        _resolucao: { type: 'string', enum: ['240p', '360p', '480p', '720p', '1080p', '1440p', '2160p', '4320p'], nullable: true },
                        _flag_original: { type: 'boolean', nullable: true },
                        _criado_em: { type: 'string', format: 'date-time' },
                    },
                },
                VideoFaixaInput: {
                    type: 'object',
                    required: ['url_faixa', 'linguagem', 'resolucao', 'flag_original'],
                    properties: {
                        url_faixa: { type: 'string', minLength: 1, maxLength: 2048 },
                        linguagem: { type: 'string', minLength: 1, maxLength: 35 },
                        resolucao: { type: 'string', enum: ['240p', '360p', '480p', '720p', '1080p', '1440p', '2160p', '4320p'] },
                        flag_original: { type: 'boolean' },
                    },
                },
                LegendaFaixaInput: {
                    type: 'object',
                    required: ['url_faixa', 'linguagem'],
                    properties: {
                        url_faixa: { type: 'string', minLength: 1, maxLength: 2048 },
                        linguagem: { type: 'string', minLength: 1, maxLength: 35 },
                    },
                },
                ThumbnailFaixaInput: {
                    type: 'object',
                    required: ['url_faixa'],
                    properties: { url_faixa: { type: 'string', minLength: 1, maxLength: 2048 } },
                },
                UpdateFaixa: {
                    type: 'object',
                    additionalProperties: false,
                    properties: {
                        url_faixa: { type: 'string', minLength: 1, maxLength: 2048 },
                        linguagem: { type: 'string', minLength: 1, maxLength: 35 },
                        flag_original: { type: 'boolean' },
                        resolucao: { type: 'string', enum: ['240p', '360p', '480p', '720p', '1080p', '1440p', '2160p', '4320p'] },
                    },
                },
                UploadVideo: {
                    type: 'object',
                    required: ['video', 'resolucao', 'flag_original'],
                    properties: {
                        video: { type: 'string', format: 'binary' },
                        linguagem: { type: 'string', default: 'pt-BR' },
                        resolucao: { type: 'string', enum: ['240p', '360p', '480p', '720p', '1080p', '1440p', '2160p', '4320p'] },
                        flag_original: { type: 'string', enum: ['true', 'false'] },
                    },
                },
                UploadLegenda: {
                    type: 'object',
                    required: ['legenda'],
                    properties: {
                        legenda: { type: 'string', format: 'binary' },
                        linguagem: { type: 'string', default: 'pt-BR' },
                    },
                },
                UploadThumbnail: {
                    type: 'object',
                    required: ['thumbnail'],
                    properties: { thumbnail: { type: 'string', format: 'binary' } },
                },
                UploadError: {
                    type: 'object',
                    properties: {
                        erro: { type: 'string' },
                        detalhes: { type: 'array', items: { type: 'object', properties: { campo: { type: 'string' }, mensagem: { type: 'string' } } } },
                    },
                },
                FaixasPorTipo: {
                    type: 'object',
                    required: ['video', 'legenda', 'thumbnail'],
                    properties: {
                        video: { type: 'array', items: { $ref: '#/components/schemas/FaixaManifesto' } },
                        legenda: { type: 'array', items: { $ref: '#/components/schemas/FaixaManifesto' } },
                        thumbnail: { type: 'array', items: { $ref: '#/components/schemas/FaixaManifesto' } },
                    },
                },
                ManifestoFilme: {
                    type: 'object',
                    required: ['conteudo', 'progresso_atual', 'faixas'],
                    properties: {
                        conteudo: { type: 'object', properties: { id: { type: 'integer' }, titulo: { type: 'string' }, duracao: { type: 'integer', nullable: true } } },
                        progresso_atual: { type: 'integer' },
                        faixas: { $ref: '#/components/schemas/FaixasPorTipo' },
                    },
                },
                ManifestoEpisodio: {
                    type: 'object',
                    required: ['episodio', 'progresso_atual', 'faixas'],
                    properties: {
                        episodio: {
                            type: 'object',
                            properties: {
                                conteudo: { type: 'object', properties: { id: { type: 'integer' }, titulo: { type: 'string' } } },
                                titulo: { type: 'string' },
                                sinopse: { type: 'string' },
                                duracao: { type: 'integer' },
                                temporada: { type: 'integer' },
                                numero: { type: 'integer' },
                            },
                        },
                        progresso_atual: { type: 'integer' },
                        faixas: { $ref: '#/components/schemas/FaixasPorTipo' },
                    },
                },
                UsuarioLogin: {
                    type: 'object',
                    required: ['email', 'senha'],
                    properties: {
                        email: {
                            type: 'string',
                            format: 'email',
                            example: 'usuario@example.com',
                        },
                        senha: {
                            type: 'string',
                            example: 'minha-senha',
                        },
                    },
                },
                CreateUsuario: {
                    type: 'object',
                    required: ['nome', 'email', 'senha'],
                    properties: {
                        nome: {
                            type: 'string',
                            minLength: 1,
                            maxLength: 150,
                            example: 'Maria Silva',
                        },
                        email: {
                            type: 'string',
                            format: 'email',
                            maxLength: 350,
                            example: 'maria@example.com',
                        },
                        senha: {
                            type: 'string',
                            minLength: 8,
                            example: 'senha-segura',
                        },
                    },
                },
                UpdateNomeUsuario: {
                    type: 'object',
                    required: ['nome'],
                    properties: {
                        nome: {
                            type: 'string',
                            minLength: 1,
                            maxLength: 150,
                            example: 'Maria Silva',
                        },
                    },
                },
                UpdateSenhaUsuario: {
                    type: 'object',
                    required: ['senhaAntiga', 'senhaNova'],
                    properties: {
                        senhaAntiga: {
                            type: 'string',
                            example: 'senha-atual',
                        },
                        senhaNova: {
                            type: 'string',
                            minLength: 8,
                            example: 'nova-senha-segura',
                        },
                    },
                },
                UsuarioResponse: {
                    type: 'object',
                    required: ['id', 'nome', 'email', 'flag_administrador', 'criado_em'],
                    properties: {
                        id: {
                            type: 'integer',
                            example: 1,
                        },
                        nome: {
                            type: 'string',
                            minLength: 1,
                            maxLength: 150,
                            example: 'Maria Silva',
                        },
                        email: {
                            type: 'string',
                            format: 'email',
                            maxLength: 350,
                            example: 'maria@example.com',
                        },
                        flag_administrador: {
                            type: 'boolean',
                            example: false,
                        },
                        criado_em: {
                            type: 'string',
                            format: 'date-time',
                            example: '2026-10-30T12:00:00.000Z',
                        },
                    },
                },
                TokenResponse: {
                    type: 'object',
                    required: ['token'],
                    properties: {
                        token: {
                            type: 'string',
                            description: 'JWT com os dados do usuário, válido por 2 horas.',
                        },
                    },
                },
                ErrorResponse: {
                    type: 'object',
                    required: ['error'],
                    properties: {
                        error: {
                            type: 'object',
                            required: ['code', 'message'],
                            properties: {
                                code: { type: 'string' },
                                message: { type: 'string' },
                            },
                        },
                    },
                },
                ValidationError: {
                    type: 'object',
                    properties: {
                        errors: {
                            type: 'object',
                            description: 'Erros de validação agrupados pelo campo inválido.',
                            additionalProperties: {
                                type: 'array',
                                items: { $ref: '#/components/schemas/ValidationIssue' },
                            },
                        },
                    },
                },
                ValidationIssue: {
                    type: 'object',
                    required: ['code', 'path', 'message'],
                    properties: {
                        origin: { type: 'string' },
                        code: { type: 'string' },
                        format: { type: 'string' },
                        pattern: { type: 'string' },
                        minimum: { type: 'number' },
                        inclusive: { type: 'boolean' },
                        path: {
                            type: 'array',
                            items: { type: 'string' },
                        },
                        message: { type: 'string' },
                    },
                    additionalProperties: true,
                },
            },
        },
    },
    apis: ['./src/**/*.routes.ts', './src/**/*.controllers.ts'],
};

export const swaggerSpec = swaggerJSDoc(options);
