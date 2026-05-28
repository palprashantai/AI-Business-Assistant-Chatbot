const { Op } = require('sequelize');
const db = require('../models');

class DBService {
  /**
   * Parse recursive where conditions converting operators to Sequelize Op symbols.
   */
  parseWhere(whereObj) {
    if (!whereObj) return undefined;
    const parsed = {};

    for (const [key, value] of Object.entries(whereObj)) {
      if (value && typeof value === 'object' && 'operator' in value) {
        const { operator, val } = value;
        const opSymbol = this.getOpSymbol(operator);
        if (opSymbol) {
          parsed[key] = { [opSymbol]: val };
        } else {
          parsed[key] = val;
        }
      } else if (value && typeof value === 'object' && !Array.isArray(value)) {
        // Recursive handling for nested where clauses
        parsed[key] = this.parseWhere(value);
      } else {
        parsed[key] = value;
      }
    }
    return parsed;
  }

  /**
   * Helper to map operator string to Sequelize Op symbol.
   */
  getOpSymbol(operator) {
    const mapping = {
      eq: Op.eq,
      ne: Op.ne,
      gt: Op.gt,
      gte: Op.gte,
      lt: Op.lt,
      lte: Op.lte,
      like: Op.like,
      between: Op.between,
      in: Op.in,
      notIn: Op.notIn
    };
    return mapping[operator] || null;
  }

  /**
   * Parse attributes array. If it's a 3-element array: [col, function, alias],
   * it translates it to [sequelize.fn(function, sequelize.col(col)), alias].
   */
  parseAttributes(attributes) {
    if (!attributes || !Array.isArray(attributes)) return undefined;

    return attributes.map(attr => {
      if (Array.isArray(attr)) {
        if (attr.length === 3) {
          const [col, fn, alias] = attr;
          return [db.sequelize.fn(fn, db.sequelize.col(col)), alias];
        } else if (attr.length === 2) {
          const [col, alias] = attr;
          return [col, alias];
        }
      }
      return attr;
    });
  }

  /**
   * Parse includes recursively.
   */
  parseInclude(includeArr) {
    if (!includeArr || !Array.isArray(includeArr)) return undefined;

    return includeArr.map(inc => {
      const TargetModel = db[inc.model];
      if (!TargetModel) {
        throw new Error(`Include Model "${inc.model}" is not defined in Sequelize models.`);
      }

      const parsedInc = {
        model: TargetModel
      };

      if (inc.attributes) {
        parsedInc.attributes = this.parseAttributes(inc.attributes);
      }
      if (inc.where) {
        parsedInc.where = this.parseWhere(inc.where);
      }
      if (inc.include) {
        parsedInc.include = this.parseInclude(inc.include);
      }
      if (typeof inc.required === 'boolean') {
        parsedInc.required = inc.required;
      }

      return parsedInc;
    });
  }

  /**
   * Translates AI parsed query json to ORM options and executes it.
   */
  async executeParsedQuery(aiResponse) {
    const { targetModel, queryType, queryOptions = {}, aggregateField } = aiResponse;

    const Model = db[targetModel];
    if (!Model) {
      throw new Error(`Target Model "${targetModel}" is not defined in Sequelize models.`);
    }

    const sequelizeOptions = {};

    // 1. Where
    if (queryOptions.where) {
      sequelizeOptions.where = this.parseWhere(queryOptions.where);
    }

    // 2. Include
    if (queryOptions.include) {
      sequelizeOptions.include = this.parseInclude(queryOptions.include);
    }

    // 3. Attributes
    if (queryOptions.attributes) {
      
      sequelizeOptions.attributes = this.parseAttributes(queryOptions.attributes);
    }

    // 4. Group
    if (queryOptions.group) {
      sequelizeOptions.group = queryOptions.group;
    }

    // 5. Order
    if (queryOptions.order && Array.isArray(queryOptions.order)) {
      sequelizeOptions.order = queryOptions.order;
    }

    // 6. Limit & Offset
    if (queryOptions.limit !== undefined) {
      sequelizeOptions.limit = parseInt(queryOptions.limit, 10);
    }
    if (queryOptions.offset !== undefined) {
      sequelizeOptions.offset = parseInt(queryOptions.offset, 10);
    }

    // Execute based on queryType
    console.log(`Executing ORM query: ${queryType} on Model ${targetModel} with options:`, JSON.stringify(sequelizeOptions));

    let result;
    switch (queryType) {
      case 'sum':
        if (!aggregateField) throw new Error('aggregateField is required for sum queryType');
        result = await Model.sum(aggregateField, sequelizeOptions);
        // If no records found, sum returns NaN or null; coalesce to 0
        return { value: result || 0 };

      case 'count':
        result = await Model.count(sequelizeOptions);
        return { value: result };

      case 'avg':
        if (!aggregateField) throw new Error('aggregateField is required for avg queryType');
        // Sequelize avg aggregate
        result = await Model.aggregate(aggregateField, 'avg', sequelizeOptions);
        return { value: parseFloat(result || 0).toFixed(2) };

      case 'min':
        if (!aggregateField) throw new Error('aggregateField is required for min queryType');
        result = await Model.min(aggregateField, sequelizeOptions);
        return { value: result || 0 };

      case 'max':
        if (!aggregateField) throw new Error('aggregateField is required for max queryType');
        result = await Model.max(aggregateField, sequelizeOptions);
        return { value: result || 0 };

      case 'findOne':
        result = await Model.findOne(sequelizeOptions);
        return { data: result ? result.get({ plain: true }) : null };

      case 'findAll':
      default:
        result = await Model.findAll(sequelizeOptions);
        return { data: result.map(r => r.get({ plain: true })) };
    }
  }
}

module.exports = new DBService();
