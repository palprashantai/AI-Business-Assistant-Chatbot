const db = require('../models');

exports.getOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10, sortBy = 'created_at', sortOrder = 'DESC' } = req.query;

    // Validate sort fields to avoid database errors
    const validSortFields = ['id', 'total_amount', 'status', 'created_at'];
    const actualSortBy = validSortFields.includes(sortBy) ? sortBy : 'created_at';
    const actualSortOrder = ['ASC', 'DESC'].includes(sortOrder.toUpperCase()) ? sortOrder.toUpperCase() : 'DESC';

    const queryOptions = {
      where: {},
      limit: parseInt(limit, 10),
      offset: (parseInt(page, 10) - 1) * parseInt(limit, 10),
      include: [
        { model: db.Customer, attributes: ['name', 'email', 'city'] },
        { model: db.OrderItem, include: [{ model: db.Product, attributes: ['name', 'price'] }] }
      ],
      order: [[actualSortBy, actualSortOrder]]
    };

    if (status) {
      queryOptions.where.status = status;
    }

    const { count, rows } = await db.Order.findAndCountAll(queryOptions);

    return res.status(200).json({
      success: true,
      total: count,
      page: parseInt(page, 10),
      totalPages: Math.ceil(count / limit),
      data: rows
    });
  } catch (error) {
    next(error);
  }
};
