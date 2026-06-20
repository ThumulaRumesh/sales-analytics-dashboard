import React, { useState, useMemo } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  LineChart,
  Line,
} from "recharts";
import {
  TrendingUp,
  Sliders,
  Database,
  BarChart2,
  Table,
  SlidersHorizontal,
  FileCheck,
  RotateCcw,
  Search,
  Download,
  Percent,
  ChevronLeft,
  ChevronRight,
  Info,
  Layers,
  ArrowUpDown,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { CustomCSVData } from "../utils/csvHelper";

interface CustomCSVVisualizerProps {
  customData: CustomCSVData;
  onUpdateCSVData: (data: CustomCSVData) => void;
  onClearCustomCSV: () => void;
}

type AggregationMode = "sum" | "avg" | "count";
type ChartType = "bar" | "line" | "area";

export const CustomCSVVisualizer: React.FC<CustomCSVVisualizerProps> = ({
  customData,
  onUpdateCSVData,
  onClearCustomCSV,
}) => {
  const [aggMode, setAggMode] = useState<AggregationMode>("sum");
  const [chartType, setChartType] = useState<ChartType>("bar");
  const [searchQuery, setSearchQuery] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  // 1. Group and aggregate CSV rows based on selected columns & mode
  const aggregatedData = useMemo(() => {
    const colX = customData.selectedXAxis;
    const colY = customData.selectedYAxis;

    if (!colX) return [];

    const groups: Record<string, { key: string; sum: number; count: number }> = {};

    customData.rows.forEach((row) => {
      const rawX = row[colX];
      const xKey = rawX === undefined || rawX === "" ? "Blank/Unknown" : String(rawX);

      let numericVal = 0;
      if (colY) {
        const rawY = row[colY] || "";
        const cleanY = rawY.replace(/[$,€%]/g, "").trim();
        const parsed = parseFloat(cleanY);
        numericVal = isNaN(parsed) ? 0 : parsed;
      }

      if (!groups[xKey]) {
        groups[xKey] = { key: xKey, sum: 0, count: 0 };
      }

      groups[xKey].sum += numericVal;
      groups[xKey].count += 1;
    });

    const result = Object.values(groups).map((g) => {
      let val = 0;
      if (aggMode === "sum") {
        val = g.sum;
      } else if (aggMode === "avg") {
        val = g.count > 0 ? g.sum / g.count : 0;
      } else {
        val = g.count;
      }

      return {
        name: g.key,
        value: Number(val.toFixed(2)),
        rowCount: g.count,
      };
    });

    // Sort descending by default to show top items
    return result.sort((a, b) => b.value - a.value);
  }, [customData.rows, customData.selectedXAxis, customData.selectedYAxis, aggMode]);

  // Take top items for visualization to maintain chart responsiveness
  const chartData = useMemo(() => {
    // If we have too many categories, slice to top 20 to prevent clutter, and option to aggregate others
    if (aggregatedData.length > 20) {
      const shown = aggregatedData.slice(0, 19);
      const others = aggregatedData.slice(19);
      const otherValue = others.reduce((sum, item) => sum + item.value, 0);
      const otherCount = others.reduce((sum, item) => sum + item.rowCount, 0);

      shown.push({
        name: "Other Columns Combined",
        value: Number(otherValue.toFixed(2)),
        rowCount: otherCount,
      });
      return shown;
    }
    return aggregatedData;
  }, [aggregatedData]);

  // 2. Computed general metrics of selected numeric columns or rows
  const generalStats = useMemo(() => {
    let sum = 0;
    let min = Infinity;
    let max = -Infinity;
    let validCount = 0;

    const colY = customData.selectedYAxis;
    if (!colY) {
      return { totalRows: customData.rows.length, sum: 0, avg: 0, min: 0, max: 0 };
    }

    customData.rows.forEach((row) => {
      const rawVal = row[colY] || "";
      const cleanVal = rawVal.replace(/[$,€%]/g, "").trim();
      const parsed = parseFloat(cleanVal);
      if (!isNaN(parsed)) {
        sum += parsed;
        if (parsed < min) min = parsed;
        if (parsed > max) max = parsed;
        validCount++;
      }
    });

    return {
      totalRows: customData.rows.length,
      sum: Number(sum.toFixed(2)),
      avg: validCount > 0 ? Number((sum / validCount).toFixed(2)) : 0,
      min: min === Infinity ? 0 : Number(min.toFixed(2)),
      max: max === -Infinity ? 0 : Number(max.toFixed(2)),
    };
  }, [customData.rows, customData.selectedYAxis]);

  // 3. Table Rows search & sorting handlers
  const filteredRows = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return customData.rows;

    return customData.rows.filter((row) =>
      Object.values(row).some((val) => String(val).toLowerCase().includes(query))
    );
  }, [customData.rows, searchQuery]);

  const sortedRows = useMemo(() => {
    if (!sortField) return filteredRows;

    return [...filteredRows].sort((a, b) => {
      const valA = a[sortField] || "";
      const valB = b[sortField] || "";

      // Try numeric sort
      const numA = parseFloat(valA.replace(/[$,€%]/g, ""));
      const numB = parseFloat(valB.replace(/[$,€%]/g, ""));

      if (!isNaN(numA) && !isNaN(numB)) {
        return sortAsc ? numA - numB : numB - numA;
      }

      // String fallback alphabetic comparison
      return sortAsc
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [filteredRows, sortField, sortAsc]);

  const totalItems = sortedRows.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;

  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, currentPage, pageSize]);

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  // Export fully filtered search results as formatted CSV
  const exportFilteredCSV = () => {
    if (filteredRows.length === 0) return;

    const csvContent = [
      customData.headers.join(","),
      ...filteredRows.map((row) =>
        customData.headers
          .map((h) => {
            const cell = row[h] || "";
            // Escape cell double quotes and enclose if commas exist
            if (cell.includes(",") || cell.includes('"') || cell.includes("\n")) {
              return `"${cell.replace(/"/g, '""')}"`;
            }
            return cell;
          })
          .join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Filtered_Analytics_${customData.fileName}`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Pie chart accent colors palette
  const DOUGHNUT_COLORS = [
    "#3B82F6", // blue
    "#8B5CF6", // violet/purple
    "#EC4899", // pink
    "#10B981", // emerald
    "#F59E0B", // amber
    "#06B6D4", // cyan
    "#EF4444", // red
    "#14B8A6", // teal
  ];

  return (
    <div className="space-y-6" id="custom-csv-visualizer-main">
      {/* File Details Success bar */}
      <div className="p-4 bg-white/[0.02] rounded-2xl border border-white/[0.08] backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start space-x-3.5">
          <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 text-[#3B82F6] rounded-xl shrink-0">
            <FileCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold text-white tracking-tight">
                {customData.fileName}
              </h4>
              <span className="text-[10px] font-mono tracking-wide bg-white/[0.04] text-[#94A3B8] border border-white/[0.08] px-2 py-0.5 rounded-full font-bold">
                {customData.fileSize}
              </span>
            </div>
            <p className="text-xs text-[#94A3B8] leading-normal mt-0.5">
              Successfully parsed <strong className="text-white font-semibold font-mono">{customData.rows.length} rows</strong> with <strong className="text-white font-semibold font-mono">{customData.headers.length} columns</strong>
            </p>
          </div>
        </div>
        <button
          onClick={onClearCustomCSV}
          className="flex items-center space-x-1.5 px-4 py-2 bg-white/[0.03] border border-white/[0.08] hover:bg-white/[0.08] text-slate-300 hover:text-white rounded-xl text-xs font-bold transition-all cursor-pointer self-start md:self-auto"
        >
          <RotateCcw className="h-3.5 w-3.5 text-[#3B82F6]" />
          <span>Exit Custom CSV Mode</span>
        </button>
      </div>

      {/* Axis & Map Configuration controls dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6" id="controls-panel-container">
        {/* Left Options Controller form */}
        <div className="lg:col-span-1 bg-white/[0.02] border border-white/[0.08] rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-1.5 border-b border-white/[0.06] pb-3 mb-1">
            <SlidersHorizontal className="h-4 w-4 text-[#3B82F6]" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-white">
              Axis & Aggregations
            </span>
          </div>

          {/* X Axis column picker */}
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase font-bold text-[#94A3B8] font-mono tracking-wider flex items-center justify-between">
              <span>X-Axis (Label Group)</span>
              <span className="text-[9px] text-[#3B82F6] font-bold">Categorical</span>
            </label>
            <select
              value={customData.selectedXAxis}
              onChange={(e) =>
                onUpdateCSVData({ ...customData, selectedXAxis: e.target.value })
              }
              className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#3B82F6]"
            >
              {customData.headers.map((h) => (
                <option key={h} value={h} className="bg-[#0B0E14] text-white">
                  {h}
                </option>
              ))}
            </select>
          </div>

          {/* Y Axis column picker */}
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase font-bold text-[#94A3B8] font-mono tracking-wider flex items-center justify-between">
              <span>Y-Axis (Metrics)</span>
              <span className="text-[9px] text-emerald-400 font-bold">Numeric</span>
            </label>
            <select
              value={customData.selectedYAxis}
              onChange={(e) =>
                onUpdateCSVData({ ...customData, selectedYAxis: e.target.value })
              }
              className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#3B82F6]"
            >
              <option value="" className="bg-[#0B0E14] text-gray-400">
                -- No numeric column (Count rows only) --
              </option>
              {customData.headers.map((h) => {
                const isNum = customData.numericColumns.includes(h);
                return (
                  <option key={h} value={h} className="bg-[#0B0E14] text-white">
                    {h} {isNum ? "📊" : "🔤"}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Aggregator selector */}
          {customData.selectedYAxis && (
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold text-[#94A3B8] font-mono tracking-wider">
                Aggregation Mode
              </label>
              <div className="grid grid-cols-3 bg-black/40 border border-white/[0.08] p-1 rounded-xl">
                {(["sum", "avg", "count"] as AggregationMode[]).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setAggMode(mode)}
                    className={`py-1 rounded-lg text-[10px] font-bold uppercase transition-all whitespace-nowrap cursor-pointer ${
                      aggMode === mode
                        ? "bg-[#3B82F6] text-white shadow-sm"
                        : "text-[#94A3B8] hover:text-white"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Chart Style Switcher */}
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold text-[#94A3B8] font-mono tracking-wider">
              Visual Display
            </label>
            <div className="grid grid-cols-3 bg-black/40 border border-white/[0.08] p-1 rounded-xl">
              {(["bar", "line", "area"] as ChartType[]).map((type) => (
                <button
                  key={type}
                  onClick={() => setChartType(type)}
                  className={`py-1 rounded-lg text-[10px] font-bold uppercase transition-all whitespace-nowrap cursor-pointer ${
                    chartType === type
                      ? "bg-white/[0.05] text-white border border-white/[0.08]"
                      : "text-[#94A3B8] hover:text-white"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Prompt warning if matching text elements */}
          {!customData.numericColumns.includes(customData.selectedYAxis) && customData.selectedYAxis && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/15 rounded-xl flex items-start space-x-2 text-[10px] text-amber-300 font-mono leading-normal">
              <Info className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
              <span>
                Note: Selected column contains text, some non-numeric values will fall back to 0.
              </span>
            </div>
          )}
        </div>

        {/* Dynamic Chart Screen view */}
        <div className="lg:col-span-3 bg-white/[0.02] border border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <div>
              <span className="text-[10px] font-extrabold uppercase text-[#3B82F6] tracking-wider bg-[#3B82F6]/10 border border-[#3B82F6]/20 px-2.5 py-0.5 rounded">
                Dynamic Aggregated Chart Trend
              </span>
              <h4 className="text-base font-bold text-white tracking-tight mt-1.5 flex items-center gap-1.5">
                <span>Value Breakdown:</span>
                <span className="text-[#3B82F6] font-mono">
                  {customData.selectedXAxis} Grouped by {customData.selectedYAxis || "Row Frequency"} ({aggMode})
                </span>
              </h4>
            </div>

            <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1 ml-auto">
              <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] animate-pulse" />
              <span>Showing Top {chartData.length} unique items</span>
            </div>
          </div>

          {/* Chart Wrapper Container */}
          <div className="h-72 w-full mt-2" id="custom-recharts-canvas">
            {chartData.length === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                <span>No columns selected or parse error. Please select correct axes.</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                {chartType === "bar" ? (
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis
                      dataKey="name"
                      stroke="#94a3b8"
                      fontSize={9}
                      tickLine={false}
                      axisLine={false}
                      dy={8}
                    />
                    <YAxis
                      stroke="#94a3b8"
                      fontSize={9}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) =>
                        value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value
                      }
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0A0C12",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "12px",
                        fontSize: "11px",
                      }}
                      itemStyle={{ color: "#3B82F6" }}
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                      {chartData.map((_entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={DOUGHNUT_COLORS[index % DOUGHNUT_COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                ) : chartType === "line" ? (
                  <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis
                      dataKey="name"
                      stroke="#94a3b8"
                      fontSize={9}
                      tickLine={false}
                      axisLine={false}
                      dy={8}
                    />
                    <YAxis
                      stroke="#94a3b8"
                      fontSize={9}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0A0C12",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "12px",
                        fontSize: "11px",
                      }}
                      itemStyle={{ color: "#3B82F6" }}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#3B82F6"
                      strokeWidth={2.5}
                      dot={{ r: 4, strokeWidth: 1 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                ) : (
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                    <defs>
                      <linearGradient id="customChartAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis
                      dataKey="name"
                      stroke="#94a3b8"
                      fontSize={9}
                      tickLine={false}
                      axisLine={false}
                      dy={8}
                    />
                    <YAxis
                      stroke="#94a3b8"
                      fontSize={9}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0A0C12",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "12px",
                        fontSize: "11px",
                      }}
                      itemStyle={{ color: "#3B82F6" }}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#3B82F6"
                      fillOpacity={1}
                      fill="url(#customChartAreaGrad)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Numerical Stats Summarizer Grid */}
      <h3 className="text-xs uppercase font-extrabold tracking-wider text-slate-400 font-mono mt-8 mb-2 flex items-center gap-1.5">
        <TrendingUp className="h-4 w-4 text-[#3B82F6]" />
        <span>Metadata & Numeric Metric Summaries ({customData.selectedYAxis || "Raw Records"})</span>
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4" id="stats-summary-grid-box">
        {/* Total Records */}
        <div className="bg-white/[0.02] border border-white/[0.08] backdrop-blur-md rounded-xl p-4">
          <span className="text-[9px] uppercase font-bold text-[#94A3B8] tracking-widest font-mono">
            Total Records
          </span>
          <p className="text-xl font-bold font-mono text-white mt-1">
            {generalStats.totalRows}
          </p>
          <span className="text-[10px] text-slate-500 font-mono block mt-1">
            Populated CSV cells
          </span>
        </div>

        {/* Sum of field */}
        <div className="bg-white/[0.02] border border-white/[0.08] backdrop-blur-md rounded-xl p-4">
          <span className="text-[9px] uppercase font-bold text-[#94A3B8] tracking-widest font-mono">
            Metric Total Sum
          </span>
          <p className="text-xl font-bold font-mono text-[#3B82F6] mt-1">
            {customData.selectedYAxis ? generalStats.sum.toLocaleString() : "N/A"}
          </p>
          <span className="text-[10px] text-slate-500 font-mono block mt-1 truncate">
            {customData.selectedYAxis || "No metric column"}
          </span>
        </div>

        {/* Average of field */}
        <div className="bg-white/[0.02] border border-white/[0.08] backdrop-blur-md rounded-xl p-4">
          <span className="text-[9px] uppercase font-bold text-[#94A3B8] tracking-widest font-mono">
            Metric Average
          </span>
          <p className="text-xl font-bold font-mono text-white mt-1">
            {customData.selectedYAxis ? generalStats.avg.toLocaleString() : "N/A"}
          </p>
          <span className="text-[10px] text-slate-500 font-mono block mt-1">
            Across record population
          </span>
        </div>

        {/* Minimum field */}
        <div className="bg-white/[0.02] border border-white/[0.08] backdrop-blur-md rounded-xl p-4">
          <span className="text-[9px] uppercase font-bold text-[#94A3B8] tracking-widest font-mono">
            Recorded Minimum
          </span>
          <p className="text-xl font-bold font-mono text-white mt-1">
            {customData.selectedYAxis ? generalStats.min.toLocaleString() : "N/A"}
          </p>
          <span className="text-[10px] text-slate-500 font-mono block mt-1">
            Floor bounding limit
          </span>
        </div>

        {/* Maximum field */}
        <div className="bg-white/[0.02] border border-white/[0.08] backdrop-blur-md rounded-xl p-4 col-span-2 md:col-span-1">
          <span className="text-[9px] uppercase font-bold text-[#94A3B8] tracking-widest font-mono">
            Recorded Maximum
          </span>
          <p className="text-xl font-bold font-mono text-[#8B5CF6] mt-1">
            {customData.selectedYAxis ? generalStats.max.toLocaleString() : "N/A"}
          </p>
          <span className="text-[10px] text-slate-500 font-mono block mt-1">
            Cap bounding limit
          </span>
        </div>
      </div>

      {/* CSV Records Explorer grid */}
      <div className="bg-white/[0.02] border border-white/[0.08] backdrop-blur-md rounded-2xl p-5" id="csv-ledger-box">
        {/* Ledger Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-5 gap-4">
          <div className="flex items-center space-x-2">
            <Table className="h-4.5 w-4.5 text-[#3B82F6]" />
            <h3 className="font-extrabold text-white text-sm uppercase tracking-tight">
              Raw File Ledger Matrix
            </h3>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
            {/* Search inputs */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-[#94A3B8]" />
              </span>
              <input
                type="text"
                placeholder="Search raw file entries..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-black/40 border border-white/[0.08] rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#3B82F6] w-full sm:w-60"
              />
            </div>

            {/* Export widgets */}
            <button
              onClick={exportFilteredCSV}
              disabled={filteredRows.length === 0}
              className="flex items-center justify-center space-x-1.5 px-3.5 py-2 hover:bg-white/[0.05] border border-white/[0.08] text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:text-white rounded-xl text-xs font-bold transition-all select-none cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>Export filtered CSV</span>
            </button>
          </div>
        </div>

        {/* Config: Items per Page row */}
        <div className="flex items-center space-x-3 mb-4 flex-wrap gap-2 text-xs">
          <div className="flex items-center space-x-1.5 bg-black/40 border border-white/[0.08] rounded-lg px-2.5 py-1.5">
            <span className="text-[10px] uppercase font-bold text-[#94A3B8] font-mono">Show Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-transparent text-xs font-bold text-white outline-none cursor-pointer border-none"
            >
              <option value="10" className="bg-[#0B0E14] text-white">10 Rows</option>
              <option value="25" className="bg-[#0B0E14] text-white">25 Rows</option>
              <option value="50" className="bg-[#0B0E14] text-white">50 Rows</option>
              <option value="100" className="bg-[#0B0E14] text-white">100 Rows</option>
            </select>
          </div>

          <div className="text-[10px] text-slate-400 font-mono ml-auto">
            Filtered matches: <span className="font-bold text-[#3B82F6]">{filteredRows.length}</span> / {customData.rows.length} total rows
          </div>
        </div>

        {/* Large Responsive Scrollable Raw grid */}
        <div className="overflow-x-auto w-full border border-white/[0.06] rounded-xl bg-black/20" id="custom-raw-grid-table-wrapper">
          <table className="w-full text-left border-collapse table-auto">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.02]">
                {customData.headers.map((header) => {
                  const isSorted = sortField === header;
                  return (
                    <th
                      key={header}
                      onClick={() => handleSort(header)}
                      className="px-4 py-3.5 text-xs font-extrabold uppercase text-[#94A3B8] font-mono tracking-wider cursor-pointer hover:bg-white/[0.02] hover:text-white transition-colors select-none whitespace-nowrap"
                    >
                      <div className="flex items-center space-x-1">
                        <span>{header}</span>
                        <ArrowUpDown className={`h-3 w-3 ${isSorted ? "text-[#3B82F6]" : "text-slate-500 opacity-40 hover:opacity-100"}`} />
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={customData.headers.length}
                    className="text-center py-10 text-xs font-mono text-slate-500"
                  >
                    No matching ledger entries found for "{searchQuery}"
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row, rowIndex) => (
                  <tr
                    key={rowIndex}
                    className="hover:bg-white/[0.01] transition-all"
                  >
                    {customData.headers.map((header) => {
                      const cellVal = row[header];
                      const isNumeric = customData.numericColumns.includes(header);
                      return (
                        <td
                          key={header}
                          className={`px-4 py-3 text-xs font-mono break-all whitespace-normal ${
                            isNumeric ? "text-emerald-400 font-bold" : "text-slate-300"
                          }`}
                        >
                          {cellVal !== undefined ? cellVal : "-"}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer pagination pagination block */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-5 pt-4 border-t border-white/[0.06]" id="custom-table-pagination-nav">
          <span className="text-[10px] font-mono text-[#94A3B8]">
            Showing <strong className="text-white">{Math.min(filteredRows.length, (currentPage - 1) * pageSize + 1)}-{Math.min(filteredRows.length, currentPage * pageSize)}</strong> of <strong className="text-white">{filteredRows.length}</strong> entries
          </span>

          <div className="flex items-center space-x-1 rounded-xl bg-black/40 p-1 border border-white/[0.08]">
            <button
              onClick={() => setCurrentPage((c) => Math.max(1, c - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/[0.04] disabled:opacity-30 disabled:cursor-not-allowed select-none transition-all cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center px-1 font-mono text-xs">
              <span className="text-white font-bold">{currentPage}</span>
              <span className="text-slate-500 mx-1">/</span>
              <span className="text-slate-400">{totalPages}</span>
            </div>

            <button
              onClick={() => setCurrentPage((c) => Math.min(totalPages, c + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/[0.04] disabled:opacity-30 disabled:cursor-not-allowed select-none transition-all cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
