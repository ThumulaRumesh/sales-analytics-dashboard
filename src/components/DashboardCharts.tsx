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
} from "recharts";
import { TrendingUp, RefreshCw, Layers, CalendarRange, FilterX } from "lucide-react";
import { motion } from "motion/react";
import { Transaction } from "../data";

interface DashboardChartsProps {
  transactions: Transaction[];
  onDateSelect: (date: string | null) => void;
  selectedDate: string | null;
  onProductSelect: (p: string | null) => void;
  selectedProduct: string | null;
  onPaymentSelect: (pm: string | null) => void;
  selectedPayment: string | null;
}

const COLORS = {
  "Credit Card": "#3b82f6", // blue-500
  "eWallet": "#a855f7",     // purple-500
  "Cash": "#f59e0b",        // amber-500
  "Debit Card": "#10b981",   // emerald-500
} as const;

export const DashboardCharts: React.FC<DashboardChartsProps> = ({
  transactions,
  onDateSelect,
  selectedDate,
  onProductSelect,
  selectedProduct,
  onPaymentSelect,
  selectedPayment,
}) => {
  const [mainTab, setMainTab] = useState<"trends" | "products">("trends");
  const [productSortBy, setProductSortBy] = useState<"revenue" | "units">("revenue");

  // Format Date in human style: "Aug 15, 2025" or similar
  const formatDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split("-");
    const d = new Date(Number(year), Number(month) - 1, Number(day));
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  // 1. Core Revenue / Orders Trend Data Parser
  const trendData = useMemo(() => {
    const datesMap: Record<string, { totalRevenue: number; orderCount: number; rawDate: string }> = {};

    transactions.forEach((t) => {
      if (!datesMap[t.date]) {
        datesMap[t.date] = { totalRevenue: 0, orderCount: 0, rawDate: t.date };
      }
      datesMap[t.date].totalRevenue += t.price;
      datesMap[t.date].orderCount += 1;
    });

    return Object.keys(datesMap)
      .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
      .map((dateKey) => ({
        date: dateKey,
        formattedDate: formatDate(dateKey),
        revenue: datesMap[dateKey].totalRevenue,
        orders: datesMap[dateKey].orderCount,
      }));
  }, [transactions]);

  // 2. Product Revenue / units sold breakdown
  const productData = useMemo(() => {
    const productsMap: Record<string, { revenue: number; units: number }> = {};

    transactions.forEach((t) => {
      if (!productsMap[t.product]) {
        productsMap[t.product] = { revenue: 0, units: 0 };
      }
      productsMap[t.product].revenue += t.price;
      productsMap[t.product].units += 1;
    });

    const list = Object.entries(productsMap).map(([name, stats]) => ({
      name,
      shortName: name.replace("Trousers", "Trs.").replace("Performance", "Perf."),
      revenue: stats.revenue,
      units: stats.units,
      avgPrice: stats.revenue / stats.units,
    }));

    if (productSortBy === "revenue") {
      return list.sort((a, b) => b.revenue - a.revenue);
    } else {
      return list.sort((a, b) => b.units - a.units);
    }
  }, [transactions, productSortBy]);

  // 3. Payment Method breakdown
  const paymentData = useMemo(() => {
    const pMap: Record<string, { revenue: number; transactionsCount: number }> = {};

    transactions.forEach((t) => {
      if (!pMap[t.paymentMethod]) {
        pMap[t.paymentMethod] = { revenue: 0, transactionsCount: 0 };
      }
      pMap[t.paymentMethod].revenue += t.price;
      pMap[t.paymentMethod].transactionsCount += 1;
    });

    const totalRev = Object.values(pMap).reduce((sum, item) => sum + item.revenue, 0);

    return Object.entries(pMap).map(([name, val]) => ({
      name,
      value: val.transactionsCount,
      revenue: val.revenue,
      percentage: totalRev > 0 ? (val.revenue / totalRev) * 100 : 0,
      fill: COLORS[name as keyof typeof COLORS] || "#64748b",
    }));
  }, [transactions]);

  // 4. Weekday Velocity Heatmap Data (0 = Sun, 1 = Mon...)
  const weekdayData = useMemo(() => {
    const days = [
      { name: "Sunday", short: "Sun", count: 0, revenue: 0 },
      { name: "Monday", short: "Mon", count: 0, revenue: 0 },
      { name: "Tuesday", short: "Tue", count: 0, revenue: 0 },
      { name: "Wednesday", short: "Wed", count: 0, revenue: 0 },
      { name: "Thursday", short: "Thu", count: 0, revenue: 0 },
      { name: "Friday", short: "Fri", count: 0, revenue: 0 },
      { name: "Saturday", short: "Sat", count: 0, revenue: 0 },
    ];

    transactions.forEach((t) => {
      const d = new Date(t.date);
      const dayIndex = d.getDay();
      days[dayIndex].count += 1;
      days[dayIndex].revenue += t.price;
    });

    const maxOrders = Math.max(...days.map((d) => d.count), 1);
    const maxRev = Math.max(...days.map((d) => d.revenue), 1);

    return days.map((day) => ({
      ...day,
      orderIntensity: day.count / maxOrders, // scale 0 to 1
      revenueIntensity: day.revenue / maxRev,   // scale 0 to 1
    }));
  }, [transactions]);

  // Custom formatted tooltip tool
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 border border-slate-700/80 p-3.5 rounded-xl shadow-xl font-sans text-xs">
          <p className="font-semibold text-white mb-2">{label}</p>
          {payload.map((pld: any, index: number) => (
            <div key={index} className="flex items-center space-x-2 my-1">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: pld.color || pld.fill }} />
              <span className="text-slate-300 font-medium">{pld.name}:</span>
              <span className="text-white font-mono font-bold">
                {pld.name.toLowerCase().includes("revenue") || pld.name.toLowerCase().includes("value")
                  ? `$${pld.value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : pld.value}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const handleTrendClick = (data: any) => {
    if (data && data.activePayload && data.activePayload.length > 0) {
      const clickedDate = data.activePayload[0].payload.date;
      onDateSelect(selectedDate === clickedDate ? null : clickedDate);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="dashboard-charts-layout">
      {/* LEFT COMPONENT: CORE FOCUS METRIC TABS (Trend Area / Product Bars) */}
      <div className="lg:col-span-2 flex flex-col bg-white/[0.02] border border-white/[0.08] backdrop-blur-md rounded-2xl shadow-xl overflow-hidden" id="main-charts-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/[0.08] px-6 py-4 gap-3 bg-white/[0.02]">
          <div className="flex items-center space-x-3">
            <span className="p-2 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-lg">
              <Layers className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-semibold text-white tracking-tight">Main Sales Distribution</h3>
              <p className="text-[11px] text-slate-400">Chronological flow & category comparisons</p>
            </div>
          </div>
          
          <div className="flex items-center bg-white/[0.03] p-1 rounded-xl border border-white/[0.08] self-start sm:self-auto">
            <button
              onClick={() => setMainTab("trends")}
              className={`text-xs font-bold px-3.5 py-1.5 rounded-lg transition-all ${
                mainTab === "trends"
                  ? "bg-[#3B82F6] text-white shadow-[0_0_8px_rgba(59,130,246,0.3)]"
                  : "text-[#94A3B8] hover:text-white hover:bg-white/[0.02]"
              }`}
            >
              Time Trends
            </button>
            <button
              onClick={() => setMainTab("products")}
              className={`text-xs font-bold px-3.5 py-1.5 rounded-lg transition-all ${
                mainTab === "products"
                  ? "bg-[#3B82F6] text-white shadow-[0_0_8px_rgba(59,130,246,0.3)]"
                  : "text-[#94A3B8] hover:text-white hover:bg-white/[0.02]"
              }`}
            >
              Products Performance
            </button>
          </div>
        </div>

        {/* Filters status header inside charts if active */}
        {(selectedDate || selectedProduct || selectedPayment) && (
          <div className="bg-amber-500/5 border-b border-amber-500/10 px-6 py-2 flex items-center justify-between text-xs text-amber-300">
            <div className="flex items-center space-x-2">
              <span>Isolations Active :</span>
              {selectedDate && (
                <span className="bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded text-[10px] font-mono">
                  Date: {selectedDate}
                </span>
              )}
              {selectedProduct && (
                <span className="bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded text-[10px]">
                  Product: {selectedProduct}
                </span>
              )}
              {selectedPayment && (
                <span className="bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded text-[10px]">
                  Payment: {selectedPayment}
                </span>
              )}
            </div>
            <button
              onClick={() => {
                onDateSelect(null);
                onProductSelect(null);
                onPaymentSelect(null);
              }}
              className="flex items-center space-x-1 hover:text-white font-semibold transition-colors bg-amber-500/10 px-2 py-0.5 rounded hover:bg-amber-500/20"
            >
              <FilterX className="h-3 w-3" />
              <span>Clear</span>
            </button>
          </div>
        )}

        <div className="p-6 flex-1 flex flex-col justify-between">
          {mainTab === "trends" ? (
            <div className="flex-1 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs text-slate-400 font-mono font-semibold flex items-center space-x-1.5">
                  <CalendarRange className="h-3.5 w-3.5 text-indigo-400" />
                  <span>Interactive Historical Timeline (August - October 2025)</span>
                </span>
                <span className="text-[10px] text-slate-500 hidden sm:inline">
                  Click any data point in the timeline to lock in on that day's data
                </span>
              </div>
              
              <div className="h-[270px] w-full" id="trends-chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={trendData}
                    onClick={handleTrendClick}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis
                      dataKey="formattedDate"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#64748b", fontSize: 10, fontFamily: "monospace" }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#64748b", fontSize: 10, fontFamily: "monospace" }}
                      tickFormatter={(value) => `$${value}`}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ stroke: "#475569", strokeWidth: 1 }} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name="Daily Sales Revenue"
                      stroke="#6366f1"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#colorRevenue)"
                      activeDot={{ r: 6, fill: "#818cf8", stroke: "#0f172a", strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs text-slate-400 font-mono font-semibold flex items-center space-x-1.5">
                  <TrendingUp className="h-3.5 w-3.5 text-indigo-400" />
                  <span>Category Performance metrics</span>
                </span>
                
                <div className="flex items-center bg-white/[0.02] p-0.5 rounded-lg border border-white/[0.08]">
                  <button
                    onClick={() => setProductSortBy("revenue")}
                    className={`text-[10px] px-2.5 py-1 rounded font-bold transition-all ${
                      productSortBy === "revenue"
                        ? "bg-[#3B82F6] text-white"
                        : "text-[#94A3B8] hover:text-white"
                    }`}
                  >
                    By Revenue
                  </button>
                  <button
                    onClick={() => setProductSortBy("units")}
                    className={`text-[10px] px-2.5 py-1 rounded font-bold transition-all ${
                      productSortBy === "units"
                        ? "bg-[#3B82F6] text-white"
                        : "text-[#94A3B8] hover:text-white"
                    }`}
                  >
                    By Units
                  </button>
                </div>
              </div>

              <div className="h-[270px] w-full" id="products-chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={productData}
                    margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
                    onClick={(data: any) => {
                      if (data && data.activePayload && data.activePayload.length > 0) {
                        const clickedProduct = data.activePayload[0].payload.name;
                        onProductSelect(selectedProduct === clickedProduct ? null : clickedProduct);
                      }
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis
                      dataKey="shortName"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#64748b", fontSize: 9 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#64748b", fontSize: 10, fontFamily: "monospace" }}
                      tickFormatter={(val) => productSortBy === "revenue" ? `$${val}` : val}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(100, 116, 139, 0.05)" }} />
                    <Bar
                      dataKey={productSortBy}
                      name={productSortBy === "revenue" ? "Sales Volume ($)" : "Quantity Sold (Pcs)"}
                      fill="#818cf8"
                      radius={[4, 4, 0, 0]}
                    >
                      {productData.map((entry, index) => {
                        const isSelected = selectedProduct === entry.name;
                        return (
                          <Cell
                            key={`cell-${index}`}
                            fill={
                              selectedProduct
                                ? isSelected
                                  ? "#38bdf8" // Sky blue if selected
                                  : "#1e293b" // Faded dark if not-selected
                                : "#6366f1" // Standard indigo
                            }
                            className="cursor-pointer transition-colors duration-150"
                          />
                        );
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: SECONDARY ANALYTICS SIDEBAR */}
      <div className="flex flex-col gap-6" id="secondary-charts-sidebar">
        {/* PAYMENT DISTRIBUTION DONUT */}
        <div className="bg-white/[0.02] border border-white/[0.08] backdrop-blur-md rounded-2xl p-5 shadow-xl flex flex-col justify-between h-[230px]" id="payment-methods-card">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h4 className="text-sm font-bold text-white tracking-tight uppercase">Payment Methods Share</h4>
              <p className="text-[10px] text-[#94A3B8]">Split by transaction frequency</p>
            </div>
            <span className="p-1.5 py-0.5 bg-[#3B82F6]/10 border border-[#3B82F6]/20 rounded-lg text-[#3B82F6] text-[10px] font-mono font-bold tracking-wider uppercase">
              Share
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            {/* Doughnut Graphic */}
            <div className="h-[130px] w-[130px] relative" id="payment-donut-container">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip content={<CustomTooltip />} />
                  <Pie
                    data={paymentData}
                    cx="50%"
                    cy="50%"
                    innerRadius={32}
                    outerRadius={50}
                    paddingAngle={4}
                    dataKey="value"
                    onClick={(data) => {
                      if (data && data.payload) {
                        const pmName = data.payload.name;
                        onPaymentSelect(selectedPayment === pmName ? null : pmName);
                      }
                    }}
                  >
                    {paymentData.map((entry, index) => {
                      const isSelected = selectedPayment === entry.name;
                      return (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.fill}
                          stroke={isSelected ? "#ffffff" : "#0f172a"}
                          strokeWidth={isSelected ? 2 : 1.5}
                          className="cursor-pointer hover:opacity-90"
                        />
                      );
                    })}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Metrics</span>
                <span className="text-sm font-mono font-bold text-white">{transactions.length}</span>
              </div>
            </div>

            {/* Doughnut Legend & stats */}
            <div className="flex-1 flex flex-col space-y-1 text-xs">
              {paymentData.map((item, index) => {
                const isSelected = selectedPayment === item.name;
                return (
                  <div
                    key={index}
                    onClick={() => onPaymentSelect(selectedPayment === item.name ? null : item.name)}
                    className={`flex items-center justify-between p-1.5 rounded-lg cursor-pointer transition-all ${
                      isSelected ? "bg-white/[0.05] border-l-2 border-[#3B82F6] pl-2.5" : "hover:bg-white/[0.01]"
                    }`}
                  >
                    <div className="flex items-center space-x-1.5 truncate">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.fill }} />
                      <span className="text-[#94A3B8] text-[10px] font-bold truncate">{item.name}</span>
                    </div>
                    <span className="text-white font-mono text-[10px] font-medium">
                      {item.value} ({Math.round(item.percentage)}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* WEEKDAY VELOCITY GRID HEATMAP */}
        <div className="bg-white/[0.02] border border-white/[0.08] backdrop-blur-md rounded-2xl p-5 shadow-xl flex flex-col justify-between flex-1 min-h-[200px]" id="weekday-heatmap-card">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h4 className="text-sm font-bold text-white tracking-tight uppercase">Weekday Velocity Calendar</h4>
              <p className="text-[10px] text-[#94A3B8]">Pinpoints highest sales frequency</p>
            </div>
            <p className="text-[10px] text-[#94A3B8]/60 mb-3 leading-relaxed">
              Darker blocks demonstrate higher daily transactional volumes.
            </p>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center" id="heatmap-grid">
            {weekdayData.map((day) => {
              // Calculate styling intensity classes
              let bgOpacity = "bg-indigo-950/20 text-slate-500 border border-slate-800/80";
              const count = day.count;
              if (count > 0 && count <= 5) bgOpacity = "bg-indigo-900/40 text-indigo-300 border border-indigo-500/10";
              else if (count > 5 && count <= 12) bgOpacity = "bg-indigo-800/60 text-indigo-200 border border-indigo-500/20";
              else if (count > 12 && count <= 18) bgOpacity = "bg-indigo-600 border border-indigo-400 text-white font-bold";
              else if (count > 18) bgOpacity = "bg-violet-500 border border-violet-400 text-white font-extrabold shadow-lg";

              return (
                <div
                  key={day.name}
                  className="flex flex-col items-center justify-center p-1.5 rounded-xl transition-all hover:scale-105 select-none"
                  id={`heatmap-day-${day.short}`}
                >
                  <span className="text-[10px] text-slate-400 font-semibold mb-1 font-sans">{day.short}</span>
                  <div
                    className={`w-full h-11 flex flex-col items-center justify-center rounded-lg text-xs leading-none ${bgOpacity}`}
                    title={`${day.name}: ${day.count} products purchased ($${Math.round(day.revenue).toLocaleString()} sales revenue)`}
                  >
                    <span className="font-mono text-xs">{day.count}</span>
                    <span className="text-[8px] opacity-75 mt-0.5">${Math.round(day.revenue)}</span>
                  </div>
                </div>
              );
            })}
          </div>
          
          <div className="flex items-center justify-between mt-3 text-[9px] text-slate-500 font-mono font-medium">
            <span>Low Volume</span>
            <div className="flex space-x-1 items-center">
              <span className="w-2.5 h-2.5 rounded bg-indigo-950/40 border border-slate-800/80" />
              <span className="w-2.5 h-2.5 rounded bg-indigo-900/50" />
              <span className="w-2.5 h-2.5 rounded bg-indigo-750" />
              <span className="w-2.5 h-2.5 rounded bg-indigo-600" />
              <span className="w-2.5 h-2.5 rounded bg-violet-500" />
            </div>
            <span>High Volume</span>
          </div>
        </div>
      </div>
    </div>
  );
};
