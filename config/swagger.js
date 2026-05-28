const PORT = process.env.PORT || 5000;

module.exports = {
  openapi: '3.0.0',
  info: {
    title: 'AI Business Assistant Chatbot API',
    version: '1.0.0',
    description: 'API documentation for the AI-powered business assistant chatbot backend. Features secure admin authentication, an AI natural language query interface, dynamic Excel report generation, and fully parameterized REST interfaces for business data (products, orders, sales).',
    contact: {
      name: 'API Support'
    }
  },
  servers: [
    {
      url: `http://localhost:${PORT}`,
      description: 'Local Development Server'
    }
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT token in the format: Bearer <token>'
      }
    },
    schemas: {
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: {
            type: 'string',
            format: 'email',
            example: 'admin@example.com'
          },
          password: {
            type: 'string',
            example: 'password123'
          }
        }
      },
      LoginResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Login successful.' },
          token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
          user: {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 1 },
              name: { type: 'string', example: 'Admin User' },
              email: { type: 'string', example: 'admin@example.com' },
              role: { type: 'string', example: 'admin' }
            }
          }
        }
      },
      ChatRequest: {
        type: 'object',
        required: ['query'],
        properties: {
          query: {
            type: 'string',
            example: 'Show total sales this month',
            description: 'The natural language question to ask the business database. Examples: "Top selling products", "Download sales report in Excel", "Show customers from Mumbai", "Low stock products"'
          }
        }
      },
      ChatResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'The total sales for this month is ₹4,68,000.00.' },
          queryDetails: {
            type: 'object',
            properties: {
              targetModel: { type: 'string', example: 'Sale' },
              queryType: { type: 'string', example: 'sum' },
              queryOptions: { type: 'object' }
            }
          },
          data: {
            type: 'array',
            items: {
              type: 'object'
            },
            description: 'The raw query data fetched from the database, or an aggregate value.'
          }
        }
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: { type: 'string', example: 'Access denied. No token provided.' }
        }
      }
    }
  },
  paths: {
    '/api/auth/login': {
      post: {
        summary: 'Admin User Login',
        description: 'Authenticates admin credentials and returns a Bearer JWT token required for all chatbot and data endpoints.',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/LoginRequest'
              }
            }
          }
        },
        responses: {
          200: {
            description: 'Authentication successful',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/LoginResponse'
                }
              }
            }
          },
          400: {
            description: 'Invalid body parameters (missing email/password)',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse'
                }
              }
            }
          },
          401: {
            description: 'Invalid credentials provided',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse'
                }
              }
            }
          }
        }
      }
    },
    '/api/chat': {
      post: {
        summary: 'AI Business Assistant Chatbot Query',
        description: 'Parses a natural language query using AI, executes the resulting parameterized Sequelize ORM query, and returns a natural language response. If a report export is requested (e.g. "Download report"), it returns a beautifully formatted binary Excel sheet.',
        tags: ['Chatbot'],
        security: [
          {
            BearerAuth: []
          }
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ChatRequest'
              }
            }
          }
        },
        responses: {
          200: {
            description: 'Query answered successfully. Can return either a JSON message or binary Excel file depending on the query context.',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ChatResponse'
                }
              },
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': {
                schema: {
                  type: 'string',
                  format: 'binary'
                }
              }
            }
          },
          400: {
            description: 'Empty or invalid chatbot query',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse'
                }
              }
            }
          },
          401: {
            description: 'Unauthorized. Invalid, missing, or expired Bearer JWT token.',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse'
                }
              }
            }
          },
          422: {
            description: 'AI intent parsing failure',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse'
                }
              }
            }
          },
          500: {
            description: 'Database or server execution error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse'
                }
              }
            }
          }
        }
      }
    },
    '/api/products': {
      get: {
        summary: 'Get All Products',
        description: 'Protected REST endpoint to retrieve products with pagination, category filtering, price filtering, and sorting.',
        tags: ['Business Data'],
        security: [
          {
            BearerAuth: []
          }
        ],
        parameters: [
          {
            name: 'category',
            in: 'query',
            schema: { type: 'string' },
            description: 'Filter products by category name (e.g. Electronics, Accessories)'
          },
          {
            name: 'minPrice',
            in: 'query',
            schema: { type: 'number' },
            description: 'Filter products by minimum price'
          },
          {
            name: 'maxPrice',
            in: 'query',
            schema: { type: 'number' },
            description: 'Filter products by maximum price'
          },
          {
            name: 'page',
            in: 'query',
            schema: { type: 'integer', default: 1 },
            description: 'Page number for pagination'
          },
          {
            name: 'limit',
            in: 'query',
            schema: { type: 'integer', default: 10 },
            description: 'Number of items per page'
          },
          {
            name: 'sortBy',
            in: 'query',
            schema: { type: 'string', default: 'id' },
            description: 'Field name to sort by'
          },
          {
            name: 'sortOrder',
            in: 'query',
            schema: { type: 'string', enum: ['ASC', 'DESC'], default: 'ASC' },
            description: 'Sort direction'
          }
        ],
        responses: {
          200: {
            description: 'List of products retrieved successfully'
          },
          401: {
            description: 'Unauthorized'
          }
        }
      }
    },
    '/api/orders': {
      get: {
        summary: 'Get All Orders',
        description: 'Protected REST endpoint to retrieve orders with customer and item details, supports pagination and status filtering.',
        tags: ['Business Data'],
        security: [
          {
            BearerAuth: []
          }
        ],
        parameters: [
          {
            name: 'status',
            in: 'query',
            schema: { type: 'string', enum: ['pending', 'completed', 'cancelled'] },
            description: 'Filter orders by status'
          },
          {
            name: 'page',
            in: 'query',
            schema: { type: 'integer', default: 1 },
            description: 'Page number for pagination'
          },
          {
            name: 'limit',
            in: 'query',
            schema: { type: 'integer', default: 10 },
            description: 'Number of items per page'
          }
        ],
        responses: {
          200: {
            description: 'List of orders retrieved successfully'
          },
          401: {
            description: 'Unauthorized'
          }
        }
      }
    },
    '/api/reports/sales': {
      get: {
        summary: 'Get Sales Report Data',
        description: 'Protected REST endpoint to retrieve sales records within a date range. Supports standard pagination, dynamic sorting, and binary export options.',
        tags: ['Business Data'],
        security: [
          {
            BearerAuth: []
          }
        ],
        parameters: [
          {
            name: 'startDate',
            in: 'query',
            schema: { type: 'string', format: 'date' },
            description: 'Start date filter (YYYY-MM-DD)'
          },
          {
            name: 'endDate',
            in: 'query',
            schema: { type: 'string', format: 'date' },
            description: 'End date filter (YYYY-MM-DD)'
          },
          {
            name: 'page',
            in: 'query',
            schema: { type: 'integer', default: 1 },
            description: 'Page number for pagination'
          },
          {
            name: 'limit',
            in: 'query',
            schema: { type: 'integer', default: 10 },
            description: 'Number of items per page'
          },
          {
            name: 'sortBy',
            in: 'query',
            schema: { type: 'string', enum: ['id', 'total', 'created_at'], default: 'created_at' },
            description: 'Field to sort by'
          },
          {
            name: 'sortOrder',
            in: 'query',
            schema: { type: 'string', enum: ['ASC', 'DESC'], default: 'DESC' },
            description: 'Sort order (ASC or DESC)'
          },
          {
            name: 'format',
            in: 'query',
            schema: { type: 'string', enum: ['excel', 'csv'] },
            description: 'If specified, downloads the report as a formatted Excel or CSV sheet instead of JSON'
          }
        ],
        responses: {
          200: {
            description: 'Sales report data retrieved successfully. Returns either JSON metrics or file downloads depending on format query parameter.'
          },
          401: {
            description: 'Unauthorized'
          }
        }
      }
    },
    '/api/chat/history': {
      get: {
        summary: 'Get Chat Session History',
        description: 'Protected endpoint to retrieve the list of conversation messages belonging to a specific session ID.',
        tags: ['Chatbot History'],
        security: [
          {
            BearerAuth: []
          }
        ],
        parameters: [
          {
            name: 'session_id',
            in: 'query',
            schema: { type: 'string', default: 'default' },
            description: 'Unique chat session key'
          },
          {
            name: 'limit',
            in: 'query',
            schema: { type: 'integer', default: 50 },
            description: 'Limit results'
          },
          {
            name: 'offset',
            in: 'query',
            schema: { type: 'integer', default: 0 },
            description: 'Offset results'
          }
        ],
        responses: {
          200: {
            description: 'List of messages for this session retrieved successfully'
          },
          401: {
            description: 'Unauthorized'
          }
        }
      }
    },
    '/api/chat/sessions': {
      get: {
        summary: 'Get Active Chat Sessions',
        description: 'Protected endpoint to retrieve all unique active chat session threads belonging to the logged-in user.',
        tags: ['Chatbot History'],
        security: [
          {
            BearerAuth: []
          }
        ],
        responses: {
          200: {
            description: 'List of unique chat sessions and their last message summaries retrieved successfully'
          },
          401: {
            description: 'Unauthorized'
          }
        }
      }
    },
    '/api/chat/session/{session_id}': {
      delete: {
        summary: 'Clear Chat Session',
        description: 'Protected endpoint to delete all conversation history associated with a specific session ID.',
        tags: ['Chatbot History'],
        security: [
          {
            BearerAuth: []
          }
        ],
        parameters: [
          {
            name: 'session_id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            description: 'Unique chat session key to delete'
          }
        ],
        responses: {
          200: {
            description: 'Chat session deleted successfully'
          },
          401: {
            description: 'Unauthorized'
          }
        }
      }
    },
    '/api/chat/cache/clear': {
      post: {
        summary: 'Clear AI Parse Cache',
        description: 'Protected endpoint to manually flush the in-memory cache holding parsed AI query interpretations.',
        tags: ['Chatbot Cache'],
        security: [
          {
            BearerAuth: []
          }
        ],
        responses: {
          200: {
            description: 'AI response cache cleared successfully'
          },
          401: {
            description: 'Unauthorized'
          }
        }
      }
    },
    '/api/reports/charts/dashboard-summary': {
      get: {
        summary: 'Get Dashboard Aggregated Summaries',
        description: 'Protected endpoint returning a unified compiled analytics payload. Provides aggregated revenue trends, category sales, stock distributions, customer cities, and order status share in a single high-performance query.',
        tags: ['Business Charts & Analytics'],
        security: [
          {
            BearerAuth: []
          }
        ],
        responses: {
          200: {
            description: 'Dashboard aggregated chart summaries retrieved successfully'
          },
          401: {
            description: 'Unauthorized'
          }
        }
      }
    },
    '/api/reports/charts/revenue-trend': {
      get: {
        summary: 'Get Sales Revenue Trends',
        description: 'Protected endpoint to retrieve sales revenue aggregated monthly.',
        tags: ['Business Charts & Analytics'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'Sales trends retrieved successfully' }
        }
      }
    },
    '/api/reports/charts/category-sales': {
      get: {
        summary: 'Get Category Sales Analytics',
        description: 'Protected endpoint to retrieve sales volume and revenue by category.',
        tags: ['Business Charts & Analytics'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'Category sales analytics retrieved successfully' }
        }
      }
    },
    '/api/reports/charts/stock-levels': {
      get: {
        summary: 'Get Category Stock Distribution',
        description: 'Protected endpoint to retrieve total stock volume by category.',
        tags: ['Business Charts & Analytics'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'Category stock distributions retrieved successfully' }
        }
      }
    },
    '/api/reports/charts/customer-cities': {
      get: {
        summary: 'Get Customer Counts by City',
        description: 'Protected endpoint to retrieve geographical customer distributions.',
        tags: ['Business Charts & Analytics'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'Geographical customer counts retrieved successfully' }
        }
      }
    },
    '/api/reports/charts/order-distribution': {
      get: {
        summary: 'Get Order Status Distribution',
        description: 'Protected endpoint to retrieve order share grouped by processing status.',
        tags: ['Business Charts & Analytics'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'Order share counts retrieved successfully' }
        }
      }
    }
  }
};
