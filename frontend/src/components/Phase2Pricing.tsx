import React, { useEffect, useState } from 'react';
import { useProject, type BOMItem } from '../context/ProjectContext';
import { Calculator, Users, Clock, AlertCircle } from 'lucide-react';

const Phase2Pricing: React.FC = () => {
  const { bom, zipCode, pricing, updatePricing } = useProject();
  const [localItems, setLocalItems] = useState<BOMItem[]>([]);
  const [workerCount, setWorkerCount] = useState(pricing.workerCount);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (pricing.items.length > 0) {
      setLocalItems(pricing.items);
    } else {
      setLocalItems(bom.map(item => ({ ...item, unitMaterialCost: 0, unitLaborCost: 0, laborHoursPerUnit: 0 })));
    }
  }, [bom, pricing.items]);

  const fetchPricing = async () => {
    setLoading(true);
    try {
      const updatedItems = await Promise.all(localItems.map(async (item) => {
        const res = await fetch(`http://localhost:5000/api/pricing?item=${encodeURIComponent(item.item)}&zip=${zipCode}`);
        const data = await res.json();
        return {
          ...item,
          unitMaterialCost: data.unitMaterialCost,
          unitLaborCost: data.unitLaborCost,
          laborHoursPerUnit: data.laborHoursPerUnit || 0.02
        };
      }));
      setLocalItems(updatedItems);
      updatePricing({ items: updatedItems, workerCount });
    } catch (error) {
      console.error("Error fetching pricing:", error);
    } finally {
      setLoading(false);
    }
  };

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

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">Phase 2: Market Benchmarking & Labor Forecasting</h2>
        <button 
          onClick={fetchPricing}
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-all disabled:opacity-50"
        >
          <Calculator size={18} />
          {loading ? "Auto-Pricing..." : "Auto-Price All Items"}
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="p-4 font-semibold text-slate-600">Item Name</th>
              <th className="p-4 font-semibold text-slate-600 text-right">Qty</th>
              <th className="p-4 font-semibold text-slate-600">Unit</th>
              <th className="p-4 font-semibold text-slate-600 text-right">Unit Material ($)</th>
              <th className="p-4 font-semibold text-slate-600 text-right">Unit Labor ($)</th>
              <th className="p-4 font-semibold text-slate-600 text-right">Line Total ($)</th>
            </tr>
          </thead>
          <tbody>
            {localItems.map((item, idx) => {
              const lineTotal = (item.quantity * (item.unitMaterialCost || 0)) + (item.quantity * (item.unitLaborCost || 0));
              return (
                <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                  <td className="p-4 font-medium text-slate-700">{item.item}</td>
                  <td className="p-4 text-right text-slate-600">{item.quantity.toLocaleString()}</td>
                  <td className="p-4 text-slate-500 italic">{item.unit}</td>
                  <td className="p-4">
                    <input 
                      type="number" 
                      className="w-24 text-right border border-slate-200 rounded px-2 py-1 focus:outline-blue-500"
                      value={item.unitMaterialCost}
                      onChange={(e) => handleManualEdit(idx, 'unitMaterialCost', e.target.value)}
                    />
                  </td>
                  <td className="p-4">
                    <input 
                      type="number" 
                      className="w-24 text-right border border-slate-200 rounded px-2 py-1 focus:outline-blue-500"
                      value={item.unitLaborCost}
                      onChange={(e) => handleManualEdit(idx, 'unitLaborCost', e.target.value)}
                    />
                  </td>
                  <td className="p-4 text-right font-semibold text-slate-800">${lineTotal.toLocaleString()}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 font-bold">
              <td colSpan={5} className="p-4 text-right text-slate-700 text-lg">Total Base Cost:</td>
              <td className="p-4 text-right text-blue-600 text-lg font-bold">${totalBaseCost.toLocaleString()}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-2 mb-4">
            <Users className="text-blue-600" />
            <h3 className="font-bold text-slate-800">Labor & Schedule</h3>
          </div>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-slate-600">Total Labor Hours</span>
              <span className="font-semibold text-slate-800">{totalLaborHours.toFixed(1)} hrs</span>
            </div>
            <div className="flex justify-between items-center">
              <label className="text-slate-600">Number of Workers</label>
              <input 
                type="number" 
                min="1"
                className="w-20 text-right border border-slate-200 rounded px-2 py-1 focus:outline-blue-500"
                value={workerCount}
                onChange={(e) => {
                  const val = parseInt(e.target.value) || 1;
                  setWorkerCount(val);
                  updatePricing({ items: localItems, workerCount: val });
                }}
              />
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
              <Clock className="text-green-600" size={20} />
              <p className="text-slate-700">
                Estimated Project Duration: <span className="font-bold text-green-700">{estimatedDays} working days</span>
              </p>
            </div>
          </div>
        </div>

        <div className="bg-blue-50 p-6 rounded-xl border border-blue-100">
          <div className="flex items-start gap-3">
            <AlertCircle className="text-blue-600 shrink-0" />
            <div>
              <h4 className="font-bold text-blue-800 mb-1">Pricing Note</h4>
              <p className="text-sm text-blue-700 leading-relaxed">
                Prices are fetched from the Craftsman Book Company database for your specific zip code <b>{zipCode}</b>. 
                Labor estimates are based on industry standards for professional installation.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Phase2Pricing;
