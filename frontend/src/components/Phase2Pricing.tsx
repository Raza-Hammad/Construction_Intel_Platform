import React, { useEffect, useState } from 'react';
import { useProject, type BOMItem } from '../context/ProjectContext';
import { Users, Clock, AlertCircle, Loader2 } from 'lucide-react';

const Phase2Pricing: React.FC = () => {
  const { bom, zipCode, pricing, updatePricing } = useProject();
  const [localItems, setLocalItems] = useState<BOMItem[]>([]);
  const [workerCount, setWorkerCount] = useState(pricing.workerCount);
  const [isPricing, setIsPricing] = useState(false);
  const [pricingError, setPricingError] = useState<string | null>(null);
  const [areRatesPopulated, setAreRatesPopulated] = useState<boolean>(false);

  const handleAutoPrice = async () => {
    setIsPricing(true);
    setPricingError(null);
    try {
      const response = await fetch('http://localhost:5000/api/pricing/batch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: localItems.map(item => ({
            item: item.item,
            quantity: item.quantity,
            unit: item.unit
          })),
          zipCode,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to auto-price items.');
      }

      const updatedItems = localItems.map(item => {
        const pricingInfo = data.pricing.find(
          (p: any) => p.item.toLowerCase() === item.item.toLowerCase()
        );
        if (pricingInfo) {
          return {
            ...item,
            unitMaterialCost: pricingInfo.unitMaterialCost,
            unitLaborCost: pricingInfo.unitLaborCost,
            laborHoursPerUnit: pricingInfo.laborHoursPerUnit
          };
        }
        return item;
      });

      setLocalItems(updatedItems);
      updatePricing({ items: updatedItems, workerCount });
      setAreRatesPopulated(true);
    } catch (err: any) {
      setPricingError(err.message || 'An error occurred during auto-pricing.');
    } finally {
      setIsPricing(false);
    }
  };

  useEffect(() => {
    let initialRatesPopulated = false;
    if (pricing.items.length > 0) {
      setLocalItems(pricing.items);
      initialRatesPopulated = pricing.items.some(item => item.unitMaterialCost !== undefined && item.unitMaterialCost > 0);
    } else {
      const bomWithPricing = bom.map(item => ({
        ...item,
        unitMaterialCost: item.unitMaterialCost !== undefined ? item.unitMaterialCost : 0,
        unitLaborCost: item.unitLaborCost !== undefined ? item.unitLaborCost : 0,
        laborHoursPerUnit: item.laborHoursPerUnit !== undefined ? item.laborHoursPerUnit : 0.05
      }));
      setLocalItems(bomWithPricing);
      initialRatesPopulated = bomWithPricing.some(item => item.unitMaterialCost !== undefined && item.unitMaterialCost > 0);
    }
    setAreRatesPopulated(initialRatesPopulated);
  }, [bom, pricing.items]);

  const handleManualEdit = (index: number, field: keyof BOMItem, value: string) => {
    const numValue = parseFloat(value) || 0;
    const updated = [...localItems];
    updated[index] = { ...updated[index], [field]: numValue };
    setLocalItems(updated);
    updatePricing({ items: updated, workerCount });
  };

  const totalMaterial = localItems.reduce((acc, item) => acc + (item.quantity * (item.unitMaterialCost || 0)), 0);
  const totalLabor = localItems.reduce((acc, item) => acc + (item.quantity * (item.unitLaborCost || 0)), 0);
  const totalBaseCost = totalMaterial + totalLabor;
  const totalLaborHours = localItems.reduce((acc, item) => acc + (item.quantity * (item.laborHoursPerUnit || 0)), 0);
  const estimatedDays = workerCount > 0 ? (totalLaborHours / (workerCount * 8)).toFixed(1) : "0";

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(val);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800">Phase 2: Market Benchmarking</h2>
          <p className="text-slate-500 font-medium">Review and customize regional market rates for zip <b>{zipCode}</b>.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleAutoPrice}
            disabled={isPricing || localItems.length === 0}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold px-5 py-3 rounded-2xl flex items-center gap-2 transition-all shadow-md active:scale-[0.98] cursor-pointer"
          >
            {isPricing ? (
              <>
                <Loader2 className="animate-spin animate-infinite" size={18} />
                Pricing with Gemini...
              </>
            ) : (
              'Auto-Price All Items'
            )}
          </button>
          
          {areRatesPopulated && (
            <div className="bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 text-emerald-800 px-5 py-3 rounded-2xl font-bold flex items-center gap-2.5 shadow-sm">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <span className="text-sm font-black uppercase tracking-wider text-emerald-700">Rates Populated</span>
            </div>
          )}
        </div>
      </div>

      {pricingError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-5 py-3 rounded-2xl font-bold flex items-center gap-2.5 shadow-sm animate-in fade-in">
          <AlertCircle size={20} className="shrink-0 text-red-500" />
          <span>{pricingError}</span>
        </div>
      )}

      <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="p-5 font-bold text-slate-600 uppercase text-xs tracking-wider">Item Name</th>
                <th className="p-5 font-bold text-slate-600 uppercase text-xs tracking-wider text-right">Qty</th>
                <th className="p-5 font-bold text-slate-600 uppercase text-xs tracking-wider text-right">Unit Material ($)</th>
                <th className="p-5 font-bold text-slate-600 uppercase text-xs tracking-wider text-right">Unit Labor ($)</th>
                <th className="p-5 font-bold text-slate-600 uppercase text-xs tracking-wider text-right">Line Total ($)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {localItems.map((item, idx) => {
                const lineTotal = (item.quantity * (item.unitMaterialCost || 0)) + (item.quantity * (item.unitLaborCost || 0));
                return (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    <td className="p-5 font-bold text-slate-800">{item.item}</td>
                    <td className="p-5 text-right text-slate-600 font-medium">
                      {item.quantity.toLocaleString()} <span className="text-slate-400 text-[10px] uppercase font-bold ml-1">{item.unit}</span>
                    </td>
                    <td className="p-5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <span className="text-slate-400 font-bold">$</span>
                        <input 
                          type="number" 
                          step="0.01"
                          className="w-20 text-right border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-blue-500 font-bold text-slate-700"
                          value={item.unitMaterialCost}
                          onChange={(e) => handleManualEdit(idx, 'unitMaterialCost', e.target.value)}
                        />
                      </div>
                    </td>
                    <td className="p-5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <span className="text-slate-400 font-bold">$</span>
                        <input 
                          type="number" 
                          step="0.01"
                          className="w-20 text-right border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-blue-500 font-bold text-slate-700"
                          value={item.unitLaborCost}
                          onChange={(e) => handleManualEdit(idx, 'unitLaborCost', e.target.value)}
                        />
                      </div>
                    </td>
                    <td className="p-5 text-right font-black text-slate-900">{formatCurrency(lineTotal)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-900 text-white">
                <td colSpan={4} className="p-6 text-right font-bold uppercase tracking-widest text-slate-400">Total Base Cost:</td>
                <td className="p-6 text-right text-2xl font-black text-green-400">{formatCurrency(totalBaseCost)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-200 space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 text-blue-600 rounded-xl">
              <Users size={24} />
            </div>
            <h3 className="font-black text-slate-800 uppercase tracking-tight">Labor & Schedule</h3>
          </div>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl">
              <span className="text-slate-600 font-bold">Total Labor Hours</span>
              <span className="font-black text-slate-900">{totalLaborHours.toFixed(1)} hrs</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl">
              <label className="text-slate-600 font-bold">Number of Workers</label>
              <input 
                type="number" 
                min="1"
                className="w-20 text-right border border-slate-200 rounded-xl px-3 py-2 focus:outline-blue-500 font-black text-blue-600"
                value={workerCount}
                onChange={(e) => {
                  const val = parseInt(e.target.value) || 1;
                  setWorkerCount(val);
                  updatePricing({ items: localItems, workerCount: val });
                }}
              />
            </div>
            <div className="pt-2 flex items-center gap-3 text-green-700 bg-green-50 p-4 rounded-2xl border border-green-100">
              <Clock size={20} className="shrink-0" />
              <p className="font-bold leading-tight">
                Estimated Duration: <span className="text-xl font-black block">{estimatedDays} working days</span>
              </p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-tr from-blue-600 to-indigo-700 p-8 rounded-3xl shadow-xl text-white flex flex-col justify-center relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
          <div className="flex items-start gap-4 z-10">
            <AlertCircle size={32} className="shrink-0 opacity-80" />
            <div className="space-y-2">
              <h4 className="font-black text-xl uppercase tracking-tighter">Gemini Auto-Pricing</h4>
              <p className="text-blue-100 font-medium leading-relaxed">
                Click "Auto-Price All Items" to query Gemini for regional market rates based on your project ZIP code.
              </p>
              <p className="text-blue-200 text-sm font-medium">
                You can manually override any individual rate or quantities directly in the spreadsheet to fine-tune the budget.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Phase2Pricing;
