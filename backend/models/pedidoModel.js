const pool = require('../config/database');

const produtosDemo = {
    'demo-laranja': {
        nome: 'Laranja',
        preco: 4.50,
        unidade: 'kg'
    },
    'demo-cenoura': {
        nome: 'Cenoura',
        preco: 5.00,
        unidade: 'kg'
    },
    'demo-alface': {
        nome: 'Alface',
        preco: 3.50,
        unidade: 'un.'
    },
    'demo-tomate': {
        nome: 'Tomate',
        preco: 6.00,
        unidade: 'kg'
    }
};

function normalizarItens(itens) {
    if (!Array.isArray(itens) || itens.length === 0) {
        throw new Error('O carrinho está vazio.');
    }

    return itens.map((item) => {
        const quantidade = Number(item.quantidade);
        const metodo = item.metodo;

        if (!Number.isInteger(quantidade) || quantidade < 1) {
            throw new Error('Informe uma quantidade válida.');
        }

        if (!['produtor', 'ponto-coleta'].includes(metodo)) {
            throw new Error('Selecione um local de retirada válido.');
        }

        const endereco = String(item.endereco || '').trim();

        if (!endereco) {
            throw new Error('Informe o endereço de retirada.');
        }

        return {
            id_produto: item.id,
            id_produtor: item.id_produtor || null,
            nome: String(item.nome || '').trim(),
            quantidade,
            metodo,
            endereco
        };
    });
}

async function buscarDadosProduto(client, item) {
    if (produtosDemo[item.id_produto]) {
        return {
            id_produto: null,
            id_produtor: null,
            nome: produtosDemo[item.id_produto].nome,
            preco: produtosDemo[item.id_produto].preco,
            unidade: produtosDemo[item.id_produto].unidade
        };
    }

    const idProduto = Number(item.id_produto);
    const idProdutor = Number(item.id_produtor);

    if (!Number.isInteger(idProduto) || !Number.isInteger(idProdutor)) {
        throw new Error('Produto inválido.');
    }

    const resultado = await client.query(
        `SELECT id_produto, id_produtor, nome, preco, unidade_medida
         FROM produto
         WHERE id_produto = $1 AND id_produtor = $2;`,
        [idProduto, idProdutor]
    );

    if (!resultado.rows[0]) {
        throw new Error('Produto não encontrado.');
    }

    return {
        id_produto: resultado.rows[0].id_produto,
        id_produtor: resultado.rows[0].id_produtor,
        nome: resultado.rows[0].nome,
        preco: Number(resultado.rows[0].preco),
        unidade: resultado.rows[0].unidade_medida || 'un.'
    };
}

async function criarPedidos(idConsumidor, itens) {
    const itensNormalizados = normalizarItens(itens);
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const dadosProdutos = [];

        for (const item of itensNormalizados) {
            dadosProdutos.push({
                ...item,
                ...(await buscarDadosProduto(client, item))
            });
        }

        const grupos = new Map();

        dadosProdutos.forEach((item) => {
            const chave = [
                item.id_produtor || 'demo',
                item.metodo,
                item.endereco
            ].join('|');
            if (!grupos.has(chave)) {
                grupos.set(chave, []);
            }
            grupos.get(chave).push(item);
        });

        const pedidosCriados = [];

        for (const grupo of grupos.values()) {
            const primeiro = grupo[0];
            const total = grupo.reduce(
                (soma, item) => soma + item.preco * item.quantidade,
                0
            );

            const pedidoResultado = await client.query(
                `INSERT INTO pedido
                    (id_consumidor, id_produtor, metodo_retirada,
                     endereco_retirada, total)
                 VALUES ($1, $2, $3, $4, $5)
                 RETURNING *;`,
                [
                    idConsumidor,
                    primeiro.id_produtor,
                    primeiro.metodo,
                    primeiro.endereco,
                    total
                ]
            );

            const pedido = pedidoResultado.rows[0];

            for (const item of grupo) {
                await client.query(
                    `INSERT INTO item_pedido
                        (id_pedido, id_produto, nome_produto, quantidade,
                         preco_unitario, unidade_medida)
                     VALUES ($1, $2, $3, $4, $5, $6);`,
                    [
                        pedido.id_pedido,
                        item.id_produto,
                        item.nome,
                        item.quantidade,
                        item.preco,
                        item.unidade
                    ]
                );
            }

            pedidosCriados.push(pedido);
        }

        await client.query('COMMIT');
        return pedidosCriados;
    } catch (erro) {
        await client.query('ROLLBACK');
        throw erro;
    } finally {
        client.release();
    }
}

