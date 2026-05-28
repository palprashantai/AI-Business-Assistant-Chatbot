class CSVService {
  /**
   * Helper to flatten nested object keys (similar to ExcelService)
   */
  flattenObject(obj, parentKey = '', res = {}) {
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        const propName = parentKey ? `${parentKey}_${key}` : key;
        
        if (Array.isArray(obj[key])) {
          res[propName] = obj[key].map(item => {
            return item.name || item.id || JSON.stringify(item);
          }).join(', ');
        } else if (obj[key] && typeof obj[key] === 'object' && !(obj[key] instanceof Date)) {
          this.flattenObject(obj[key], propName, res);
        } else {
          res[propName] = obj[key];
        }
      }
    }
    return res;
  }

  /**
   * Format header names from keys (e.g. "order_Customer_name" -> "Order Customer Name")
   */
  formatHeaderName(key) {
    return key
      .split('_')
      .map(word => {
        if (!word) return '';
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .filter(Boolean)
      .join(' ');
  }

  /**
   * Escape fields according to RFC 4180 rules
   */
  escapeCSVField(value) {
    if (value === null || value === undefined) {
      return '';
    }

    if (value instanceof Date) {
      // Return ISO date/time format nicely formatted
      return value.toISOString().replace('T', ' ').substring(0, 19);
    }

    let str = value.toString();

    // Check if the field needs quoting (contains commas, quotes, or newlines)
    const needsQuoting = str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r');

    if (needsQuoting) {
      // Escape double quotes by doubling them
      str = str.replace(/"/g, '""');
      return `"${str}"`;
    }

    return str;
  }

  /**
   * Generates a CSV string from database output.
   */
  async generateReport(dataList) {
    if (!dataList || dataList.length === 0) {
      return 'No data matches the requested query parameters.\r\n';
    }

    // 1. Flatten all rows
    const flattenedRows = dataList.map(row => this.flattenObject(row));

    // 2. Identify all unique columns
    const columnsSet = new Set();
    flattenedRows.forEach(row => {
      Object.keys(row).forEach(k => columnsSet.add(k));
    });
    const columnKeys = Array.from(columnsSet);

    // 3. Generate Header Row
    const headers = columnKeys.map(key => this.formatHeaderName(key));
    const headerLine = headers.map(h => this.escapeCSVField(h)).join(',');

    // 4. Generate Data Rows
    const dataLines = flattenedRows.map(row => {
      return columnKeys.map(key => this.escapeCSVField(row[key])).join(',');
    });

    // 5. Combine with CRLF endings (\r\n)
    return [headerLine, ...dataLines].join('\r\n') + '\r\n';
  }
}

module.exports = new CSVService();
