import React, { useState, useMemo } from "react";
import { Sliders, RefreshCw, Sparkles, TrendingUp, HelpCircle, AlertCircle } from "lucide-react";
import { motion } from "motion/react";
import { Transaction } from "../data";

interface WhatIfSimulatorProps {
  transactions: Transaction[];
}

export const WhatIfSimulator: React.FC<WhatIfSimulatorProps> = ({ transactions }) => {
  // Extract unique products with their baseline pricing & transaction frequencies
  const baseProducts = useMemo(() => {
    const map: Record<string, { basePrice: number; originalUnits: number; originalRevenue: number }> = {};
    
    transactions.forEach((t) => {
      if (!map[t.product]) {
        map[t.product] = { basePrice: t.price, originalUnits: 0, originalRevenue: 0 };
      }
      map[t.product].originalUnits += 1;
      map[t.product].originalRevenue += t.price;
    });

    return Object.entries(map).map(([name, data]) => ({
      name,
      basePrice: data.basePrice,
      originalUnits: data.originalUnits,
      originalRevenue: data.originalRevenue,
    }));
  }, [transactions]);

  // Pricing adjustments state: maps product names to percentage offset (-50 to +50)
  const [adjustments, setAdjustments] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    transactions.forEach((t) => {
      initial[t.product] = 0; // 0% change initially
    });
    return initial;
  });

  // Price Elasticity coefficient: How sensitive buyers are to pricing adjustments
  // Classical elasticity: % change in Demand / % change in Price. High elasticity means buyers are super sensitive.
  const [elasticity, setElasticity] = useState<number>(-1.2); // Typical default coefficient
  const [selectedProduct, setSelectedProduct] = useState<string>(baseProducts[0]?.name || "");

  const handleSliderChange = (productName: string, value: number) => {
    setAdjustments((prev) => ({
      ...prev,
      [productName]: value,
    }));
  };

  const handleReset = () => {
    const resetState: Record<string, number> = {};
    baseProducts.forEach((p) => {
      resetState[p.name] = 0;
    });
    setAdjustments(resetState);
    setElasticity(-1.2);
  };

  // Run dynamic calculation model for adjusted values
  const simulationResult = useMemo(() => {
    let simulatedTotalRevenue = 0;
    let originalTotalRevenue = 0;
    let simulatedTotalUnits = 0;
    let originalTotalUnits = 0;

    const productSimulations = baseProducts.map((p) => {
      const pctChange = adjustments[p.name] || 0; // e.g. +20%
      const newPrice = p.basePrice * (1 + pctChange / 100);
      
      // Calculate demand impact from elasticity: % Price Change * Elasticity Coeff = % Demand Change
      // e.g., +20% price * -1.2 elasticity = -24% demand change
      const demandPctChange = (pctChange / 100) * elasticity;
      const newUnitsRaw = p.originalUnits * (1 + demandPctChange);
      
      // Cap minimum units sold to 0, and round to integer
      const newUnits = Math.max(0, Math.round(newUnitsRaw));
      const simulatedRevenue = newUnits * newPrice;

      simulatedTotalRevenue += simulatedRevenue;
      originalTotalRevenue += p.originalRevenue;
      simulatedTotalUnits += newUnits;
      originalTotalUnits += p.originalUnits;

      return {
        ...p,
        newPrice,
        newUnits,
        simulatedRevenue,
        unitsDelta: newUnits - p.originalUnits,
        revenueDelta: simulatedRevenue - p.originalRevenue,
        pctChange,
      };
    });

    const revenueDelta = simulatedTotalRevenue - originalTotalRevenue;
    const unitsDelta = simulatedTotalUnits - originalTotalUnits;

    return {
      productSimulations,
      simulatedTotalRevenue,
      originalTotalRevenue,
      simulatedTotalUnits,
      originalTotalUnits,
      revenueDelta,
      unitsDelta,
    };
  }, [baseProducts, adjustments, elasticity]);

  const activeSimProduct = simulationResult.productSimulations.find((p) => p.name === selectedProduct);

  return (
    <div className="bg-white/[0.02] border border-white/[0.08] backdrop-blur-md rounded-2xl shadow-xl p-6" id="what-if-simulator-main">
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-white/[0.08] pb-5 mb-5 gap-4">
        <div className="flex items-center space-x-3">
          <span className="p-2 bg-[#3B82F6]/10 text-[#3B82F6] border border-[#3B82F6]/20 rounded-lg">
            <Sliders className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-semibold text-white tracking-tight text-lg">Enterprise Pricing Simulator</h3>
            <p className="text-xs text-slate-400">Model revenue yield based on local demand elasticity parameters</p>
          </div>
        </div>
        
        <button
          onClick={handleReset}
          className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-300 border border-white/[0.08] hover:text-white hover:bg-white/[0.05] hover:border-white/[0.15] transition-all select-none self-start md:self-auto cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#3B82F6]" />
          <span>Reset Model</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="simulator-grid-nested">
        {/* MODELLING PARAMETERS CONTROL SCREEN */}
        <div className="lg:col-span-2 space-y-5 border-r border-[#3B82F6]/5 pr-0 lg:pr-6" id="parameters-section">
          {/* Elasticity coefficient selection */}
          <div className="p-4 bg-black/40 rounded-xl border border-white/[0.08]">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-300 flex items-center space-x-1.5 animate-pulse">
                <span>Customer Price Elasticity (Demand Reaction)</span>
                <div className="relative group flex items-center">
                  <HelpCircle className="h-3.5 w-3.5 text-slate-500 hover:text-slate-300 cursor-help" />
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-2.5 bg-slate-900 border border-slate-700 rounded-lg shadow-xl text-[11px] text-slate-300 leading-normal font-sans opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-10">
                    Determines the % volume drop per 1% price increase (and vice versa). Typically defaults to -1.2 for retail apparel.
                  </div>
                </div>
              </label>
              <span className="text-xs font-mono font-bold text-[#3B82F6] bg-[#3B82F6]/10 px-2 py-0.5 rounded border border-[#3B82F6]/20">
                {elasticity === 0 ? "Perfectly Inelastic" : `${elasticity.toFixed(1)}x coefficient`}
              </span>
            </div>
            
            <input
              type="range"
              min="-2.5"
              max="0"
              step="0.1"
              value={elasticity}
              onChange={(e) => setElasticity(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-ew-resize accent-[#3B82F6]"
            />
            
            <div className="flex justify-between items-center text-[10px] text-slate-500 mt-2 font-mono">
              <span title="Volume drops heavily of adjustments upwards">Highly Elastic (-2.5)</span>
              <span title="Slight response to updates">Rational Apparel (-1.2)</span>
              <span title="Demand steady regardless of updates">No Elasticity (0.0)</span>
            </div>
          </div>

          {/* Product selector list */}
          <div>
            <span className="text-xs font-semibold text-slate-300 block mb-2.5">
              Adjust Price by Product Category :
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5" id="elasticity-products-selector">
              {simulationResult.productSimulations.map((p) => {
                const isSelected = selectedProduct === p.name;
                const hasAdj = p.pctChange !== 0;
                
                return (
                  <div
                    key={p.name}
                    onClick={() => setSelectedProduct(p.name)}
                    className={`p-2.5 rounded-xl border cursor-pointer select-none transition-all flex flex-col justify-between ${
                      isSelected
                        ? "bg-[#3B82F6]/10 border-[#3B82F6] text-white shadow-[0_0_15px_rgba(59,130,246,0.15)]"
                        : "bg-black/30 border-white/[0.06] hover:border-white/[0.12] hover:bg-white/[0.03]"
                    }`}
                  >
                    <span className="text-[10px] font-bold text-slate-300 leading-tight truncate" title={p.name}>
                      {p.name}
                    </span>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs font-mono font-bold text-white">
                        ${p.basePrice.toFixed(2)}
                      </span>
                      {hasAdj ? (
                        <span className={`text-[10px] px-1 rounded-md font-mono ${p.pctChange > 0 ? "text-emerald-400 bg-emerald-500/5 font-bold" : "text-rose-400 bg-rose-500/5 font-bold"}`}>
                          {p.pctChange > 0 ? `+${p.pctChange}%` : `${p.pctChange}%`}
                        </span>
                      ) : (
                        <span className="text-[9px] text-slate-500 font-mono">Baseline</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Product Adjuster Slider Card */}
          {activeSimProduct && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 bg-black/40 border border-white/[0.08] rounded-xl"
              id="active-pricing-adjuster-panel"
            >
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    {activeSimProduct.name} Pricing
                  </h4>
                  <p className="text-[10px] text-slate-400 font-mono">
                    Original Price: ${activeSimProduct.basePrice.toFixed(2)} | Frequency: {activeSimProduct.originalUnits} orders
                  </p>
                </div>
                <div className="flex items-end flex-col">
                  <span className={`text-sm font-mono font-bold ${
                    activeSimProduct.pctChange > 0 ? "text-emerald-400 animate-pulse" : activeSimProduct.pctChange < 0 ? "text-rose-400" : "text-slate-400"
                  }`}>
                    {activeSimProduct.pctChange > 0 ? `+${activeSimProduct.pctChange}%` : `${activeSimProduct.pctChange}%`}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono mt-0.5">
                    Resulting price: ${activeSimProduct.newPrice.toFixed(2)}
                  </span>
                </div>
              </div>

              <input
                type="range"
                min="-50"
                max="50"
                step="5"
                value={adjustments[selectedProduct] || 0}
                onChange={(e) => handleSliderChange(selectedProduct, parseInt(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-ew-resize accent-[#3B82F6] mt-2"
              />

              <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono mt-2">
                <span>Maximum Discount (-50%)</span>
                <span>Baseline Price</span>
                <span>Maximum Premium (+50%)</span>
              </div>

              {/* Estimated Local Delta of this Product Item */}
              <div className="mt-4 pt-3 border-t border-white/[0.08] grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-white/[0.02] p-2 rounded-lg border border-white/[0.04]">
                  <span className="text-[9px] text-slate-500 uppercase block font-bold">Units Volume</span>
                  <span className="text-xs font-mono font-bold text-white flex items-center space-x-1 mt-0.5">
                    <span>{activeSimProduct.newUnits} pcs</span>
                    {activeSimProduct.unitsDelta !== 0 && (
                      <span className={`text-[10px] ${activeSimProduct.unitsDelta > 0 ? "text-emerald-400" : "text-rose-400"}`}>
                        ({activeSimProduct.unitsDelta > 0 ? `+${activeSimProduct.unitsDelta}` : activeSimProduct.unitsDelta})
                      </span>
                    )}
                  </span>
                </div>

                <div className="bg-white/[0.02] p-2 rounded-lg border border-white/[0.04]">
                  <span className="text-[9px] text-slate-500 uppercase block font-bold">Baseline Rev</span>
                  <span className="text-xs font-mono font-bold text-slate-300 block mt-0.5">
                    ${activeSimProduct.originalRevenue.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="bg-white/[0.02] p-2 rounded-lg border border-white/[0.04]">
                  <span className="text-[9px] text-slate-500 uppercase block font-bold">Simulated Rev</span>
                  <span className="text-xs font-mono font-bold text-white block mt-0.5">
                    ${activeSimProduct.simulatedRevenue.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="bg-white/[0.02] p-2 rounded-lg border border-white/[0.04]">
                  <span className="text-[9px] text-slate-500 uppercase block font-bold">Yield Delta</span>
                  <span className={`text-xs font-mono font-bold block mt-0.5 ${
                    activeSimProduct.revenueDelta > 0 ? "text-emerald-400" : activeSimProduct.revenueDelta < 0 ? "text-rose-400" : "text-slate-500"
                  }`}>
                    {activeSimProduct.revenueDelta > 0 ? `+$${activeSimProduct.revenueDelta.toFixed(0)}` : activeSimProduct.revenueDelta < 0 ? `-$${Math.abs(activeSimProduct.revenueDelta).toFixed(0)}` : "$0.00"}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* RIGHT COMPONENT: ESTIMATED ENTERPRISE IMPACT SUMMARY SCREEN */}
        <div className="flex flex-col justify-between" id="summary-section">
          <div className="bg-black/50 p-5 rounded-2xl border border-white/[0.08] h-full flex flex-col justify-between shadow-[0_0_20px_rgba(59,130,246,0.04)]" id="forecast-card-inner">
            <div>
              <span className="text-[10px] font-extrabold uppercase text-[#3B82F6] tracking-wider bg-[#3B82F6]/10 border border-[#3B82F6]/20 px-2 py-0.5 rounded">
                Dynamic Forecast Mode
              </span>
              <h4 className="text-base font-bold text-white tracking-tight mt-2.5">
                Simulated Enterprise Performance
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal mt-1">
                Combines adjusted retail prices with price elastic demand parameters.
              </p>

              {/* Visual Bars Comparison */}
              <div className="space-y-4 my-5" id="sim-visual-bars">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1 font-mono">
                    <span className="text-slate-400">Baseline Revenue</span>
                    <span className="text-slate-300 font-bold">${simulationResult.originalTotalRevenue.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
                  </div>
                  <div className="w-full bg-white/[0.04] h-2.5 rounded-full overflow-hidden border border-white/[0.06]">
                    <div className="bg-slate-750 h-full rounded-full transition-all" style={{ width: "100%" }} />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1 font-mono">
                    <span className="text-slate-400">Projected Revenue</span>
                    <span className="text-white font-bold">${simulationResult.simulatedTotalRevenue.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
                  </div>
                  <div className="w-full bg-white/[0.04] h-2.5 rounded-full overflow-hidden border border-white/[0.06]">
                    {/* Size comparison */}
                    <div
                      className={`h-full rounded-full transition-all ${
                        simulationResult.revenueDelta > 0 ? "bg-[#3B82F6]" : "bg-rose-500"
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(10, (simulationResult.simulatedTotalRevenue / simulationResult.originalTotalRevenue) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Delta Highlight metrics */}
            <div className="mt-4 pt-4 border-t border-white/[0.08] space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Estimated Demand Deviation</span>
                <span className={`text-xs font-mono font-bold ${
                  simulationResult.unitsDelta > 0 ? "text-emerald-400" : simulationResult.unitsDelta < 0 ? "text-rose-400" : "text-slate-400"
                }`}>
                  {simulationResult.unitsDelta > 0 ? `+${simulationResult.unitsDelta}` : simulationResult.unitsDelta} units ({simulationResult.originalTotalUnits > 0 ? `${((simulationResult.unitsDelta / simulationResult.originalTotalUnits) * 100).toFixed(1)}%` : "0%"})
                </span>
              </div>

              <div className="flex p-3 rounded-xl bg-black/40 border border-white/[0.08] items-center space-x-3.5">
                <div className={`p-2.5 rounded-xl border ${
                  simulationResult.revenueDelta > 0
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                    : simulationResult.revenueDelta < 0
                    ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                    : "bg-slate-800 text-slate-400 border-slate-700/50"
                }`}>
                  <TrendingUp className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Est. Revenue shift</span>
                  <span className={`text-base font-mono font-extrabold ${
                    simulationResult.revenueDelta > 0 ? "text-emerald-400" : simulationResult.revenueDelta < 0 ? "text-rose-400" : "text-slate-300"
                  }`}>
                    {simulationResult.revenueDelta > 0 ? `+$${simulationResult.revenueDelta.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : `$${simulationResult.revenueDelta.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                  </span>
                </div>
              </div>
              
              <div className="p-2.5 rounded-lg bg-white/[0.01] border border-white/[0.04] flex items-start space-x-2">
                <AlertCircle className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                <p className="text-[9px] text-slate-500 leading-normal font-mono">
                  Elasticity model parameters are theoretical guides. Competitive market actions and brand retention curves affect true consumer response bounds.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
