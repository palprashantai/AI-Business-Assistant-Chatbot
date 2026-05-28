# AI Business Assistant Chatbot Backend

An AI-powered business assistant chatbot backend built with **Node.js (Express)**, **MySQL**, **Sequelize ORM**, and **Google Gemini / OpenAI API**. 

The backend parses natural language business questions (e.g., sales reports, customer data, stock levels), translates them into parameter-safe Sequelize ORM queries, executes them against the database, and returns a contextual, synthesized natural language response. It also generates beautifully styled Excel and CSV files dynamically when users ask to download reports.

---

## 🛠️ Features

- **MVC Architecture**: Highly organized controller-service-model-route pattern.
- **AI-Powered Natural Language Interface**: Parses intents, attributes, aggregates, and date ranges automatically (supports Google Gemini & OpenAI API).
- **ORM Translation Service**: Dynamically map parsed AI intents to database-safe Sequelize builder calls (avoids dangerous dynamic code execution/eval).
- **Dual-Stage AI Pipeline**:
  - *Stage 1*: Parses query parameters and intent.
  - *Stage 2*: Re-evaluates raw database JSON outputs alongside user query to generate human-like conversations (with structured fallbacks if API limits hit).
- **Stateful Conversation History Context**: Automatically stores chat logs. Feeds historical dialog turns into the AI pipeline to enable complex multi-turn follow-up questions!
- **High-Performance AI Parse Caching**: Caches parsed natural language query intents (for 1 hour). Repeat queries bypass the slow 2-second LLM step and run in under **5ms against live database data**!
- **Dynamic Excel & CSV Exporter**: Generates flat, formatted files from complex nested database tables automatically:
  - zebra-striped, auto-fit Excel sheets (using `exceljs`).
  - RFC 4180 quote-escaped, tab-flattened CSV files.
- **Aggregated Business Charts APIs**: Specialized aggregates optimized for frontend dashboard charting libraries (revenue monthly trend, category sales share, category stock levels, customer cities, order statuses). Includes a high-performance combined `dashboard-summary` endpoint.
- **REST APIs**: Full implementation of optional endpoints (`/api/products`, `/api/orders`, `/api/reports/sales`) with robust pagination, sorting, filter, and export parameter support.
- **Robust Error Handling & Security**: Passwords hashed with `bcrypt`, endpoints protected by JWT validation, parameterized database queries.

---

## 📂 Project Structure
```
├── config/
│   ├── db.config.js       # Sequelize DB connection details
│   └── swagger.js         # Extended Swagger Open API 3.0 specs
├── controllers/
│   ├── auth.controller.js # Admin Authentication
│   ├── chat.controller.js # Stateful AI chatbot, history, & cache clearing
│   ├── chart.controller.js # [NEW] Business charts analytics data aggregations
│   ├── product.controller.js # Products retrieval REST API
│   ├── order.controller.js   # Orders retrieval REST API
│   └── report.controller.js  # Sales Reports REST API (Paginated, Sorted & Exportable)
├── middleware/
│   ├── auth.middleware.js # Bearer JWT validation & role check
│   └── error.middleware.js # Central error & Sequelize exception formatting
├── models/
│   ├── index.js           # Sequelize initialization & association setup
│   ├── user.model.js      # User model definition
│   ├── product.model.js   # Product model definition
│   ├── customer.model.js  # Customer model definition
│   ├── order.model.js     # Order model definition
│   ├── orderItem.model.js # OrderItem model definition
│   ├── sale.model.js      # Sale model definition
│   └── chatMessage.model.js # [NEW] ChatMessage schema for dialogue logs
├── routes/
│   ├── auth.routes.js     # Authentication routes
│   ├── chat.routes.js     # Chat endpoints, history logs, and cache controls
│   ├── chart.routes.js    # [NEW] Dashboard aggregation analytics routes
│   ├── product.routes.js  # Product REST API (secured)
│   ├── order.routes.js    # Order REST API (secured)
│   └── report.routes.js   # Reports REST API (secured)
├── seeders/
│   └── seed.js            # Table sync & database test-data seeder script
├── services/
│   ├── ai.service.js      # Gemini/OpenAI prompt construction, history context, & synthesis
│   ├── db.service.js      # Dynamic Sequelize ORM query mapper
│   ├── cache.service.js   # [NEW] In-memory AI query parsing caching service
│   ├── csv.service.js     # [NEW] Zero-dependency RFC 4180 CSV builder
│   └── excel.service.js   # Flat Excel generator using ExcelJS
├── .env.example           # Environment template configurations
├── app.js                 # Express Application startup
├── package.json           # Dependencies and scripts configuration
└── BusinessChatbot.postman_collection.json # Extended Postman Collection
```

---

## ⚡ Setup & Installation

### 1. Prerequisites
- **Node.js** (v18 or higher recommended)
- **MySQL Server** (running locally or remotely)
- **AI API Key** (either Google Gemini API Key or OpenAI API Key)

### 2. Install Dependencies
Clone the repository and run:
```bash
npm install
```

