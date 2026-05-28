const ExcelJS = require('exceljs');

class ExcelService {
  /**
   * Helper to flatten nested object keys
   */
  flattenObject(obj, parentKey = '', res = {}) {
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        const propName = parentKey ? `${parentKey}_${key}` : key;
        
        // Skip associations that are arrays (like OrderItems inside Order) - we'll represent them in detail if needed,
        // but for a flat report, we skip arrays or serialize them as string.
        if (Array.isArray(obj[key])) {
          res[propName] = obj[key].map(item => {
            // simple serialization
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
        // Skip common auxiliary words if desired, but capitalize others
        if (!word) return '';
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .filter(Boolean)
      .join(' ');
  }

  /**
   * Generates a styled Excel workbook from database output.
   * Returns a buffer that can be sent as response.
   */
  async generateReport(dataList, reportTitle = 'Business Report') {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(reportTitle.substring(0, 30)); // Max 31 chars for sheet name

    // Set page options
    worksheet.views = [{ showGridLines: true }];

    // Handle empty data case
    if (!dataList || dataList.length === 0) {
      worksheet.addRow([reportTitle]);
      worksheet.addRow(['No data matches the requested query parameters.']);
      worksheet.getCell('A1').font = { size: 16, bold: true };
      
      const buffer = await workbook.xlsx.writeBuffer();
      return buffer;
    }

    // 1. Flatten all data rows
    const flattenedRows = dataList.map(row => this.flattenObject(row));

    // 2. Identify all columns
    const columnsSet = new Set();
    flattenedRows.forEach(row => {
      Object.keys(row).forEach(k => columnsSet.add(k));
    });
    const columnKeys = Array.from(columnsSet);

    // 3. Define headers and columns mapping
    worksheet.columns = columnKeys.map(key => {
      return {
        header: this.formatHeaderName(key),
        key: key,
        width: 15 // Default, will auto-adjust later
      };
    });

    // 4. Style the Header Row
    const headerRow = worksheet.getRow(1);
    headerRow.height = 30;
    headerRow.eachCell((cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1F497D' } // Navy blue accent
      };
      cell.font = {
        name: 'Segoe UI',
        size: 11,
        bold: true,
        color: { argb: 'FFFFFFFF' }
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: 'center',
        wrapText: true
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFD9D9D9' } },
        bottom: { style: 'medium', color: { argb: 'FF1F497D' } },
        left: { style: 'thin', color: { argb: 'FFD9D9D9' } },
        right: { style: 'thin', color: { argb: 'FFD9D9D9' } }
      };
    });

    // 5. Add Data Rows
    flattenedRows.forEach((row, index) => {
      const addedRow = worksheet.addRow(row);
      addedRow.height = 20;

      // Style every cell in data row
      addedRow.eachCell((cell, colNumber) => {
        const key = columnKeys[colNumber - 1];
        const val = cell.value;

        // Base fonts
        cell.font = {
          name: 'Segoe UI',
          size: 10
        };

        // Alignments
        if (typeof val === 'number') {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
          // Number formatting for currencies/totals
          if (key.toLowerCase().includes('price') || key.toLowerCase().includes('total') || key.toLowerCase().includes('amount') || key.toLowerCase().includes('revenue')) {
            cell.numFmt = '₹#,##0.00'; // Rupee currency formatting or simple currency
          } else {
            cell.numFmt = '#,##0';
          }
        } else if (val instanceof Date) {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
          cell.numFmt = 'yyyy-mm-dd hh:mm:ss';
        } else {
          cell.alignment = { horizontal: 'left', vertical: 'middle' };
        }

        // Zebra striping (alternate row background)
        if (index % 2 === 1) {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF9FAFB' } // very light gray
          };
        }

        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE9ECEF' } },
          bottom: { style: 'thin', color: { argb: 'FFE9ECEF' } },
          left: { style: 'thin', color: { argb: 'FFE9ECEF' } },
          right: { style: 'thin', color: { argb: 'FFE9ECEF' } }
        };
      });
    });

    // 6. Auto-adjust columns widths based on contents
    worksheet.columns.forEach((column) => {
      let maxLen = 0;
      // Header length
      maxLen = Math.max(maxLen, column.header ? column.header.toString().length : 0);

      // Rows lengths
      column.eachCell({ includeEmpty: false }, (cell) => {
        let cellVal = cell.value;
        if (cellVal instanceof Date) {
          maxLen = Math.max(maxLen, 19);
        } else if (cellVal !== null && cellVal !== undefined) {
          // Add some buffer for currency format symbols
          let len = cellVal.toString().length;
          if (column.key.toLowerCase().includes('price') || column.key.toLowerCase().includes('total') || column.key.toLowerCase().includes('amount')) {
            len += 3;
          }
          maxLen = Math.max(maxLen, len);
        }
      });
      column.width = Math.max(maxLen + 4, 12); // min width 12
    });

    // Return final workbook buffer
    const buffer = await workbook.xlsx.writeBuffer();
    return buffer;
  }
}

module.exports = new ExcelService();
