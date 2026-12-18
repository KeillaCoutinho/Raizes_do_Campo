const express = require('express');
const chatController = require('../controllers/chatControllers');

const router = express.Router();

router.get('/pedidos/:id/chat', chatController.listarMensagens);
router.post('/pedidos/:id/chat', chatController.enviarMensagem);

module.exports = router;
