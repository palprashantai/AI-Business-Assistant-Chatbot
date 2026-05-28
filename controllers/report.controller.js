const db = require('../models');
const excelService = require('../services/excel.service.js');
const csvService = require('../services/csv.service.js');

exports.getSalesReport = async (req, res, next) => {
  try {
    const { 
      startDate, 
      endDate, 
      page, 
      limit, 
      sortBy = 'created_at', 
      sortOrder = 'DESC',
      format 
    } = req.query;
    
    const { Op } = db.Sequelize;

    // Validate sort criteria
    const validSortFields = ['id', 'total', 'created_at'];
    const actualSortBy = validSortFields.includes(sortBy) ? sortBy : 'created_at';
    const actualSortOrder = ['ASC', 'DESC'].includes(sortOrder.toUpperCase()) ? sortOrder.toUpperCase() : 'DESC';

    // Base query options for filtering
    const baseWhere = {};
    if (startDate && endDate) {
      baseWhere.created_at = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    } else if (startDate) {
      baseWhere.created_at = {
        [Op.gte]: new Date(startDate)
      };
    } else if (endDate) {
      baseWhere.created_at = {
        [Op.lte]: new Date(endDate)
      };
    }

    // 1. Fetch TOTAL aggregate metrics across the entire matching range (before pagination)
    const allMatchingSales = await db.Sale.findAll({
      where: baseWhere
    });

    const totalRevenue = allMatchingSales.reduce((sum, sale) => sum + parseFloat(sale.total), 0);

    // 2. Handle Binary Exports (Excel/CSV) - these always export the ENTIRE matching dataset!
    if (format && ['excel', 'csv'].includes(format.toLowerCase())) {
      const exportData = allMatchingSales.map(r => r.get({ plain: true }));
      const title = 'Sales Report';

      if (format.toLowerCase() === 'csv') {
        console.log(`Exporting CSV Sales Report with ${exportData.length} records.`);
        const csvString = await csvService.generateReport(exportData);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="sales_report.csv"');
        return res.status(200).send(csvString);
      } else {
        console.log(`Exporting Excel Sales Report with ${exportData.length} records.`);
        const excelBuffer = await excelService.generateReport(exportData, title);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename="sales_report.xlsx"');
        return res.status(200).send(excelBuffer);
      }
    }

    // 3. Paginated JSON response (Default)
    const parsedPage = parseInt(page, 10);
    const parsedLimit = parseInt(limit, 10);

    const queryOptions = {
      where: baseWhere,
      include: [
        {
          model: db.Order,
          include: [{ model: db.Customer, attributes: ['name', 'city'] }]
        }
      ],
      order: [[actualSortBy, actualSortOrder]]
    };

    // Apply pagination if parameters are supplied
    if (!isNaN(parsedPage) && !isNaN(parsedLimit)) {
      queryOptions.limit = parsedLimit;
      queryOptions.offset = (parsedPage - 1) * parsedLimit;
    }

    const { count, rows } = await db.Sale.findAndCountAll(queryOptions);

    const responsePayload = {
      success: true,
      total: count,
      summary: {
        totalRevenue: totalRevenue.toFixed(2),
        currency: 'INR'
      },
      data: rows
    };

    if (!isNaN(parsedPage) && !isNaN(parsedLimit)) {
      responsePayload.page = parsedPage;
      responsePayload.totalPages = Math.ceil(count / parsedLimit);
    }

    return res.status(200).json(responsePayload);

  } catch (error) {
    next(error);
  }
};
