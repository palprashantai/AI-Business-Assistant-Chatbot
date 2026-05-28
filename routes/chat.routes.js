const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chat.controller.js');
const authMiddleware = require('../middleware/auth.middleware.js');

// Protected chatbot conversation API
router.post('/', authMiddleware, chatController.handleChat);

// Conversation history routes
router.get('/history', authMiddleware, chatController.getHistory);
router.get('/sessions', authMiddleware, chatController.getSessions);
router.delete('/session/:session_id', authMiddleware, chatController.clearSession);

// Cache controls
router.post('/cache/clear', authMiddleware, chatController.clearCache);

module.exports = router;
