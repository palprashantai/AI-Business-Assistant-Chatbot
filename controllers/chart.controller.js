const db = require('../models');

// Helpers for calculations
const getRevenueTrendData = async () => {
  const sales = await db.Sale.findAll({ order: [['created_at', 'ASC']] });
  const trendMap = {};
  sales.forEach(sale => {
    const date = new Date(sale.created_at);
    if (isNaN(date.getTime())) return;
    const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    trendMap[monthStr] = (trendMap[monthStr] || 0) + parseFloat(sale.total);
  });
  return Object.entries(trendMap).map(([month, revenue]) => ({
    month,
    revenue: parseFloat(revenue.toFixed(2))
  }));
};

const getCategorySalesData = async () => {
  const orderItems = await db.OrderItem.findAll({
    include: [
      { model: db.Product, attributes: ['category'] },
      { model: db.Order }
    ]
  });
  const catMap = {};
  orderItems.forEach(item => {
    // Only include sales from completed orders
    if (item.Order && item.Order.status === 'completed') {
      const category = item.Product ? item.Product.category : 'Uncategorized';
      const total = parseFloat(item.price) * parseInt(item.quantity, 10);
      
      if (!catMap[category]) {
        catMap[category] = { category, unitsSold: 0, revenue: 0 };
      }
      catMap[category].unitsSold += parseInt(item.quantity, 10);
      catMap[category].revenue += total;
    }
  });
  return Object.values(catMap).map(c => ({
    ...c,
    revenue: parseFloat(c.revenue.toFixed(2))
  }));
};

const getStockLevelsData = async () => {
  const products = await db.Product.findAll();
  const stockMap = {};
  products.forEach(p => {
    const category = p.category || 'Uncategorized';
    if (!stockMap[category]) {
      stockMap[category] = { category, totalStock: 0, productCount: 0 };
    }
    stockMap[category].totalStock += parseInt(p.stock, 10);
    stockMap[category].productCount += 1;
  });
  return Object.values(stockMap);
};

const getCustomerCitiesData = async () => {
  const customers = await db.Customer.findAll();
  const cityMap = {};
  customers.forEach(c => {
    const city = c.city || 'Unknown';
    cityMap[city] = (cityMap[city] || 0) + 1;
  });
  return Object.entries(cityMap).map(([city, count]) => ({ city, count }));
};

const getOrderDistributionData = async () => {
  const orders = await db.Order.findAll();
  const statusMap = {};
  orders.forEach(o => {
    const status = o.status || 'unknown';
    statusMap[status] = (statusMap[status] || 0) + 1;
  });
  return Object.entries(statusMap).map(([status, count]) => ({ status, count }));
};

// Endpoints
exports.getRevenueTrend = async (req, res, next) => {
  try {
    const data = await getRevenueTrendData();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.getCategorySales = async (req, res, next) => {
  try {
    const data = await getCategorySalesData();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.getStockLevels = async (req, res, next) => {
  try {
    const data = await getStockLevelsData();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.getCustomerCities = async (req, res, next) => {
  try {
    const data = await getCustomerCitiesData();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.getOrderDistribution = async (req, res, next) => {
  try {
    const data = await getOrderDistributionData();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

// Combined dashboard-summary payload
exports.getDashboardSummary = async (req, res, next) => {
  try {
    const [
      revenueTrend,
      categorySales,
      stockLevels,
      customerCities,
      orderDistribution
    ] = await Promise.all([
      getRevenueTrendData(),
      getCategorySalesData(),
      getStockLevelsData(),
      getCustomerCitiesData(),
      getOrderDistributionData()
    ]);

    // High level metrics
    const totalSales = revenueTrend.reduce((sum, item) => sum + item.revenue, 0);
    const totalProducts = stockLevels.reduce((sum, item) => sum + item.productCount, 0);
    const totalCustomers = customerCities.reduce((sum, item) => sum + item.count, 0);
    const totalOrders = orderDistribution.reduce((sum, item) => sum + item.count, 0);

    return res.status(200).json({
      success: true,
      summary: {
        totalRevenue: parseFloat(totalSales.toFixed(2)),
        totalCustomers,
        totalProducts,
        totalOrders,
        currency: 'INR'
      },
      charts: {
        revenueTrend,
        categorySales,
        stockLevels,
        customerCities,
        orderDistribution
      }
    });
  } catch (error) {
    next(error);
  }
};
