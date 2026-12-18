const pedidoModel = require('../models/pedidoModel');

function validarConsumidor(req, res) {
    if (!req.session.usuarioId) {
        res.status(401).json({
            erro: 'Você precisa estar logado para acessar pedidos'
        });
        return false;
    }

    if (req.session.tipoUsuario !== 'consumidor') {
        res.status(403).json({
            erro: 'Apenas consumidores podem acessar esta ação'
        });
        return false;
    }

    return true;
}

function validarProdutor(req, res) {
    if (!req.session.usuarioId) {
        res.status(401).json({
            erro: 'Você precisa estar logado para acessar pedidos'
        });
        return false;
    }

    if (req.session.tipoUsuario !== 'produtor') {
        res.status(403).json({
            erro: 'Apenas produtores podem acessar esta ação'
        });
        return false;
    }

    return true;
}

async function criarPedidos(req, res) {
    if (!validarConsumidor(req, res)) return;

    try {
        const pedidos = await pedidoModel.criarPedidos(
            req.session.usuarioId,
            req.body.itens
        );

        res.status(201).json({
            mensagem: 'Pedido criado com sucesso!',
            pedidos
        });
    } catch (erro) {
        console.error('ERRO AO CRIAR PEDIDOS:', erro);
        res.status(400).json({
            erro: erro.message || 'Não foi possível criar o pedido'
        });
    }
}

async function listarMeusPedidos(req, res) {
    if (!validarConsumidor(req, res)) return;

    try {
        const pedidos = await pedidoModel.buscarPedidosConsumidor(
            req.session.usuarioId
        );
        res.json(pedidos);
    } catch (erro) {
        console.error('ERRO AO LISTAR MEUS PEDIDOS:', erro);
        res.status(500).json({
            erro: 'Não foi possível buscar seus pedidos'
        });
    }
}

async function listarPedidosProdutor(req, res) {
    if (!validarProdutor(req, res)) return;

    try {
        const pedidos = await pedidoModel.buscarPedidosProdutor(
            req.session.usuarioId
        );
        res.json(pedidos);
    } catch (erro) {
        console.error('ERRO AO LISTAR PEDIDOS DO PRODUTOR:', erro);
        res.status(500).json({
            erro: 'Não foi possível buscar os pedidos'
        });
    }
}

async function confirmarPedidoPronto(req, res) {
    if (!validarProdutor(req, res)) return;

    const idPedido = Number(req.params.id);

    if (!Number.isInteger(idPedido)) {
        return res.status(400).json({
            erro: 'Pedido inválido'
        });
    }

    try {
        const pedido = await pedidoModel.confirmarPedidoPronto(
            idPedido,
            req.session.usuarioId
        );

        if (!pedido) {
            return res.status(404).json({
                erro: 'Pedido não encontrado ou já confirmado'
            });
        }

        res.json({
            mensagem: 'Pedido confirmado como pronto para coleta!',
            pedido
        });
    } catch (erro) {
        console.error('ERRO AO CONFIRMAR PEDIDO:', erro);
        res.status(500).json({
            erro: 'Não foi possível confirmar o pedido'
        });
    }
}

module.exports = {
    criarPedidos,
    listarMeusPedidos,
    listarPedidosProdutor,
    confirmarPedidoPronto
};
