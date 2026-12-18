const pool = require('../config/database');

async function buscarPedidoDoConsumidor(idPedido, idConsumidor) {
    const resultado = await pool.query(
        `SELECT id_pedido, id_consumidor, id_produtor
         FROM pedido
         WHERE id_pedido = $1 AND id_consumidor = $2;`,
        [idPedido, idConsumidor]
    );

    return resultado.rows[0];
}

async function buscarPedidoDoProdutor(idPedido, idProdutor) {
    const resultado = await pool.query(
        `SELECT id_pedido, id_consumidor, id_produtor
         FROM pedido
         WHERE id_pedido = $1 AND id_produtor = $2;`,
        [idPedido, idProdutor]
    );

    return resultado.rows[0];
}

async function marcarMensagensComoLidas(idPedido, tipoUsuario) {
    await pool.query(
        `UPDATE contato
         SET status = 'Respondido'
         WHERE id_pedido = $1
           AND remetente_tipo <> $2
           AND status = 'Pendente';`,
        [idPedido, tipoUsuario]
    );
}

async function buscarMensagens(idPedido, tipoUsuario) {
    await marcarMensagensComoLidas(idPedido, tipoUsuario);

    const resultado = await pool.query(
        `SELECT id_contato, mensagem, data_contato, remetente_tipo
         FROM contato
         WHERE id_pedido = $1
         ORDER BY data_contato ASC, id_contato ASC;`,
        [idPedido]
    );

    return resultado.rows;
}

async function criarMensagem(
    idPedido,
    idConsumidor,
    idProdutor,
    remetenteTipo,
    mensagem
) {
    const resultado = await pool.query(
        `INSERT INTO contato
            (id_pedido, id_consumidor, id_produtor, assunto,
             mensagem, status, remetente_tipo)
         VALUES ($1, $2, $3, $4, $5, 'Pendente', $6)
         RETURNING id_contato, mensagem, data_contato, remetente_tipo;`,
        [
            idPedido,
            idConsumidor,
            idProdutor,
            `Chat do pedido #${idPedido}`,
            mensagem,
            remetenteTipo
        ]
    );

    return resultado.rows[0];
}

module.exports = {
    buscarPedidoDoConsumidor,
    buscarPedidoDoProdutor,
    buscarMensagens,
    criarMensagem
};
