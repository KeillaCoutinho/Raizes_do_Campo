const express = require('express');
const pedidoController = require('../controllers/pedidoControllers');

const router = express.Router();

router.post('/pedidos', pedidoController.criarPedidos);
router.get('/meus-pedidos', pedidoController.listarMeusPedidos);
router.get('/pedidos-produtor', pedidoController.listarPedidosProdutor);
router.put('/pedidos/:id/pronto', pedidoController.confirmarPedidoPronto);

module.exports = router;
