const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller.js');
const authMiddleware = require('../middleware/auth.middleware.js');

router.get('/', authMiddleware, orderController.getOrders);

module.exports = router;
