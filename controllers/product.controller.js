const db = require('../models');

exports.getProducts = async (req, res, next) => {
  try {
    const { category, minPrice, maxPrice, page = 1, limit = 10, sortBy = 'id', sortOrder = 'ASC' } = req.query;

    const queryOptions = {
      where: {},
      limit: parseInt(limit, 10),
      offset: (parseInt(page, 10) - 1) * parseInt(limit, 10),
      order: [[sortBy, sortOrder]]
    };

    if (category) {
      queryOptions.where.category = category;
    }

    if (minPrice || maxPrice) {
      const { Op } = db.Sequelize;
      queryOptions.where.price = {};
      if (minPrice) queryOptions.where.price[Op.gte] = parseFloat(minPrice);
      if (maxPrice) queryOptions.where.price[Op.lte] = parseFloat(maxPrice);
    }

    const { count, rows } = await db.Product.findAndCountAll(queryOptions);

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
