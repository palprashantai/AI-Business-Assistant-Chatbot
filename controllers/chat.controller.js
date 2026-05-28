const aiService = require('../services/ai.service.js');
const dbService = require('../services/db.service.js');
const excelService = require('../services/excel.service.js');
const csvService = require('../services/csv.service.js');
const cacheService = require('../services/cache.service.js');
const db = require('../models');

exports.handleChat = async (req, res, next) => {
  try {
    const { query, session_id = 'default' } = req.body;
    const userId = req.user.id; // From authMiddleware

    if (!query || query.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Chat query cannot be empty. Please provide a question or request.'
      });
    }

    // 1. Fetch recent conversation history context (limit to last 10 messages)
    const historyMessages = await db.ChatMessage.findAll({
      where: { user_id: userId, session_id: session_id },
      order: [['id', 'ASC']],
      limit: 10
    });

    const formattedHistory = historyMessages.map(m => ({
      sender: m.sender,
      message: m.message
    }));

    // 2. Caching AI parsed query translation step
    const cacheKey = `intent:${query.trim().toLowerCase()}`;
    let aiResponse = cacheService.get(cacheKey);

    if (aiResponse) {
      console.log(`Cache HIT for AI Query Translation: "${query}"`);
    } else {
      console.log(`Cache MISS for AI Query Translation: "${query}". Requesting LLM parse...`);
      try {
        aiResponse = await aiService.parseQuery(query, formattedHistory);
        // Cache parsed intent translation for 1 hour (3600 seconds)
        if (aiResponse && aiResponse.intent !== 'unknown') {
          cacheService.set(cacheKey, aiResponse, 3600);
        }
      } catch (error) {
        console.error('AI parsing error:', error);
        return res.status(422).json({
          success: false,
          error: 'AI was unable to parse the search query. Please try phrasing it differently.',
          details: error.message
        });
      }
    }

    console.log('AI parsed intent:', JSON.stringify(aiResponse, null, 2));

    if (aiResponse.intent === 'unknown') {
      const assistantMsg = "I'm sorry, I couldn't understand that query. You can ask me about products, stock levels, sales, customers, and orders. Or request reports like 'Download monthly sales report'.";
      
      // Save interaction in ChatMessage database
      await db.ChatMessage.create({
        user_id: userId,
        session_id: session_id,
        sender: 'user',
        message: query
      });
      await db.ChatMessage.create({
        user_id: userId,
        session_id: session_id,
        sender: 'assistant',
        message: assistantMsg
      });

      return res.status(200).json({
        success: true,
        message: assistantMsg,
        data: null
      });
    }

    let dbResult;
    try {
      dbResult = await dbService.executeParsedQuery(aiResponse);
    } catch (error) {
      console.error('Database execution error:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to retrieve data from the database.',
        details: error.message
      });
    }

    // 3. Save User Query in database
    await db.ChatMessage.create({
      user_id: userId,
      session_id: session_id,
      sender: 'user',
      message: query
    });

    // 4. Handle Report Downloads (Excel vs CSV)
    if (aiResponse.intent === 'report') {
      try {
        const title = aiResponse.reportTitle || 'Report';
        const reportData = dbResult.data ? dbResult.data : [{ [aiResponse.aggregateField || 'result']: dbResult.value }];
        
        // Detect if CSV format is requested
        const isCsv = query.toLowerCase().includes('csv');

        if (isCsv) {
          console.log(`Generating CSV file for "${title}" with ${reportData.length} records.`);
          const csvString = await csvService.generateReport(reportData);
          const filename = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_report.csv`;

          res.setHeader('Content-Type', 'text/csv');
          res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
          
          const assistantMsg = `Generating CSV Report: ${filename}`;
          // Save assistant message to database
          await db.ChatMessage.create({
            user_id: userId,
            session_id: session_id,
            sender: 'assistant',
            message: assistantMsg
          });

          return res.status(200).send(csvString);
        } else {
          // Standard Excel Report
          console.log(`Generating Excel file for "${title}" with ${reportData.length} records.`);
          const excelBuffer = await excelService.generateReport(reportData, title);
          const filename = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_report.xlsx`;

          res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
          res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
          
          const assistantMsg = `Generating Excel Report: ${filename}`;
          // Save assistant message to database
          await db.ChatMessage.create({
            user_id: userId,
            session_id: session_id,
            sender: 'assistant',
            message: assistantMsg
          });

          return res.status(200).send(excelBuffer);
        }
      } catch (exportError) {
        console.error('Error generating export report:', exportError);
        return res.status(500).json({
          success: false,
          error: 'Failed to generate report export.',
          details: exportError.message
        });
      }
    }

    // 5. Normal text query: Generate synthesized natural language response
    let nlResponse;
    try {
      nlResponse = await aiService.generateNaturalResponse(query, dbResult, aiResponse, formattedHistory);
    } catch (nlError) {
      console.error('Error generating natural language response:', nlError);
      nlResponse = aiService.fallbackNlFormat(dbResult, aiResponse);
    }

    // Save assistant message in database
    await db.ChatMessage.create({
      user_id: userId,
      session_id: session_id,
      sender: 'assistant',
      message: nlResponse
    });

    return res.status(200).json({
      success: true,
      message: nlResponse,
      queryDetails: {
        targetModel: aiResponse.targetModel,
        queryType: aiResponse.queryType,
        queryOptions: aiResponse.queryOptions
      },
      data: dbResult.data !== undefined ? dbResult.data : dbResult.value
    });

  } catch (error) {
    next(error);
  }
};

// GET /api/chat/history
exports.getHistory = async (req, res, next) => {
  try {
    const { session_id = 'default', limit = 50, offset = 0 } = req.query;
    const userId = req.user.id;

    const messages = await db.ChatMessage.findAll({
      where: { user_id: userId, session_id: session_id },
      order: [['id', 'ASC']],
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10)
    });

    return res.status(200).json({
      success: true,
      session_id,
      count: messages.length,
      data: messages
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/chat/sessions
exports.getSessions = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Retrieve unique session IDs with their most recent message
    const sessions = await db.ChatMessage.findAll({
      where: { user_id: userId },
      attributes: [
        'session_id',
        [db.Sequelize.fn('MAX', db.Sequelize.col('created_at')), 'last_message_at']
      ],
      group: ['session_id'],
      order: [[db.Sequelize.literal('last_message_at'), 'DESC']]
    });

    // Hydrate the sessions with the actual last message content
    const sessionList = [];
    for (const session of sessions) {
      const sessionId = session.session_id;
      const lastMsg = await db.ChatMessage.findOne({
        where: { user_id: userId, session_id: sessionId },
        order: [['created_at', 'DESC'], ['id', 'DESC']]
      });

      sessionList.push({
        session_id: sessionId,
        last_message_at: session.getDataValue('last_message_at'),
        last_message: lastMsg ? lastMsg.message : ''
      });
    }

    return res.status(200).json({
      success: true,
      count: sessionList.length,
      data: sessionList
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/chat/session/:session_id
exports.clearSession = async (req, res, next) => {
  try {
    const { session_id } = req.params;
    const userId = req.user.id;

    await db.ChatMessage.destroy({
      where: { user_id: userId, session_id: session_id }
    });

    return res.status(200).json({
      success: true,
      message: `Chat history cleared successfully for session: "${session_id}".`
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/chat/cache/clear
exports.clearCache = async (req, res, next) => {
  try {
    cacheService.clear();
    return res.status(200).json({
      success: true,
      message: 'AI response cache cleared successfully.'
    });
  } catch (error) {
    next(error);
  }
};