async function buscarPedidosConsumidor(idConsumidor) {
    const resultado = await pool.query(
        `SELECT p.id_pedido, p.id_produtor, p.status, p.metodo_retirada,
                p.endereco_retirada, p.total, p.criado_em,
                COALESCE(pr.nome, 'Produtor local') AS produtor,
                COALESCE(
                    json_agg(
                        json_build_object(
                            'nome', i.nome_produto,
                            'quantidade', i.quantidade,
                            'preco', i.preco_unitario,
                            'unidade', i.unidade_medida
                        )
                        ORDER BY i.id_item_pedido
                    ),
                    '[]'::json
                ) AS itens,
                (
                    SELECT COUNT(*)::integer
                    FROM contato ct
                    WHERE ct.id_pedido = p.id_pedido
                      AND ct.remetente_tipo = 'produtor'
                      AND ct.status = 'Pendente'
                ) AS mensagens_nao_lidas
         FROM pedido p
         LEFT JOIN produtor pr ON pr.id_produtor = p.id_produtor
         LEFT JOIN item_pedido i ON i.id_pedido = p.id_pedido
         WHERE p.id_consumidor = $1
         GROUP BY p.id_pedido, pr.nome
         ORDER BY p.criado_em DESC, p.id_pedido DESC;`,
        [idConsumidor]
    );

    return resultado.rows;
}

async function buscarPedidosProdutor(idProdutor) {
    const resultado = await pool.query(
        `SELECT p.id_pedido, p.id_consumidor, p.status, p.metodo_retirada,
                p.endereco_retirada, p.total, p.criado_em,
                c.nome AS consumidor,
                COALESCE(
                    json_agg(
                        json_build_object(
                            'nome', i.nome_produto,
                            'quantidade', i.quantidade,
                            'preco', i.preco_unitario,
                            'unidade', i.unidade_medida
                        )
                        ORDER BY i.id_item_pedido
                    ),
                    '[]'::json
                ) AS itens,
                (
                    SELECT COUNT(*)::integer
                    FROM contato ct
                    WHERE ct.id_pedido = p.id_pedido
                      AND ct.remetente_tipo = 'consumidor'
                      AND ct.status = 'Pendente'
                ) AS mensagens_nao_lidas
         FROM pedido p
         JOIN consumidor c ON c.id_consumidor = p.id_consumidor
         JOIN item_pedido i ON i.id_pedido = p.id_pedido
         WHERE p.id_produtor = $1
         GROUP BY p.id_pedido, c.nome
         ORDER BY p.criado_em DESC, p.id_pedido DESC;`,
        [idProdutor]
    );

    return resultado.rows;
}

async function confirmarPedidoPronto(idPedido, idProdutor) {
    const resultado = await pool.query(
        `UPDATE pedido
         SET status = 'pronto',
             atualizado_em = CURRENT_TIMESTAMP
         WHERE id_pedido = $1
           AND id_produtor = $2
           AND status = 'separando'
         RETURNING *;`,
        [idPedido, idProdutor]
    );

    return resultado.rows[0];
}

module.exports = {
    criarPedidos,
    buscarPedidosConsumidor,
    buscarPedidosProdutor,
    confirmarPedidoPronto
};
