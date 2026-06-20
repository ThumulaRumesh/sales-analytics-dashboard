/**
 * A highly robust, zero-dependency CSV Parser and Analyzer
 * Matches standard CSV RFC-4180 parsing characteristics (quoted strings, escaped double-quotes, custom line ends).
 */

export interface CustomCSVData {
  fileName: string;
  fileSize: string;
  headers: string[];
  rows: Record<string, string>[];
  numericColumns: string[];
  categoricalColumns: string[];
  selectedXAxis: string;
  selectedYAxis: string;
}

/**
 * Parses double-quoted CSV text correctly.
 */
export function parseCSVString(text: string): string[][] {
  const result: string[][] = [];
  let row: string[] = [""];
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        // Escaped quote: "" inside quotes becomes "
        row[row.length - 1] += '"';
        i++; // skip next char
      } else {
        // Toggle quote block
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      row.push("");
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      result.push(row);
      row = [""];
    } else {
      row[row.length - 1] += char;
    }
  }

  // Add the last row if it contains values
  if (row.length > 1 || row[0] !== "") {
    result.push(row);
  }

  return result.filter(r => r.some(cell => cell.trim() !== ""));
}

/**
 * Analyzes parsed CSV rows to classify columns.
 */
export function analyzeCSV(fileName: string, fileSizeInBytes: number, rawRows: string[][]): CustomCSVData {
  if (rawRows.length === 0) {
    throw new Error("The CSV file appears to be empty.");
  }

  const headers = rawRows[0].map((h, i) => h.trim() || `Column_${i + 1}`);
  const dataRows = rawRows.slice(1);

  // Map rows to clean keyed objects
  const rows = dataRows.map((row) => {
    const obj: Record<string, string> = {};
    headers.forEach((header, index) => {
      obj[header] = (row[index] !== undefined ? row[index] : "").trim();
    });
    return obj;
  });

  const numericColumns: string[] = [];
  const categoricalColumns: string[] = [];

  // Analyze each column's datatype
  headers.forEach((header) => {
    let numericHits = 0;
    let populatedHits = 0;

    rows.forEach((row) => {
      const val = row[header];
      if (val !== "") {
        populatedHits++;
        // Strip common currency qualifiers like $, € or % sign to check numeric behavior
        const cleanVal = val.replace(/[$,€%]/g, "").trim();
        if (cleanVal !== "" && !isNaN(Number(cleanVal))) {
          numericHits++;
        }
      }
    });

    // If more than 75% of populated cells are numbers, classify as numeric
    if (populatedHits > 0 && (numericHits / populatedHits) > 0.75) {
      numericColumns.push(header);
    } else {
      categoricalColumns.push(header);
    }
  });

  // Pick smart defaults for X and Y axes
  // Y-axis should prefer numerical columns
  // X-axis should prefer categorical or date-named columns
  let selectedYAxis = numericColumns[0] || headers[headers.length - 1] || "";
  let selectedXAxis = "";

  // Try to find a date or ID column for X
  const lowerHeaders = headers.map(h => h.toLowerCase());
  const dateIndex = lowerHeaders.findIndex(h => h.includes("date") || h.includes("day") || h.includes("time"));
  const catIndex = lowerHeaders.findIndex(h => h.includes("name") || h.includes("product") || h.includes("category") || h.includes("label"));

  if (dateIndex !== -1) {
    selectedXAxis = headers[dateIndex];
  } else if (catIndex !== -1) {
    selectedXAxis = headers[catIndex];
  } else {
    // default to first categorical, or first header
    selectedXAxis = categoricalColumns[0] || headers[0] || "";
  }

  // Make sure they are not the exact same column if possible
  if (selectedXAxis === selectedYAxis && headers.length > 1) {
    if (selectedXAxis === headers[0]) {
      selectedYAxis = headers[1];
    } else {
      selectedXAxis = headers[0];
    }
  }

  // Format File Size helper
  let sizeStr = `${fileSizeInBytes} B`;
  if (fileSizeInBytes > 1024 * 1024) {
    sizeStr = `${(fileSizeInBytes / (1024 * 1024)).toFixed(2)} MB`;
  } else if (fileSizeInBytes > 1024) {
    sizeStr = `${(fileSizeInBytes / 1024).toFixed(1)} KB`;
  }

  return {
    fileName,
    fileSize: sizeStr,
    headers,
    rows,
    numericColumns,
    categoricalColumns,
    selectedXAxis,
    selectedYAxis,
  };
}
