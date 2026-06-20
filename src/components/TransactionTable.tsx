import React, { useState, useMemo } from "react";
import {
  Search,
  Download,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Info,
  Layers,
  FilterX,
  CreditCard,
  ShoppingBag,
  ExternalLink,
} from "lucide-react";
import { motion } from "motion/react";
import { Transaction } from "../data";

interface TransactionTableProps {
  transactions: Transaction[];
  selectedProductFilter: string | null;
  setSelectedProductFilter: (p: string | null) => void;
  selectedPaymentFilter: string | null;
  setSelectedPaymentFilter: (pm: string | null) => void;
  selectedDateFilter: string | null;
  setSelectedDateFilter: (d: string | null) => void;
  entireDataset: Transaction[]; // needed to query companion orders accurately
}

type SortField = "orderNumber" | "product" | "price" | "date" | "paymentMethod";
type SortOrder = "asc" | "desc";

export const TransactionTable: React.FC<TransactionTableProps> = ({
  transactions,
  selectedProductFilter,
  setSelectedProductFilter,
  selectedPaymentFilter,
  setSelectedPaymentFilter,
  selectedDateFilter,
  setSelectedDateFilter,
  entireDataset,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortField, setSortField] = useState<SortField>("orderNumber");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  // Auto Reset current page on search/filter boundaries change
  useMemo(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedProductFilter, selectedPaymentFilter, selectedDateFilter]);

  // Handle column sorting toggle
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  // Filter items based on active inputs
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      // 1. Search Query Matcher (Product or Order Number case insensitive)
      const matchesSearch =
        t.product.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.orderNumber.toLowerCase().includes(searchQuery.toLowerCase());

      // 2. Product filter
      const matchesProduct = !selectedProductFilter || t.product === selectedProductFilter;

      // 3. Payment filter
      const matchesPayment = !selectedPaymentFilter || t.paymentMethod === selectedPaymentFilter;

      // 4. Date filter
      const matchesDate = !selectedDateFilter || t.date === selectedDateFilter;

      return matchesSearch && matchesProduct && matchesPayment && matchesDate;
    });
  }, [transactions, searchQuery, selectedProductFilter, selectedPaymentFilter, selectedDateFilter]);

  // Sort filtered list
  const sortedTransactions = useMemo(() => {
    const list = [...filteredTransactions];
    list.sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];

      // Handle raw numeric comparisons specially
      if (sortField === "price") {
        return sortOrder === "asc" ? (valA as number) - (valB as number) : (valB as number) - (valA as number);
      }

      // Chronological & alphabetical comparisons
      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();

      if (strA < strB) return sortOrder === "asc" ? -1 : 1;
      if (strA > strB) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });
    return list;
  }, [filteredTransactions, sortField, sortOrder]);

  // Compute pagination slices
  const totalItems = sortedTransactions.length;
  const totalPages = Math.ceil(totalItems / pageSize);
  const paginatedTransactions = useMemo(() => {
    const startIdx = (currentPage - 1) * pageSize;
    return sortedTransactions.slice(startIdx, startIdx + pageSize);
  }, [sortedTransactions, currentPage, pageSize]);

  // Companion query helper: given an order, gets ALL products in that order from the baseline dataset
  const getCompanionItems = (orderNo: string) => {
    return entireDataset.filter((t) => t.orderNumber === orderNo);
  };

  // Export handlers
  const exportCSV = () => {
    // Generate simple csv file layout
    const headers = ["Order Number", "Product Name", "Price (USD)", "Purchase Date", "Payment System"];
    const rows = sortedTransactions.map((t) => [
      t.orderNumber,
      `"${t.product}"`,
      t.price.toFixed(2),
      t.date,
      t.paymentMethod,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `filtered_sales_data_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(sortedTransactions, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `filtered_sales_data_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    document.body.removeChild(downloadAnchor);
  };

  const hasActiveFilters = searchQuery || selectedProductFilter || selectedPaymentFilter || selectedDateFilter;

  const clearAllTableFilters = () => {
    setSearchQuery("");
    setSelectedProductFilter(null);
    setSelectedPaymentFilter(null);
    setSelectedDateFilter(null);
  };

  return (
    <div className="bg-white/[0.02] border border-white/[0.08] backdrop-blur-md rounded-2xl shadow-xl p-6" id="transaction-table-main-wrapper">
      {/* Search Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
        <div>
          <h3 className="font-semibold text-white tracking-tight text-lg">Sales Ledger Registry</h3>
          <p className="text-xs text-slate-400">Search and sort historical order itemizations</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Export Action Menus */}
          <div className="flex items-center space-x-2">
            <button
              onClick={exportCSV}
              disabled={totalItems === 0}
              className="flex items-center space-x-1.5 px-3.5 py-2 hover:bg-white/[0.05] border border-white/[0.08] text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:text-white rounded-xl text-xs font-bold select-none transition-all"
              title="Download results as standard CSV format"
            >
              <Download className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={exportJSON}
              disabled={totalItems === 0}
              className="flex items-center space-x-1.5 px-3.5 py-2 hover:bg-white/[0.05] border border-white/[0.08] text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:text-white rounded-xl text-xs font-bold select-none transition-all"
              title="Download results as raw JSON"
            >
              <Download className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>Export JSON</span>
            </button>
          </div>
        </div>
      </div>

      {/* SEARCH AND FILTERS TOOLBAR */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5 mb-5" id="data-filters-toolbar">
        {/* Search Bar Input */}
        <div className="relative md:col-span-2">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-[#94A3B8]" />
          </span>
          <input
            type="text"
            placeholder="Search by product name, item code, or order number (e.g. Jeans, TT-1034)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-black/40 border border-white/[0.08] rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#3B82F6] focus:shadow-[0_0_10px_rgba(59,130,246,0.15)] transition-all"
          />
        </div>

        {/* Page Size custom toggle dropdown */}
        <div className="flex items-center space-x-2 bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5">
          <span className="text-[10px] uppercase font-bold text-[#94A3B8] font-mono tracking-wider">Show Rows:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(parseInt(e.target.value));
              setCurrentPage(1);
            }}
            className="bg-transparent text-xs font-bold text-white outline-none cursor-pointer border-none"
          >
            <option value="5" className="bg-[#0B0E14] text-white">5 Rows</option>
            <option value="10" className="bg-[#0B0E14] text-white">10 Rows</option>
            <option value="25" className="bg-[#0B0E14] text-white">25 Rows</option>
            <option value="50" className="bg-[#0B0E14] text-white">50 Rows</option>
          </select>
        </div>

        {/* Filters Clear Trigger */}
        {hasActiveFilters ? (
          <button
            onClick={clearAllTableFilters}
            className="flex items-center justify-center space-x-1.5 px-4 py-2.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 hover:text-white rounded-xl text-xs font-bold transition-all hover:bg-indigo-500/20"
          >
            <FilterX className="h-4 w-4" />
            <span>Clear Filters ({[searchQuery, selectedProductFilter, selectedPaymentFilter, selectedDateFilter].filter(Boolean).length})</span>
          </button>
        ) : (
          <div className="hidden md:flex items-center justify-center text-[10px] text-slate-500 font-mono">
            <span>Querying {totalItems} transactions</span>
          </div>
        )}
      </div>

      {/* FILTER ACCENTS PILLS INDICATORS */}
      {hasActiveFilters && (
        <div className="flex flex-wrap gap-2 mb-4 items-center">
          <span className="text-[10px] text-slate-500 font-mono">Active Constraints:</span>
          {searchQuery && (
            <span className="bg-white/[0.04] border border-white/[0.08] px-2 py-1 rounded-lg text-white text-[10px] flex items-center space-x-1.5 font-mono">
              <span>Text: "{searchQuery}"</span>
              <button onClick={() => setSearchQuery("")} className="hover:text-white font-bold hover:bg-white/[0.08] px-1 rounded">&times;</button>
            </span>
          )}
          {selectedProductFilter && (
            <span className="bg-[#3B82F6]/10 border border-[#3B82F6]/25 px-2 py-1 rounded-lg text-[#3B82F6] text-[10px] flex items-center space-x-1.5 font-bold">
              <span>Product: {selectedProductFilter}</span>
              <button onClick={() => setSelectedProductFilter(null)} className="hover:text-white font-bold hover:bg-white/[0.08] px-1 rounded">&times;</button>
            </span>
          )}
          {selectedPaymentFilter && (
            <span className="bg-[#3B82F6]/10 border border-[#3B82F6]/25 px-2 py-1 rounded-lg text-[#3B82F6] text-[10px] flex items-center space-x-1.5 font-bold">
              <span>Payment: {selectedPaymentFilter}</span>
              <button onClick={() => setSelectedPaymentFilter(null)} className="hover:text-white font-bold hover:bg-white/[0.08] px-1 rounded">&times;</button>
            </span>
          )}
          {selectedDateFilter && (
            <span className="bg-white/[0.04] border border-white/[0.08] px-2 py-1 rounded-lg text-white text-[10px] flex items-center space-x-1.5 font-mono">
              <span>Date: {selectedDateFilter}</span>
              <button onClick={() => setSelectedDateFilter(null)} className="hover:text-white font-bold hover:bg-white/[0.08] px-1 rounded">&times;</button>
            </span>
          )}
        </div>
      )}

      {/* DATA LEDGER TABLE */}
      <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-slate-950/40" id="data-table-nested-scroll border">
        <table className="w-full text-left border-collapse" id="sales-data-table-grid">
          <thead>
            <tr className="border-b border-slate-800/80 bg-slate-950/80 text-[10px] text-slate-500 uppercase tracking-widest font-mono font-bold select-none">
              <th className="p-4 w-[60px] text-center">Detail</th>
              <th className="p-4 cursor-pointer hover:text-slate-300 transition-colors" onClick={() => handleSort("orderNumber")}>
                <div className="flex items-center space-x-1">
                  <span>Order ID</span>
                  {sortField === "orderNumber" && (
                    sortOrder === "asc" ? <ChevronUp className="h-3 w-3 text-indigo-400" /> : <ChevronDown className="h-3 w-3 text-indigo-400" />
                  )}
                </div>
              </th>
              <th className="p-4 cursor-pointer hover:text-slate-300 transition-colors" onClick={() => handleSort("product")}>
                <div className="flex items-center space-x-1">
                  <span>Product Model</span>
                  {sortField === "product" && (
                    sortOrder === "asc" ? <ChevronUp className="h-3 w-3 text-indigo-400" /> : <ChevronDown className="h-3 w-3 text-indigo-400" />
                  )}
                </div>
              </th>
              <th className="p-4 cursor-pointer hover:text-slate-300 transition-colors text-right" onClick={() => handleSort("price")}>
                <div className="flex items-center justify-end space-x-1">
                  <span>Unit Price</span>
                  {sortField === "price" && (
                    sortOrder === "asc" ? <ChevronUp className="h-3 w-3 text-indigo-400" /> : <ChevronDown className="h-3 w-3 text-indigo-400" />
                  )}
                </div>
              </th>
              <th className="p-4 cursor-pointer hover:text-slate-300 transition-colors text-center" onClick={() => handleSort("date")}>
                <div className="flex items-center justify-center space-x-1">
                  <span>Booking Date</span>
                  {sortField === "date" && (
                    sortOrder === "asc" ? <ChevronUp className="h-3 w-3 text-indigo-400" /> : <ChevronDown className="h-3 w-3 text-indigo-400" />
                  )}
                </div>
              </th>
              <th className="p-4 cursor-pointer hover:text-slate-300 transition-colors text-center" onClick={() => handleSort("paymentMethod")}>
                <div className="flex items-center justify-center space-x-1">
                  <span>Receipt Method</span>
                  {sortField === "paymentMethod" && (
                    sortOrder === "asc" ? <ChevronUp className="h-3 w-3 text-indigo-400" /> : <ChevronDown className="h-3 w-3 text-indigo-400" />
                  )}
                </div>
              </th>
            </tr>
          </thead>
          
          <tbody className="divide-y divide-slate-800/50 text-xs font-sans text-slate-300">
            {paginatedTransactions.length > 0 ? (
              paginatedTransactions.map((item) => {
                const isExpanded = expandedOrder === item.orderNumber;
                const siblings = getCompanionItems(item.orderNumber);
                const hasSiblings = siblings.length > 1;

                return (
                  <React.Fragment key={item.id}>
                    {/* Primary Row */}
                    <tr
                      onClick={() => setExpandedOrder(isExpanded ? null : item.orderNumber)}
                      className={`hover:bg-slate-850/60 transition-colors cursor-pointer ${
                        isExpanded ? "bg-slate-850/40 border-l-2 border-indigo-500" : ""
                      }`}
                      id={`transaction-row-${item.id}`}
                    >
                      {/* Expansion detail control */}
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center">
                          {hasSiblings ? (
                            <div className="relative group/sib flex items-center justify-center">
                              <span className="w-5 h-5 rounded-md bg-slate-800 border border-slate-700/80 text-[9px] font-mono font-bold text-slate-300 group-hover/sib:bg-indigo-600 group-hover/sib:border-indigo-500 group-hover/sib:text-white transition-all flex items-center justify-center">
                                {siblings.length}
                              </span>
                              <div className="absolute bottom-full mb-1 bg-slate-900 text-[10px] p-1 border border-slate-700 rounded shadow-md opacity-0 pointer-events-none group-hover/sib:opacity-100 transition-opacity whitespace-nowrap z-10 w-28">
                                Multi-product Basket
                              </div>
                            </div>
                          ) : (
                            <Info className="h-3.5 w-3.5 text-slate-600 hover:text-slate-400" />
                          )}
                        </div>
                      </td>

                      {/* Order Code */}
                      <td className="p-4 font-mono font-medium text-slate-200">
                        {item.orderNumber}
                      </td>

                      {/* Product Name */}
                      <td className="p-4">
                        <div className="flex items-center space-x-2">
                          <ShoppingBag className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                          <span className="font-semibold text-slate-200">{item.product}</span>
                        </div>
                      </td>

                      {/* Currency values */}
                      <td className="p-4 text-right font-mono font-bold text-white focus:outline-none">
                        ${item.price.toFixed(2)}
                      </td>

                      {/* Sales Timestamp Date */}
                      <td className="p-4 text-center font-mono text-slate-400">
                        {item.date}
                      </td>

                      {/* Method labels */}
                      <td className="p-4 text-center">
                        <span className={`inline-flex items-center space-x-1.5 px-2 py-1 rounded-full text-[10px] font-semibold border ${
                          item.paymentMethod === "Credit Card"
                            ? "bg-blue-500/10 text-blue-300 border-blue-500/20"
                            : item.paymentMethod === "eWallet"
                            ? "bg-purple-500/10 text-purple-300 border-purple-500/20"
                            : item.paymentMethod === "Cash"
                            ? "bg-amber-500/10 text-amber-300 border-amber-500/20"
                            : "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
                        }`}>
                          <CreditCard className="h-3 w-3 shrink-0" />
                          <span>{item.paymentMethod}</span>
                        </span>
                      </td>
                    </tr>

                    {/* Companion Expansion Panel Drawer */}
                    {isExpanded && (
                      <tr className="bg-slate-950/80 border-b border-slate-800">
                        <td colSpan={6} className="p-5">
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            className="space-y-3 font-sans"
                            id={`siblings-expanded-drawer-${item.orderNumber}`}
                          >
                            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                              <span className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                                <Layers className="h-3.5 w-3.5 text-indigo-400" />
                                <span>Complete Shopping Basket details (Order {item.orderNumber})</span>
                              </span>
                              <span className="text-[10px] font-mono text-indigo-400">
                                {siblings.length} Item{siblings.length > 1 ? "s" : ""} inside this order
                              </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                              {/* Siblings item listing */}
                              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-2">
                                {siblings.map((sib, sIdx) => (
                                  <div
                                    key={sIdx}
                                    className={`flex items-center justify-between p-2.5 rounded-lg border text-xs ${
                                      sib.product === item.product
                                        ? "bg-indigo-500/5 border-indigo-500/30 text-white"
                                        : "bg-slate-900 border-slate-850 text-slate-300"
                                    }`}
                                  >
                                    <span className="font-semibold truncate">{sib.product}</span>
                                    <span className="font-mono font-bold">${sib.price.toFixed(2)}</span>
                                  </div>
                                ))}
                              </div>

                              {/* Order analytics summary box inside sub drawer */}
                              <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 flex flex-col justify-between text-xs space-y-2.5">
                                <div className="flex justify-between items-center text-slate-400">
                                  <span>Gross Basket Value:</span>
                                  <span className="font-mono font-bold text-white text-sm">
                                    ${siblings.reduce((acc, current) => acc + current.price, 0).toFixed(2)}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center text-slate-400">
                                  <span>Payment Gateway:</span>
                                  <span className="font-mono text-slate-200 font-semibold">{item.paymentMethod}</span>
                                </div>
                                <div className="flex justify-between items-center text-slate-400 border-t border-slate-800 pt-2 text-[10px]">
                                  <span>Isolate this date:</span>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedDateFilter(selectedDateFilter === item.date ? null : item.date);
                                    }}
                                    className="px-2 py-1 bg-indigo-500/20 text-indigo-300 hover:text-white rounded flex items-center space-x-1 cursor-pointer"
                                  >
                                    <span>{item.date}</span>
                                    <ExternalLink className="h-2.5 w-2.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            ) : (
              <tr>
                <td colSpan={6} className="p-12 text-center text-slate-500">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <FilterX className="h-6 w-6 text-slate-700" />
                    <span className="text-xs font-semibold">No transactions match your combined filter queries.</span>
                    <button
                      onClick={clearAllTableFilters}
                      className="text-xs text-indigo-400 underline font-bold mt-1"
                    >
                      Clear search criteria
                    </button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* FOOTER PAGINATION MODULE */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between mt-5 gap-3 pt-4 border-t border-slate-800" id="table-pagination-nav">
          <span className="text-xs text-slate-400">
            Showing <strong className="font-semibold text-white">{Math.min(filteredTransactions.length, (currentPage - 1) * pageSize + 1)}</strong> to{" "}
            <strong className="font-semibold text-white">{Math.min(filteredTransactions.length, currentPage * pageSize)}</strong> of{" "}
            <strong className="font-semibold text-white">{totalItems}</strong> entries
          </span>

          <div className="flex items-center space-x-1 rounded-xl bg-black/40 p-1 border border-white/[0.08]">
            <button
              onClick={() => setCurrentPage((c) => Math.max(1, c - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/[0.04] disabled:opacity-30 disabled:cursor-not-allowed select-none transition-all"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {/* Pagination keys */}
            {Array.from({ length: Math.min(5, totalPages) }, (_, index) => {
              // Sliding logic window if pages gets large
              let pageNumber = index + 1;
              if (currentPage > 3 && totalPages > 5) {
                pageNumber = currentPage - 3 + index;
                if (pageNumber + (4 - index) > totalPages) {
                  pageNumber = totalPages - 4 + index;
                }
              }

              return (
                <button
                  key={pageNumber}
                  onClick={() => setCurrentPage(pageNumber)}
                  className={`px-3 py-1 text-xs font-mono font-bold rounded-lg transition-all ${
                    currentPage === pageNumber
                      ? "bg-[#3B82F6] text-white"
                      : "text-[#94A3B8] hover:text-white hover:bg-[#0B0E14]"
                  }`}
                >
                  {pageNumber}
                </button>
              );
            })}

            <button
              onClick={() => setCurrentPage((c) => Math.min(totalPages, c + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/[0.04] disabled:opacity-30 disabled:cursor-not-allowed select-none transition-all"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
