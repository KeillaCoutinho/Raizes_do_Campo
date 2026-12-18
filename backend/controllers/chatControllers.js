const chatModel = require('../models/chatModel');

function validarSessao(req, res) {
    if (!req.session.usuarioId) {
        res.status(401).json({
            erro: 'Você precisa estar logado para acessar o chat'
        });
        return false;
    }

    if (!['consumidor', 'produtor'].includes(req.session.tipoUsuario)) {
        res.status(403).json({
            erro: 'Tipo de usuário inválido'
        });
        return false;
    }

    return true;
}

async function obterPedidoAutorizado(req, res) {
    const idPedido = Number(req.params.id);

    if (!Number.isInteger(idPedido)) {
        res.status(400).json({
            erro: 'Pedido inválido'
        });
        return null;
    }

    const pedido = req.session.tipoUsuario === 'consumidor'
        ? await chatModel.buscarPedidoDoConsumidor(
            idPedido,
            req.session.usuarioId
        )
        : await chatModel.buscarPedidoDoProdutor(
            idPedido,
            req.session.usuarioId
        );

    if (!pedido) {
        res.status(404).json({
            erro: 'Pedido não encontrado'
        });
        return null;
    }

    return pedido;
}

async function listarMensagens(req, res) {
    if (!validarSessao(req, res)) return;

    try {
        const pedido = await obterPedidoAutorizado(req, res);
        if (!pedido) return;

        const mensagens = await chatModel.buscarMensagens(
            pedido.id_pedido,
            req.session.tipoUsuario
        );
        res.json(mensagens);
    } catch (erro) {
        console.error('ERRO AO LISTAR MENSAGENS:', erro);
        res.status(500).json({
            erro: 'Não foi possível carregar o chat'
        });
    }
}

async function enviarMensagem(req, res) {
    if (!validarSessao(req, res)) return;

    const mensagem = String(req.body.mensagem || '').trim();

    if (!mensagem) {
        return res.status(400).json({
            erro: 'Digite uma mensagem'
        });
    }

    try {
        const pedido = await obterPedidoAutorizado(req, res);
        if (!pedido) return;

        const novaMensagem = await chatModel.criarMensagem(
            pedido.id_pedido,
            pedido.id_consumidor,
            pedido.id_produtor,
            req.session.tipoUsuario,
            mensagem
        );

        res.status(201).json(novaMensagem);
    } catch (erro) {
        console.error('ERRO AO ENVIAR MENSAGEM:', erro);
        res.status(500).json({
            erro: 'Não foi possível enviar a mensagem'
        });
    }
}

module.exports = {
    listarMensagens,
    enviarMensagem
};
