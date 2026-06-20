import React from "react";
import { DollarSign, ShoppingBag, CreditCard, Tag, TrendingUp, Info } from "lucide-react";
import { motion } from "motion/react";
import { Transaction } from "../data";

interface StatCardsProps {
  transactions: Transaction[];
  selectedProductFilter: string | null;
  setSelectedProductFilter: (p: string | null) => void;
  selectedPaymentFilter: string | null;
  setSelectedPaymentFilter: (pm: string | null) => void;
}

export const StatCards: React.FC<StatCardsProps> = ({
  transactions,
  selectedProductFilter,
  setSelectedProductFilter,
  selectedPaymentFilter,
  setSelectedPaymentFilter,
}) => {
  // Aggregate calculations
  const totalRevenue = transactions.reduce((sum, t) => sum + t.price, 0);
  const totalUnits = transactions.length;
  
  // Unique orders
  const uniqueOrderNumbers = new Set(transactions.map((t) => t.orderNumber));
  const uniqueOrdersCount = uniqueOrderNumbers.size;
  
  const averageOrderValue = uniqueOrdersCount > 0 ? totalRevenue / uniqueOrdersCount : 0;
  
  // Calculate top product
  const productCounts: Record<string, { count: number; revenue: number }> = {};
  transactions.forEach((t) => {
    if (!productCounts[t.product]) {
      productCounts[t.product] = { count: 0, revenue: 0 };
    }
    productCounts[t.product].count += 1;
    productCounts[t.product].revenue += t.price;
  });
  
  let topProduct = "N/A";
  let maxProdCount = 0;
  Object.entries(productCounts).forEach(([prod, data]) => {
    if (data.count > maxProdCount) {
      maxProdCount = data.count;
      topProduct = prod;
    }
  });

  // Calculate top payment method
  const paymentCounts: Record<string, number> = {};
  transactions.forEach((t) => {
    paymentCounts[t.paymentMethod] = (paymentCounts[t.paymentMethod] || 0) + 1;
  });
  
  let topPaymentMethod = "N/A";
  let maxPayCount = 0;
  Object.entries(paymentCounts).forEach(([pm, count]) => {
    if (count > maxPayCount) {
      maxPayCount = count;
      topPaymentMethod = pm;
    }
  });

  const cardsData = [
    {
      id: "revenue",
      title: "Gross Revenue",
      value: `$${totalRevenue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtitle: `${uniqueOrdersCount} unique orders placed`,
      icon: <DollarSign className="h-5 w-5 text-[#3B82F6]" />,
      glassStyle: "bg-white/[0.02] border-white/[0.08] text-white",
      badge: "Healthy Yield",
      badgeColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/25",
      description: "Sum of all historical transactions in active date scope.",
      action: null,
      isActive: false,
    },
    {
      id: "aov",
      title: "Average Order Value (AOV)",
      value: `$${averageOrderValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtitle: `~${(totalUnits / Math.max(1, uniqueOrdersCount)).toFixed(1)} items per basket`,
      icon: <TrendingUp className="h-5 w-5 text-[#3B82F6]" />,
      glassStyle: "bg-white/[0.02] border-white/[0.08] text-white",
      badge: "+4.2% MoM",
      badgeColor: "bg-blue-500/10 text-blue-400 border-blue-500/25",
      description: "Total revenue divided by number of discrete order IDs.",
      action: null,
      isActive: false,
    },
    {
      id: "product",
      title: "Top Product Category",
      value: topProduct.split(" ").slice(0, 3).join(" "), // trim name slightly for card aesthetics
      fullValue: topProduct,
      subtitle: `${maxProdCount} units total (${Math.round((maxProdCount / Math.max(1, totalUnits)) * 100)}% of sales)`,
      icon: <Tag className="h-5 w-5 text-[#3B82F6]" />,
      glassStyle: selectedProductFilter 
        ? "bg-[#3B82F6]/5 border-[#3B82F6] shadow-[0_0_15px_rgba(59,130,246,0.25)]" 
        : "bg-white/[0.02] border-white/[0.08] hover:border-white/[0.18]",
      badge: selectedProductFilter ? "Active Filter" : "Filter Source",
      badgeColor: selectedProductFilter 
        ? "bg-[#3B82F6] text-white border-[#3B82F6]/30 shadow-[0_0_8px_rgba(59,130,246,0.5)]" 
        : "bg-white/[0.05] text-[#94A3B8] border-white/[0.1]",
      description: "Most purchased item archetype. Click to isolate this item.",
      action: () => {
        if (selectedProductFilter === topProduct) {
          setSelectedProductFilter(null);
        } else {
          setSelectedProductFilter(topProduct);
        }
      },
      isActive: !!selectedProductFilter,
    },
    {
      id: "payment",
      title: "Dominant Payment Method",
      value: topPaymentMethod,
      subtitle: `${paymentCounts[topPaymentMethod] || 0} times utilized`,
      icon: <CreditCard className="h-5 w-5 text-[#3B82F6]" />,
      glassStyle: selectedPaymentFilter 
        ? "bg-[#3B82F6]/5 border-[#3B82F6] shadow-[0_0_15px_rgba(59,130,246,0.25)]" 
        : "bg-white/[0.02] border-white/[0.08] hover:border-white/[0.18]",
      badge: selectedPaymentFilter ? "Active Filter" : "Filter Source",
      badgeColor: selectedPaymentFilter 
        ? "bg-[#3B82F6] text-white border-[#3B82F6]/30 shadow-[0_0_8px_rgba(59,130,246,0.5)]" 
        : "bg-white/[0.05] text-[#94A3B8] border-white/[0.1]",
      description: "Primary channel for transaction clearing. Click to isolate.",
      action: () => {
        if (selectedPaymentFilter === topPaymentMethod) {
          setSelectedPaymentFilter(null);
        } else {
          setSelectedPaymentFilter(topPaymentMethod);
        }
      },
      isActive: !!selectedPaymentFilter,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" id="stat-cards-container">
      {cardsData.map((card) => (
        <motion.div
          key={card.id}
          whileHover={{ y: -4 }}
          transition={{ duration: 0.18 }}
          onClick={() => card.action && card.action()}
          className={`flex flex-col justify-between p-5 rounded-2xl border backdrop-blur-md transition-all duration-300 cursor-pointer group select-none ${card.glassStyle}`}
          id={`stat-card-${card.id}`}
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-bold text-[#94A3B8] tracking-widest uppercase font-sans">
                {card.title}
              </span>
              <div className="p-2 rounded-xl bg-white/[0.02] border border-white/[0.08] group-hover:border-white/[0.18] transition-colors">
                {card.icon}
              </div>
            </div>
            
            <div className="flex items-baseline space-x-2">
              <h3 
                className="text-2xl font-extrabold font-display text-white tracking-tight leading-none"
                title={card.fullValue || card.value}
              >
                {card.value}
              </h3>
            </div>
            <p className="text-[10px] text-[#94A3B8] mt-2 font-mono font-medium tracking-wide">
              {card.subtitle}
            </p>
          </div>

          <div className="mt-5 pt-3 border-t border-white/[0.06] flex items-center justify-between">
            <span className={`text-[9px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wider border ${card.badgeColor}`}>
              {card.badge}
            </span>
            <div className="relative group/tooltip flex items-center">
              <Info className="h-3.5 w-3.5 text-[#94A3B8]/60 hover:text-white cursor-help transition-colors" />
              <div className="absolute bottom-full right-0 mb-2 w-48 p-2.5 bg-[#0B0E14] border border-white/[0.1] rounded-lg shadow-2xl text-[10px] text-[#94A3B8] leading-normal font-sans opacity-0 pointer-events-none group-hover/tooltip:opacity-100 transition-opacity duration-150 z-50">
                {card.description}
              </div>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
};
