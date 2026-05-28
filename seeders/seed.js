require('dotenv').config();
const mysql = require('mysql2/promise');
const dbConfig = require('../config/db.config.js');
const db = require('../models');

async function initializeDatabase() {
  console.log('Connecting to MySQL host to ensure database exists...');
  const connection = await mysql.createConnection({
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.username,
    password: dbConfig.password
  });

  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\`;`);
  console.log(`Database "${dbConfig.database}" verified/created.`);
  await connection.end();
}

async function seed() {
  try {
    await initializeDatabase();

    console.log('Syncing database tables (force: true)...');
    await db.sequelize.sync({ force: true });
    console.log('Database tables successfully synchronized.');

    console.log('Seeding Users...');
    const admin = await db.User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'password123', // Automatically hashed by User beforeCreate hook
      role: 'admin'
    });
    console.log(`Created admin user: ${admin.email}`);

    console.log('Seeding Customers...');
    const customers = await db.Customer.bulkCreate([
      { name: 'Alice Johnson', email: 'alice@example.com', phone: '9876543210', city: 'Mumbai' },
      { name: 'Bob Smith', email: 'bob@example.com', phone: '9876543211', city: 'Delhi' },
      { name: 'Charlie Brown', email: 'charlie@example.com', phone: '9876543212', city: 'Mumbai' },
      { name: 'Diana Prince', email: 'diana@example.com', phone: '9876543213', city: 'Bangalore' },
      { name: 'Ethan Hunt', email: 'ethan@example.com', phone: '9876543214', city: 'Pune' },
      { name: 'Fiona Gallagher', email: 'fiona@example.com', phone: '9876543215', city: 'Mumbai' }
    ]);
    console.log(`Seeded ${customers.length} customers.`);

    console.log('Seeding Products...');
    const products = await db.Product.bulkCreate([
      { name: 'iPhone 15 Pro', category: 'Electronics', price: 120000.00, stock: 25 },
      { name: 'Samsung Galaxy S24', category: 'Electronics', price: 85000.00, stock: 30 },
      { name: 'Sony WH-1000XM5', category: 'Accessories', price: 28000.00, stock: 8 },
      { name: 'Dell XPS 15', category: 'Electronics', price: 150000.00, stock: 4 },
      { name: 'Ergonomic Office Chair', category: 'Furniture', price: 15000.00, stock: 15 },
      { name: 'Nike Air Max', category: 'Shoes', price: 9000.00, stock: 3 },
      { name: 'Wireless Mouse', category: 'Accessories', price: 1500.00, stock: 100 },
      { name: 'Mechanical Keyboard', category: 'Accessories', price: 4500.00, stock: 50 },
      { name: 'Coffee Maker', category: 'Appliances', price: 6000.00, stock: 12 },
      { name: 'Leather Wallet', category: 'Accessories', price: 2000.00, stock: 40 }
    ]);
    console.log(`Seeded ${products.length} products.`);

    console.log('Seeding Orders, Order Items & Sales...');
    const pMap = {};
    products.forEach(p => { pMap[p.name] = p; });
    const cMap = {};
    customers.forEach(c => { cMap[c.name] = c; });

    // Helper to create an order, its items, and a corresponding sale (if completed)
    const createOrderWithItems = async (customerName, dateStr, status, items) => {
      const customer = cMap[customerName];
      let total_amount = 0;
      const itemData = items.map(item => {
        const prod = pMap[item.prodName];
        const lineTotal = prod.price * item.quantity;
        total_amount += lineTotal;
        return {
          product_id: prod.id,
          quantity: item.quantity,
          price: prod.price
        };
      });

      const order = await db.Order.create({
        customer_id: customer.id,
        total_amount: total_amount,
        status: status,
        created_at: new Date(dateStr)
      });

      for (const it of itemData) {
        await db.OrderItem.create({
          order_id: order.id,
          product_id: it.product_id,
          quantity: it.quantity,
          price: it.price
        });
      }

      if (status === 'completed') {
        await db.Sale.create({
          order_id: order.id,
          total: total_amount,
          created_at: new Date(dateStr)
        });
      }
    };

    // Current month is May 2026
    await createOrderWithItems('Alice Johnson', '2026-05-05T10:00:00.000Z', 'completed', [
      { prodName: 'iPhone 15 Pro', quantity: 1 }
    ]);

    await createOrderWithItems('Bob Smith', '2026-05-10T14:30:00.000Z', 'completed', [
      { prodName: 'Samsung Galaxy S24', quantity: 2 },
      { prodName: 'Wireless Mouse', quantity: 1 }
    ]);

    await createOrderWithItems('Charlie Brown', '2026-05-12T11:00:00.000Z', 'pending', [
      { prodName: 'Mechanical Keyboard', quantity: 1 }
    ]);

    await createOrderWithItems('Diana Prince', '2026-04-15T09:15:00.000Z', 'completed', [
      { prodName: 'Sony WH-1000XM5', quantity: 1 }
    ]);

    await createOrderWithItems('Alice Johnson', '2026-05-18T16:00:00.000Z', 'completed', [
      { prodName: 'Wireless Mouse', quantity: 2 }
    ]);

    await createOrderWithItems('Ethan Hunt', '2026-05-22T13:45:00.000Z', 'completed', [
      { prodName: 'Dell XPS 15', quantity: 1 }
    ]);

    await createOrderWithItems('Fiona Gallagher', '2026-05-24T15:20:00.000Z', 'completed', [
      { prodName: 'Ergonomic Office Chair', quantity: 1 },
      { prodName: 'Mechanical Keyboard', quantity: 1 }
    ]);

    await createOrderWithItems('Charlie Brown', '2026-05-25T17:10:00.000Z', 'completed', [
      { prodName: 'Leather Wallet', quantity: 2 }
    ]);

    await createOrderWithItems('Bob Smith', '2026-04-20T12:00:00.000Z', 'completed', [
      { prodName: 'Nike Air Max', quantity: 1 }
    ]);

    await createOrderWithItems('Diana Prince', '2026-05-26T10:30:00.000Z', 'pending', [
      { prodName: 'Coffee Maker', quantity: 1 }
    ]);

    console.log('Seeded orders, order items and sales successfully.');
    console.log('Database seeding finished successfully.');
  } catch (error) {
    console.error('Error during database initialization/seeding:', error);
  } finally {
    await db.sequelize.close();
  }
}

// Run seeder directly if executed
if (require.main === module) {
  seed();
}

module.exports = seed;
