const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller.js');
const authMiddleware = require('../middleware/auth.middleware.js');

router.get('/', authMiddleware, productController.getProducts);

module.exports = router;
