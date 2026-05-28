require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const db = require('./models');

const authRoutes = require('./routes/auth.routes.js');
const chatRoutes = require('./routes/chat.routes.js');
const productRoutes = require('./routes/product.routes.js');
const orderRoutes = require('./routes/order.routes.js');
const reportRoutes = require('./routes/report.routes.js');
const chartRoutes = require('./routes/chart.routes.js');

const errorHandler = require('./middleware/error.middleware.js');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./config/swagger.js');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));


app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'UP',
    timestamp: new Date()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/reports/charts', chartRoutes);

app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    error: `Endpoint not found: ${req.method} ${req.originalUrl}`
  });
});

app.use(errorHandler);

async function startServer() {
  try {
    console.log('Testing MySQL connection and authenticating Sequelize...');
    await db.sequelize.authenticate();
    console.log('Database connection has been established successfully.');


    await db.sequelize.sync();
    console.log('Sequelize models synchronized with database.');

    app.listen(PORT, () => {
      console.log(`=================================================`);
      console.log(` AI Business Chatbot Server running on port ${PORT}`);
      console.log(` Environment: ${process.env.NODE_ENV || 'development'}`)
      console.log(` Run for seed data: npm run seed`);
      console.log(` API Documentation: http://localhost:${PORT}/api-docs`);
      console.log(` Chatbot API: POST http://localhost:${PORT}/api/chat`);
      console.log(`=================================================`);
    });
  } catch (error) {
    console.error('Unable to connect to the database or start server:', error);
    process.exit(1);
  }
}

startServer();

module.exports = app; 
