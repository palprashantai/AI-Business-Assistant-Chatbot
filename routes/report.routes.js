const express = require('express');
const router = express.Router();
const reportController = require('../controllers/report.controller.js');
const authMiddleware = require('../middleware/auth.middleware.js');

router.get('/sales', authMiddleware, reportController.getSalesReport);

module.exports = router;
