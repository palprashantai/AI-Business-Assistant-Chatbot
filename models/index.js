const { Sequelize } = require('sequelize');
const dbConfig = require('../config/db.config.js');

const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.username,
  dbConfig.password,
  {
    host: dbConfig.host,
    port: dbConfig.port,
    dialect: dbConfig.dialect,
    pool: dbConfig.pool,
    logging: dbConfig.logging,
    timezone: '+05:30' // Match default Indian Standard Time or local user time
  }
);

const db = {};
db.Sequelize = Sequelize;
db.sequelize = sequelize;

// Load Models
db.User = require('./user.model.js')(sequelize);
db.Product = require('./product.model.js')(sequelize);
db.Customer = require('./customer.model.js')(sequelize);
db.Order = require('./order.model.js')(sequelize);
db.OrderItem = require('./orderItem.model.js')(sequelize);
db.Sale = require('./sale.model.js')(sequelize);
db.ChatMessage = require('./chatMessage.model.js')(sequelize);

// Set up Associations
// User <-> ChatMessage
db.User.hasMany(db.ChatMessage, { foreignKey: 'user_id', onDelete: 'CASCADE' });
db.ChatMessage.belongsTo(db.User, { foreignKey: 'user_id' });

// Product <-> OrderItem
db.Product.hasMany(db.OrderItem, { foreignKey: 'product_id', onDelete: 'CASCADE' });
db.OrderItem.belongsTo(db.Product, { foreignKey: 'product_id' });

// Customer <-> Order
db.Customer.hasMany(db.Order, { foreignKey: 'customer_id', onDelete: 'CASCADE' });
db.Order.belongsTo(db.Customer, { foreignKey: 'customer_id' });

// Order <-> OrderItem
db.Order.hasMany(db.OrderItem, { foreignKey: 'order_id', onDelete: 'CASCADE' });
db.OrderItem.belongsTo(db.Order, { foreignKey: 'order_id' });

// Order <-> Sale
db.Order.hasOne(db.Sale, { foreignKey: 'order_id', onDelete: 'CASCADE' });
db.Sale.belongsTo(db.Order, { foreignKey: 'order_id' });

module.exports = db;