### 3. Environment Setup
Copy the `.env.example` file to `.env`:
```bash
cp .env.example .env
```
Open `.env` and configure your credentials:
```ini
# Port and Mode
PORT=5000
NODE_ENV=development

# MySQL DB Settings
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=ai_business_assistant

# JWT Secrets
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=24h

# Provide at least one AI API Key
GEMINI_API_KEY=AIzaSy... # Google Gemini key (Preferred)
# OR
# OPENAI_API_KEY=sk-... # OpenAI key (Alternative)

# Optional model configurations
# GEMINI_MODEL=gemini-1.5-flash
# OPENAI_MODEL=gpt-4o
```

### 4. Database Setup & Seeding
This project comes with an automated seeder that:
1. Connects to your MySQL server.
2. Creates the schema database (`ai_business_assistant`) if it doesn't exist.
3. Synchronizes and creates all required tables.
4. Populates realistic test data:
   - **1 Admin user** (credentials below)
   - **6 Customers** (across cities like Mumbai, Delhi, Bangalore)
   - **10 Products** (with low stock items & under-5000 price points)
   - **10 Orders** with details spanning April and May 2026.
   - **8 Sales records** mapping to completed orders.

To initialize the database and seed the tables, run:
```bash
npm run db:init
```

---

## 🚀 Running the App
Start the development server with live reload:
```bash
npm run dev
```
For production:
```bash
npm start
```
The server will boot and verify database connectivity, listening on port `5000` (or your configured port).

---

## 📖 Swagger API Documentation
Once the server is running, you can access the interactive Swagger OpenAPI 3.0 documentation page directly at:
👉 **[http://localhost:5000/api-docs](http://localhost:5000/api-docs)**

This interactive UI has been fully extended to document the conversation history endpoints, caching clear controls, aggregation analytics paths, pagination/sorting fields, and Excel/CSV download parameters!

---

## 🧪 Testing the APIs (Postman)
1. Open Postman.
2. Click **Import** and select the file `BusinessChatbot.postman_collection.json` inside the project root folder.
3. First execute the **Admin Login** request. The test script in the collection will automatically extract the JWT token and save it to your Postman global variables (`admin_token`).
4. You can now execute any of the pre-loaded **Chatbot Queries**, **History logs**, **Cache purges**, **Dashboard charts**, or **REST APIs** without needing to manually copy-paste the token!

### Credentials for Admin Login:
- **Email**: `admin@example.com`
- **Password**: `password123`

---

## 🤖 Example Queries to Try on `POST /api/chat`
Here are some pre-written prompts you can send to `/api/chat` (ensure the `Authorization` header has your Bearer token and you pass a `session_id` to enable context dialogue):

### Contextual multi-turn follow-ups:
1. User: `“Show products in Electronics”` -> Returns Dell XPS, iPhone 15, Samsung Galaxy, etc.
2. User: `“Which is the cheapest?”` -> AI remembers context and queries cheapest Electronics item (Samsung Galaxy S24).

### Pagination and Sorting queries:
- `“Show products page 2 with limit 3”`
- `“Sort orders by amount descending”`

### Sales & Download queries:
- `“Show total sales this month”` (Returns summary aggregate)
- `“Top selling products”` (Fetches products joined with items, group counts, orders DESC)
- `“Download sales report in Excel”` (Returns binary download file `sales_report_report.xlsx`)
- `“Download sales report in CSV”` (Returns binary download file `sales_report_report.csv`)

---

## 📑 API Endpoints Documentation

### 1. Authentication
* **POST `/api/auth/login`**
  * Body: `{"email": "admin@example.com", "password": "password123"}`
  * Response: Standard JWT Token + Admin profile detail.

### 2. AI Chatbot & History (Protected)
* **POST `/api/chat`**
  * Headers: `Authorization: Bearer <token>`
  * Body: `{"query": "Show total sales this month", "session_id": "sales_thread_1"}`
  * Response: Standard JSON summary, query options details, and raw data; or Binary Export buffer.
* **GET `/api/chat/history`**
  * Query parameters: `session_id`, `limit`, `offset`
* **GET `/api/chat/sessions`**
  * Returns active dialogue sessions for the user.
* **DELETE `/api/chat/session/:session_id`**
  * Deletes chat logs for a specific thread.
* **POST `/api/chat/cache/clear`**
  * Purges the in-memory AI parse cache immediately.

### 3. Business Analytics Charts (Protected)
* **GET `/api/reports/charts/dashboard-summary`**
  * Returns core KPI summaries and aggregated revenue trends, category sales, stock distributions, customer geographic share, and order shares in a single payload.
* **GET `/api/reports/charts/revenue-trend`**
* **GET `/api/reports/charts/category-sales`**
* **GET `/api/reports/charts/stock-levels`**
* **GET `/api/reports/charts/customer-cities`**
* **GET `/api/reports/charts/order-distribution`**

### 4. REST APIs (Protected)
* **GET `/api/products`**
  * Query parameters: `category`, `minPrice`, `maxPrice`, `page`, `limit`, `sortBy`, `sortOrder`
* **GET `/api/orders`**
  * Query parameters: `status`, `page`, `limit`, `sortBy`, `sortOrder`
* **GET `/api/reports/sales`**
  * Query parameters: `startDate`, `endDate`, `page`, `limit`, `sortBy`, `sortOrder`, `format` (`excel` | `csv`)
