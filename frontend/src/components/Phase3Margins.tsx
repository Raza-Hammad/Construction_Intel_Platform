import React, { useEffect, useState } from 'react';
import { useProject } from '../context/ProjectContext';
import { TrendingUp, ShieldCheck, AlertTriangle, DollarSign } from 'lucide-react';

const Phase3Margins: React.FC = () => {
  const { pricing, margins, updateMargins, zipCode } = useProject();
  const [benchmark, setBenchmark] = useState<number | null>(null);
  const [loadingBenchmark, setLoadingBenchmark] = useState(false);
  const [benchmarkError, setBenchmarkError] = useState<string | null>(null);

  const totalBaseCost = pricing.items.reduce((acc, item) => 
    acc + (item.quantity * ((item.unitMaterialCost || 0) + (item.unitLaborCost || 0))), 0);

  const overheadAmt = totalBaseCost * (margins.overhead / 100);
  const contingencyAmt = totalBaseCost * (margins.contingency / 100);
  const breakEven = totalBaseCost + overheadAmt + contingencyAmt;
  const profitAmt = breakEven * (margins.profit / 100);
  const finalBid = breakEven + profitAmt;

  const totalSqft = pricing.items.reduce((acc, item) => acc + (item.unit === 'sqft' ? item.quantity : 0), 0) || 5000;

  useEffect(() => {
    const fetchBenchmark = async () => {
      setLoadingBenchmark(true);
      setBenchmarkError(null);
      try {
        const res = await fetch('http://localhost:5000/api/benchmark', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            zipCode, 
            squareFootage: totalSqft, 
            projectType: "commercial_office" 
          })
        });
        const data = await res.json();
        if (data.available) {
          setBenchmark(data.replacementCostValue);
        } else {
          setBenchmark(null);
          setBenchmarkError("Service unavailable or API limit reached.");
        }
      } catch (err) {
        console.error("Benchmark fetch failed", err);
        setBenchmark(null);
        setBenchmarkError("Failed to fetch insurance market data.");
      } finally {
        setLoadingBenchmark(false);
      }
    };
    if (zipCode) fetchBenchmark();
  }, [zipCode, totalSqft]);

  const handleSliderChange = (field: keyof typeof margins, value: string) => {
    updateMargins({ ...margins, [field]: parseFloat(value) || 0 });
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-2xl font-bold text-slate-800">Phase 3: Margin Optimization Model</h2>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-8">
            <h3 className="font-bold text-slate-700 flex items-center gap-2">
              <TrendingUp className="text-blue-600" size={20} />
              Strategic Margin Adjustment
            </h3>

            {[
              { label: "Overhead %", field: "overhead" as const, max: 50, color: "bg-blue-600" },
              { label: "Contingency/Risk %", field: "contingency" as const, max: 30, color: "bg-orange-500" },
              { label: "Profit Margin %", field: "profit" as const, max: 40, color: "bg-green-600" }
            ].map((slider) => (
              <div key={slider.field} className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-slate-600 font-medium">{slider.label}</label>
                  <div className="flex items-center gap-2">
                    <input 
                      type="number"
                      className="w-16 text-right border border-slate-200 rounded px-2 py-1 focus:outline-blue-500"
                      value={margins[slider.field]}
                      onChange={(e) => handleSliderChange(slider.field, e.target.value)}
                    />
                    <span className="text-slate-400">%</span>
                  </div>
                </div>
                <input 
                  type="range"
                  min="0"
                  max={slider.max}
                  step="0.5"
                  className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  value={margins[slider.field]}
                  onChange={(e) => handleSliderChange(slider.field, e.target.value)}
                />
              </div>
            ))}
          </div>

          {/* Main Risk Assessment Box (Always visible because it depends on totalBaseCost) */}
          <div className={`p-5 rounded-xl border flex items-start gap-4 transition-all duration-300 shadow-sm ${
            finalBid < (totalBaseCost * 1.35) * 0.85
              ? "bg-red-50 border-red-200 text-red-900 shadow-red-100"
              : finalBid > (totalBaseCost * 1.35) * 1.15
                ? "bg-amber-50 border-amber-200 text-amber-900 shadow-amber-100"
                : "bg-green-50 border-green-200 text-green-900 shadow-green-100"
          }`}>
            {finalBid < (totalBaseCost * 1.35) * 0.85 ? (
              <AlertTriangle className="text-red-600 shrink-0 mt-1 transition-transform hover:scale-110" size={32} />
            ) : finalBid > (totalBaseCost * 1.35) * 1.15 ? (
              <AlertTriangle className="text-amber-600 shrink-0 mt-1 transition-transform hover:scale-110" size={32} />
            ) : (
              <ShieldCheck className="text-green-600 shrink-0 mt-1 transition-transform hover:scale-110" size={32} />
            )}
            <div className="flex-1">
              <div className="flex justify-between items-start mb-2">
                <p className="font-black text-xl tracking-tight">
                  {finalBid < (totalBaseCost * 1.35) * 0.85 
                    ? "Warning: Dangerously Low Bid"
                    : finalBid > (totalBaseCost * 1.35) * 1.15
                      ? "Warning: Uncompetitive High Bid"
                      : "Optimal Competitive Bid"}
                </p>
                <span className="font-mono font-bold px-3 py-1 bg-white bg-opacity-50 rounded-lg text-sm border border-black border-opacity-10">
                  Your Bid: ${finalBid.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </span>
              </div>
              
              <p className="text-sm opacity-90 leading-relaxed font-medium mb-3">
                {finalBid < (totalBaseCost * 1.35) * 0.85 
                  ? "This bid might get accepted, but you face extreme risks. A bid this low often leads to zero profit margins, hidden out-of-pocket costs, and severe financial consequences during execution." 
                  : finalBid > (totalBaseCost * 1.35) * 1.15
                    ? "This bid is significantly higher than market expectations. It has a high probability of rejection by the client because it exceeds standard optimized pricing models."
                    : "This is a mathematically optimized bid. It strikes the perfect balance between highly competitive market rates and safe, reliable profit margins for your company."}
              </p>

              <div className="bg-white bg-opacity-60 rounded-lg p-3 border border-black border-opacity-5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Market Benchmark Context</p>
                <p className="text-sm font-medium">
                  Optimal Target Bid Range based on Industry Standard Margins: 
                  <br/>
                  <span className="text-slate-600">
                    <b>${((totalBaseCost * 1.35) * 0.85).toLocaleString(undefined, { maximumFractionDigits: 0 })}</b> — <b>${((totalBaseCost * 1.35) * 1.15).toLocaleString(undefined, { maximumFractionDigits: 0 })}</b>
                  </span>
                </p>
                
                {/* Independent CoreLogic Status UI */}
                <div className="mt-3 pt-3 border-t border-slate-200">
                  {loadingBenchmark ? (
                    <div className="flex items-center gap-2 text-blue-600 text-xs animate-pulse">
                      <TrendingUp size={16} className="animate-bounce" />
                      <span className="font-bold">Fetching CoreLogic Rebuild Estimate...</span>
                    </div>
                  ) : benchmarkError ? (
                    <div className="flex items-center gap-2 text-red-600 text-xs">
                      <AlertTriangle size={16} />
                      <span>{benchmarkError}</span>
                    </div>
                  ) : benchmark ? (
                    <p className="text-xs text-slate-600 font-medium">
                      CoreLogic Rebuild Estimate for zip {zipCode}: <b>${benchmark.toLocaleString(undefined, { maximumFractionDigits: 0 })}</b>
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl space-y-6">
            <h3 className="text-slate-400 uppercase text-xs font-bold tracking-widest text-center">Final Bid Summary</h3>
            
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Total Base Cost</span>
                <span>${totalBaseCost.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Overhead ({margins.overhead}%)</span>
                <span>+${overheadAmt.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm border-b border-slate-700 pb-4">
                <span className="text-slate-400">Contingency ({margins.contingency}%)</span>
                <span>+${contingencyAmt.toLocaleString()}</span>
              </div>
              
              <div className="flex justify-between font-bold text-blue-400">
                <span>Break-Even Price</span>
                <span>${breakEven.toLocaleString()}</span>
              </div>
              
              <div className="flex justify-between text-sm border-b border-slate-700 pb-4">
                <span className="text-slate-400">Profit ({margins.profit}%)</span>
                <span>+${profitAmt.toLocaleString()}</span>
              </div>
            </div>

            <div className="pt-2 text-center">
              <p className="text-slate-400 text-sm mb-1">Final Client Bid</p>
              <div className="text-4xl font-black text-white flex items-center justify-center gap-1">
                <DollarSign size={28} className="text-green-500" />
                {finalBid.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200">
            <h4 className="font-bold text-slate-800 mb-2 text-sm">Profitability Insights</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Your current net profit is <b>${profitAmt.toLocaleString()}</b>. 
              Each 1% increase in margin adds approximately <b>${(breakEven * 0.01).toLocaleString()}</b> to your bottom line.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Phase3Margins;
