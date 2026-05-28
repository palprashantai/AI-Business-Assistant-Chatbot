const express = require('express');
const router = express.Router();
const chartController = require('../controllers/chart.controller.js');
const authMiddleware = require('../middleware/auth.middleware.js');

// Protect all chart endpoints
router.use(authMiddleware);

// Specialized chart aggregation paths
router.get('/revenue-trend', chartController.getRevenueTrend);
router.get('/category-sales', chartController.getCategorySales);
router.get('/stock-levels', chartController.getStockLevels);
router.get('/customer-cities', chartController.getCustomerCities);
router.get('/order-distribution', chartController.getOrderDistribution);

// Unified high-performance dashboard summary payload
router.get('/dashboard-summary', chartController.getDashboardSummary);

module.exports = router;
