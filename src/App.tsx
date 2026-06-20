import React, { useState, useMemo } from "react";
import { TRANSACTION_DATA, Transaction } from "./data";
import { StatCards } from "./components/StatCards";
import { DashboardCharts } from "./components/DashboardCharts";
import { WhatIfSimulator } from "./components/WhatIfSimulator";
import { TransactionTable } from "./components/TransactionTable";
import { parseCSVString, analyzeCSV, CustomCSVData } from "./utils/csvHelper";
import { CustomCSVVisualizer } from "./components/CustomCSVVisualizer";
import {
  Sparkles,
  Layers,
  Calendar,
  Grid,
  TrendingUp,
  Sliders,
  Database,
  FilterX,
  CreditCard,
  ShoppingBag,
  Info,
  UploadCloud,
  FileSpreadsheet,
  FileCheck,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

type PrimaryTab = "overview" | "simulator" | "ledger" | "custom_csv";
type DatePreset = "all" | "august" | "september" | "october";

export default function App() {
  const [activeTab, setActiveTab] = useState<PrimaryTab>("overview");
  const [datePreset, setDatePreset] = useState<DatePreset>("all");

  // Custom uploaded CSV state
  const [customCSV, setCustomCSV] = useState<CustomCSVData | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // File Processor for CSV Upload
  const processFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setUploadError("Please upload a standard .csv spreadsheet file.");
      return;
    }
    setUploadError(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      try {
        const parsedLines = parseCSVString(text);
        if (parsedLines.length <= 1) {
          throw new Error("CSV file does not contain sufficient data rows.");
        }
        const analyzed = analyzeCSV(file.name, file.size, parsedLines);
        setCustomCSV(analyzed);
        setActiveTab("custom_csv");
      } catch (err: any) {
        setUploadError(`Could not parse CSV: ${err.message || err}`);
      }
    };
    reader.onerror = () => {
      setUploadError("Error reading the chosen file.");
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  // Interaction State filters (shared across all components)
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Filter raw dataset based on date range preset
  const dateFilteredDataset = useMemo(() => {
    return TRANSACTION_DATA.filter((t) => {
      if (datePreset === "august") {
        return t.date.startsWith("2025-08");
      }
      if (datePreset === "september") {
        return t.date.startsWith("2025-09");
      }
      if (datePreset === "october") {
        return t.date.startsWith("2025-10");
      }
      return true; // "allTime"
    });
  }, [datePreset]);

  // Secondary reactive dataset supporting live chart highlighting and isolations
  const fullyFilteredDataset = useMemo(() => {
    return dateFilteredDataset.filter((t) => {
      const matchesProduct = !selectedProduct || t.product === selectedProduct;
      const matchesPayment = !selectedPayment || t.paymentMethod === selectedPayment;
      const matchesDate = !selectedDate || t.date === selectedDate;
      return matchesProduct && matchesPayment && matchesDate;
    });
  }, [dateFilteredDataset, selectedProduct, selectedPayment, selectedDate]);

  const hasTriggeredIsolations = selectedProduct || selectedPayment || selectedDate;

  const clearAllGlobalIsolations = () => {
    setSelectedProduct(null);
    setSelectedPayment(null);
    setSelectedDate(null);
  };

  return (
    <div className="bg-[#05070A] text-white min-h-screen flex flex-col selection:bg-[#3B82F6]/30 selection:text-white relative" id="dashboard-app-container">
      {/* IMMERSIVE GRADIENT BACKGROUNDS */}
      <div 
        className="fixed inset-0 pointer-events-none z-0 opacity-80"
        style={{
          background: "radial-gradient(circle at 50% -20%, rgba(59, 130, 246, 0.12), transparent 70%)"
        }}
      />
      <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-[#3B82F6]/5 rounded-full blur-3xl pointer-events-none z-0" />

      {/* STUNNING CHROME GLASSMAPPING HEADER */}
      <header className="h-16 flex items-center justify-between px-6 border-b border-white/[0.08] bg-[#0A0C12]/80 backdrop-blur-md sticky top-0 z-40 shrink-0 relative">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#3B82F6] rounded-lg shadow-[0_0_15px_rgba(59,130,246,0.5)] flex items-center justify-center relative">
            <Sparkles className="h-4.5 w-4.5 text-white" />
            <span className="absolute -bottom-0.5 -right-0.5 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          </div>
          
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold tracking-tight text-sm uppercase text-white font-display">VANTAGE ANALYTICS</span>
              <span className="text-[9px] font-mono tracking-widest text-[#94A3B8] border border-white/[0.08] px-1.5 py-0.2 rounded bg-white/[0.02]">V1.4 LIVE</span>
            </div>
            <p className="text-[10px] text-[#94A3B8] hidden sm:block">Apparel & Trouser Sales Enterprise Client Logs</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex text-xs text-[#94A3B8] items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Data Refreshed: Just Now</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-[#1E293B] border border-white/[0.08] flex items-center justify-center text-[10px] font-bold text-[#94A3B8] select-none uppercase">
            TA
          </div>
        </div>
      </header>

      {/* DUAL COLUMN SYSTEM SIDE CONTAINER */}
      <div className="flex flex-1 relative z-10 w-full max-w-[1400px] mx-auto min-h-0">
        
        {/* DESKTOP INTEGRATED SIDEBAR NAVBAR */}
        <aside className="w-60 border-r border-white/[0.08] p-6 hidden md:flex flex-col gap-8 shrink-0 select-none bg-[#07090E]/40">
          
          {/* Navigation Section 1: Main Menu */}
          <nav className="flex flex-col gap-2">
            <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#94A3B8] mb-2 px-1">
              Main Menu
            </div>
            
            <button
              onClick={() => setActiveTab("overview")}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all border ${
                activeTab === "overview"
                  ? "bg-white/[0.03] text-white border-white/[0.08] shadow-[0_0_10px_rgba(59,130,246,0.15)]"
                  : "text-[#94A3B8] hover:text-white hover:bg-white/[0.01] border-transparent"
              }`}
            >
              <Grid className={`h-4 w-4 ${activeTab === "overview" ? "text-[#3B82F6]" : "text-[#94A3B8]"}`} />
              <span>Analytics Hub</span>
            </button>

            {customCSV && (
              <button
                onClick={() => setActiveTab("custom_csv")}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all border ${
                  activeTab === "custom_csv"
                    ? "bg-white/[0.03] text-white border-[#3B82F6]/60 shadow-[0_0_10px_rgba(59,130,246,0.2)]"
                    : "text-emerald-400 hover:text-white hover:bg-white/[0.01] border-transparent"
                }`}
              >
                <FileCheck className={`h-4 w-4 ${activeTab === "custom_csv" ? "text-emerald-400" : "text-emerald-500"}`} />
                <span className="truncate">Active: CSV Chart Hub</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab("simulator")}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all border ${
                activeTab === "simulator"
                  ? "bg-white/[0.03] text-white border-white/[0.08] shadow-[0_0_10px_rgba(59,130,246,0.15)]"
                  : "text-[#94A3B8] hover:text-white hover:bg-white/[0.01] border-transparent"
              }`}
            >
              <Sliders className={`h-4 w-4 ${activeTab === "simulator" ? "text-[#3B82F6]" : "text-[#94A3B8]"}`} />
              <span>What-If Simulator</span>
            </button>

            <button
              onClick={() => setActiveTab("ledger")}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all border ${
                activeTab === "ledger"
                  ? "bg-white/[0.03] text-white border-white/[0.08] shadow-[0_0_10px_rgba(59,130,246,0.15)]"
                  : "text-[#94A3B8] hover:text-white hover:bg-white/[0.01] border-transparent"
              }`}
            >
              <Database className={`h-4 w-4 ${activeTab === "ledger" ? "text-[#3B82F6]" : "text-[#94A3B8]"}`} />
              <span>Data Ledger Logs</span>
            </button>
          </nav>

          {/* Quick Upload Sandbox area in Sidebar */}
          <div className="flex flex-col gap-2 border-t border-white/[0.06] pt-4">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#94A3B8] px-1">
              CSV Source File
            </span>
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`p-3.5 rounded-xl border border-dashed transition-all text-center relative flex flex-col items-center justify-center ${
                isDragging
                  ? "bg-blue-500/10 border-[#3B82F6]"
                  : "bg-white/[0.01] border-white/[0.12] hover:border-white/[0.2] hover:bg-white/[0.02]"
              }`}
            >
              <input
                type="file"
                accept=".csv"
                id="sidebar-csv-file-id"
                onChange={handleFileSelect}
                className="hidden"
              />
              <label htmlFor="sidebar-csv-file-id" className="cursor-pointer flex flex-col items-center w-full">
                <UploadCloud className="h-5.5 w-5.5 text-[#3B82F6] mb-1.5 animate-bounce" />
                <span className="text-[10px] font-extrabold text-white uppercase tracking-wider block">
                  {customCSV ? "Drop modern file" : "Upload CSV file"}
                </span>
                <span className="text-[9px] text-slate-400 font-mono mt-0.5 block">
                  Supports drag & drop
                </span>
              </label>
            </div>
            {uploadError && (
              <p className="text-[9px] text-[#EF4444] font-mono leading-tight px-1 mt-0.5">
                {uploadError}
              </p>
            )}
          </div>

          {/* Navigation Section 2: Scope Period presets */}
          <nav className="flex flex-col gap-2">
            <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#94A3B8] mb-2 px-1 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>Scope Period</span>
            </div>

            {(["all", "august", "september", "october"] as DatePreset[]).map((p) => {
              const label = 
                p === "all" ? "All Scope" : 
                p === "august" ? "August '25" : 
                p === "september" ? "September '25" : "October '25";
              const isSelected = datePreset === p;

              return (
                <button
                  key={p}
                  onClick={() => {
                    setDatePreset(p);
                    clearAllGlobalIsolations();
                  }}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all border ${
                    isSelected
                      ? "bg-white/[0.03] text-white border-white/[0.08]"
                      : "text-[#94A3B8] hover:text-white hover:bg-white/[0.01] border-transparent"
                  }`}
                >
                  <span>{label}</span>
                  {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] shadow-[0_0_6px_#3B82F6] animate-pulse" />}
                </button>
              );
            })}
          </nav>

          {/* Sidebar Status Info Card */}
          <div className="mt-auto pt-6 border-t border-white/[0.06] text-[11px] text-[#94A3B8] font-mono space-y-2 select-none">
            <div className="flex justify-between">
              <span>Population:</span>
              <span className="text-white font-semibold font-mono">{dateFilteredDataset.length}</span>
            </div>
            {hasTriggeredIsolations && (
              <div className="flex justify-between text-amber-400">
                <span>Isolated:</span>
                <span className="font-bold">{fullyFilteredDataset.length}</span>
              </div>
            )}
            <div className="bg-white/[0.02] border border-white/[0.06] rounded-lg p-2.5 mt-2 text-[10px] uppercase font-sans tracking-wide leading-relaxed text-center">
              SYSTEM ONLINE
            </div>
          </div>
        </aside>

        {/* COMPONENT VIEWS PORTAL MAIN WINDOW */}
        <main className="flex-1 px-4 py-6 sm:px-8 space-y-6 overflow-hidden min-w-0">
          
          {/* MOBILE NAVIGATION SYSTEM OVERLAYS */}
          <div className="md:hidden flex flex-col gap-3 mb-2 shrink-0">
            {/* View selectors for mobile */}
            <div className="flex bg-white/[0.02] p-1 rounded-xl border border-white/[0.08]" id="mobile-tabs-bar">
              {(customCSV
                ? ["overview", "custom_csv", "simulator", "ledger"]
                : ["overview", "simulator", "ledger"]
              ).map((tab) => {
                const label =
                  tab === "overview"
                    ? "Hub"
                    : tab === "custom_csv"
                    ? "Custom CSV"
                    : tab === "simulator"
                    ? "What-If"
                    : "Ledger Logs";
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab as PrimaryTab)}
                    className={`flex-1 text-center py-2 text-xs font-bold rounded-lg transition-all ${
                      activeTab === tab
                        ? "bg-white/[0.05] text-white border border-white/[0.08]"
                        : "text-[#94A3B8]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Scope selectors for mobile */}
            <div className="flex bg-white/[0.02] p-1 rounded-xl border border-white/[0.08] overflow-x-auto gap-1" id="mobile-presets-bar">
              {(["all", "august", "september", "october"] as DatePreset[]).map((p) => {
                const label = 
                  p === "all" ? "All Time" : 
                  p === "august" ? "August" : 
                  p === "september" ? "September" : "October";
                return (
                  <button
                    key={p}
                    onClick={() => {
                      setDatePreset(p);
                      clearAllGlobalIsolations();
                    }}
                    className={`flex-1 text-center py-1.5 px-3.5 text-[10px] font-bold rounded-md whitespace-nowrap ${
                      datePreset === p
                        ? "bg-[#3B82F6] text-white shadow-sm"
                        : "text-[#94A3B8] hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#94A3B8]">
            <div className="flex items-center gap-1">
              <span className="text-xs uppercase font-extrabold tracking-wider font-mono text-white/[0.85]">
                {activeTab === "overview"
                  ? "Analytics Overview"
                  : activeTab === "custom_csv"
                  ? "Custom CSV Insights"
                  : activeTab === "simulator"
                  ? "Pricing Playground"
                  : "Audit Registry"}
              </span>
            </div>

            <div className="flex items-center gap-3 font-mono">
              {hasTriggeredIsolations && (
                <button
                  onClick={clearAllGlobalIsolations}
                  className="flex items-center space-x-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-bold border border-amber-500/25 px-3 py-1.5 rounded-xl transition-all"
                >
                  <FilterX className="h-3.5 w-3.5" />
                  <span>Reset All Highlight Isolations</span>
                </button>
              )}
            </div>
          </div>

          {/* COMPONENT VIEWS PORTAL */}
          <div id="dashboard-portal-space" className="min-h-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.18 }}
                className="space-y-6"
              >
                {activeTab === "overview" && (
                  <>
                    {/* Welcome Header and Upload CSV card */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="welcome-source-grid">
                      {/* Left side: Guide description */}
                      <div className="lg:col-span-2 p-5 bg-[#0A0C12]/60 rounded-2xl border border-white/[0.08] backdrop-blur-md flex flex-col justify-between">
                        <div>
                          <div className="flex items-center space-x-2.5">
                            <div className="p-2 bg-[#3B82F6]/10 border border-[#3B82F6]/20 text-[#3B82F6] rounded-xl shadow-[0_0_8px_rgba(59,130,246,0.1)]">
                              <Info className="h-4 w-4" />
                            </div>
                            <h4 className="text-xs font-extrabold text-white uppercase tracking-wider">Dynamic Interactive Analytics Portal</h4>
                          </div>
                          
                          <p className="text-xs text-[#94A3B8] leading-relaxed mt-4">
                            Explore transaction logs dynamically. Drill down on data elements by clicking product lines, payment types, or timeline peaks to instantly highlight and isolate correlations. 
                          </p>
                          <p className="text-xs text-[#94A3B8] leading-relaxed mt-2">
                            To view and plot dynamic charts from <strong className="text-white font-semibold">any CSV dataset</strong> (such as your own custom business reports, user tables, logs, or transactions), simply drop your spreadsheet into the interactive parser box!
                          </p>
                        </div>

                        {hasTriggeredIsolations && (
                          <div className="flex space-x-2 items-center text-[10px] font-mono text-amber-300 bg-amber-500/5 px-2.5 py-1.5 rounded-lg border border-amber-500/15 shrink-0 uppercase tracking-wide mt-4 w-fit">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                            <span>Isolations Active ({fullyFilteredDataset.length} rows)</span>
                          </div>
                        )}
                      </div>

                      {/* Right side: Dynamic Landing Uploader Dropzone */}
                      <div
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        className={`p-5 rounded-2xl border border-dashed transition-all flex flex-col items-center justify-center text-center cursor-pointer min-h-[160px] ${
                          isDragging
                            ? "bg-blue-500/10 border-[#3B82F6] shadow-[0_0_15px_rgba(59,130,246,0.15)]"
                            : "bg-[#0A0C12]/40 border-white/[0.12] hover:border-[#3B82F6]/40 hover:bg-white/[0.02]"
                        }`}
                      >
                        <input
                          type="file"
                          accept=".csv"
                          id="landing-panel-csv-id"
                          onChange={handleFileSelect}
                          className="hidden"
                        />
                        <label htmlFor="landing-panel-csv-id" className="cursor-pointer flex flex-col items-center justify-center w-full h-full">
                          <div className="w-10 h-10 rounded-full bg-white/[0.02] border border-white/[0.08] flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                            <UploadCloud className="h-5 w-5 text-[#3B82F6]" />
                          </div>
                          <span className="text-xs font-extrabold text-white uppercase tracking-wider block">
                            Visualize Any Custom CSV File
                          </span>
                          <span className="text-[10px] text-slate-400 max-w-xs mt-1 leading-normal font-sans block">
                            Drag your file here or click to parse & plot charts dynamically!
                          </span>
                        </label>
                      </div>
                    </div>

                    {/* 1. Stat cards block */}
                    <StatCards
                      transactions={hasTriggeredIsolations ? fullyFilteredDataset : dateFilteredDataset}
                      selectedProductFilter={selectedProduct}
                      setSelectedProductFilter={setSelectedProduct}
                      selectedPaymentFilter={selectedPayment}
                      setSelectedPaymentFilter={setSelectedPayment}
                    />

                    {/* 2. Charts segment */}
                    <DashboardCharts
                      transactions={hasTriggeredIsolations ? fullyFilteredDataset : dateFilteredDataset}
                      onDateSelect={(d) => {
                        setSelectedDate(selectedDate === d ? null : d);
                      }}
                      selectedDate={selectedDate}
                      onProductSelect={(p) => {
                        setSelectedProduct(selectedProduct === p ? null : p);
                      }}
                      selectedProduct={selectedProduct}
                      onPaymentSelect={(pm) => {
                        setSelectedPayment(selectedPayment === pm ? null : pm);
                      }}
                      selectedPayment={selectedPayment}
                    />

                    {/* 3. Embedded Quick Ledger Preview */}
                    <div className="pt-4 border-t border-white/[0.08]">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-2">
                          <ShoppingBag className="h-4 w-4 text-[#3B82F6]" />
                          <h3 className="font-bold text-white tracking-tight text-sm uppercase">Active Scope Ledger Segment</h3>
                        </div>
                        <button
                          onClick={() => setActiveTab("ledger")}
                          className="text-xs text-[#3B82F6] font-bold hover:text-blue-400 hover:underline flex items-center gap-1 transition-all"
                        >
                          <span>Launch Detailed Ledger Registry</span>
                          <span>&rarr;</span>
                        </button>
                      </div>
                      
                      <TransactionTable
                        transactions={hasTriggeredIsolations ? fullyFilteredDataset : dateFilteredDataset}
                        selectedProductFilter={selectedProduct}
                        setSelectedProductFilter={setSelectedProduct}
                        selectedPaymentFilter={selectedPayment}
                        setSelectedPaymentFilter={setSelectedPayment}
                        selectedDateFilter={selectedDate}
                        setSelectedDateFilter={setSelectedDate}
                        entireDataset={TRANSACTION_DATA}
                      />
                    </div>
                  </>
                )}

                {activeTab === "custom_csv" && customCSV && (
                  <CustomCSVVisualizer
                    customData={customCSV}
                    onUpdateCSVData={(updatedData) => setCustomCSV(updatedData)}
                    onClearCustomCSV={() => {
                      setCustomCSV(null);
                      setActiveTab("overview");
                    }}
                  />
                )}

                {activeTab === "simulator" && (
                  <div className="space-y-4">
                    {/* Information alert bar */}
                    <div className="p-4 bg-white/[0.02] rounded-2xl border border-white/[0.08] backdrop-blur-md flex items-start space-x-3">
                      <div className="p-2 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-lg shrink-0 mt-0.5">
                        <Sliders className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider">Pricing Optimization Playground</h4>
                        <p className="text-[11px] text-[#94A3B8] leading-normal max-w-4xl mt-0.5">
                          Test and evaluate retail merchandising pricing strategies across our 116 records. Move individual product pricing up or down. High Price Elasticity indicates that raising prices reduces order volume heavily, while lowering prices generates substantial customer transaction volume surges.
                        </p>
                      </div>
                    </div>

                    {/* Pricing scenario tool */}
                    <WhatIfSimulator transactions={TRANSACTION_DATA} />
                  </div>
                )}

                {activeTab === "ledger" && (
                  <div className="space-y-4">
                    {/* Detailed statistics summary bar */}
                    <div className="p-4 bg-white/[0.02] rounded-2xl border border-white/[0.08] backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start space-x-3">
                        <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg shrink-0 mt-0.5 md:mt-0">
                          <Database className="h-4 w-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-white uppercase tracking-wider">Enterprise Audit logs & Records Database</h4>
                          <p className="text-[11px] text-[#94A3B8] leading-normal max-w-4xl mt-0.5">
                            View details of all custom filtered logs. Click on any record to unfold expansion drawers displaying complete basket companion transactions. Use csv/json widgets to download the current custom filtered view.
                          </p>
                        </div>
                      </div>
                      {hasTriggeredIsolations && (
                        <button
                          onClick={clearAllGlobalIsolations}
                          className="text-xs font-bold text-amber-300 hover:text-white bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-xl transition-all self-start md:self-auto shrink-0"
                        >
                          Clear Global Highlights
                        </button>
                      )}
                    </div>

                    {/* Primary Ledger Table */}
                    <TransactionTable
                      transactions={dateFilteredDataset}
                      selectedProductFilter={selectedProduct}
                      setSelectedProductFilter={setSelectedProduct}
                      selectedPaymentFilter={selectedPayment}
                      setSelectedPaymentFilter={setSelectedPayment}
                      selectedDateFilter={selectedDate}
                      setSelectedDateFilter={setSelectedDate}
                      entireDataset={TRANSACTION_DATA}
                    />
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* FOOTER METRIC BRAND */}
      <footer className="py-6 mt-auto border-t border-white/[0.08] bg-[#07090E]/80 text-center select-none text-[10px] text-[#94A3B8] font-mono leading-relaxed relative z-25">
        <p className="tracking-widest uppercase">VANTAGE Merchandising Platform &bull; Data Range [2025-08-15 | 2025-10-07]</p>
        <p className="mt-1 text-white/[0.2] font-sans">Calculated on standard static transaction files. Prepared natively for web environments.</p>
      </footer>
    </div>
  );
}
