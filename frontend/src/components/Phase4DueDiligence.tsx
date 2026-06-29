import React, { useState } from 'react';
import { useProject, type DueDiligenceResult } from '../context/ProjectContext';
import { Search, Building2, CheckCircle, XCircle, History, FileText, AlertTriangle } from 'lucide-react';

const Phase4DueDiligence: React.FC = () => {
  const { dueDiligence, addDueDiligence, toggleDueDiligenceReport } = useProject();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const checkCompany = async () => {
    if (!query) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`http://localhost:5000/api/company-check?name=${encodeURIComponent(query)}`);
      const data = await res.json();
      
      if (!data.found) {
        setError("No records found for this company.");
        return;
      }
      
      const newResult: DueDiligenceResult = {
        name: data.companyName,
        status: data.status,
        regNumber: data.registrationNumber,
        jurisdiction: data.jurisdiction,
        incDate: data.incorporationDate,
        addToReport: true
      };
      
      addDueDiligence(newResult);
      setQuery("");
    } catch (err: any) {
      setError("Company verification service unavailable");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-left-4 duration-500">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold text-slate-800">Phase 4: Pre-Bid Intelligence</h2>
        <p className="text-slate-500">Verify company legitimacy before submitting your professional bid.</p>
      </div>

      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
        <div className="max-w-xl mx-auto space-y-4">
          <label className="block text-sm font-semibold text-slate-700">Company Name to Verify</label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text"
                placeholder="e.g. Apex Builders LLC"
                className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl focus:outline-blue-500 transition-all font-medium"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && checkCompany()}
              />
            </div>
            <button 
              onClick={checkCompany}
              disabled={loading}
              className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all disabled:opacity-50"
            >
              {loading ? "Checking..." : <><Search size={18} /> Check Company</>}
            </button>
          </div>
          {error && <p className="text-red-500 text-sm flex items-center gap-1 font-medium ml-1"><XCircle size={14} /> {error}</p>}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="font-bold text-slate-700 flex items-center gap-2 px-2">
          <History size={18} className="text-slate-400" />
          Verification History
        </h3>
        
        {dueDiligence.length === 0 ? (
          <div className="text-center py-12 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
            <p className="text-slate-400 italic font-medium">No companies checked in this session.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...dueDiligence].reverse().map((result, idx) => {
              const actualIdx = dueDiligence.length - 1 - idx;
              const isActive = result.status.toLowerCase().includes("active");
              return (
                <div key={actualIdx} className={`p-6 rounded-2xl border transition-all ${
                  isActive ? "bg-white border-slate-200 shadow-sm" : "bg-red-50 border-red-100"
                }`}>
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${isActive ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"}`}>
                        {isActive ? <CheckCircle size={20} /> : <XCircle size={20} />}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800">{result.name}</h4>
                        <p className={`text-sm font-bold ${isActive ? "text-green-600" : "text-red-600"}`}>
                          {result.status}
                        </p>
                      </div>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 group-hover:text-slate-600 transition-colors">
                        Add to Report
                      </span>
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                        checked={result.addToReport}
                        onChange={() => toggleDueDiligenceReport(actualIdx)}
                      />
                    </label>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-y-3 text-sm">
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Reg Number</span>
                      <span className="text-slate-700 font-bold">{result.regNumber}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Jurisdiction</span>
                      <span className="text-slate-700 font-bold uppercase">{result.jurisdiction}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Inc. Date</span>
                      <span className="text-slate-700 font-bold">{result.incDate}</span>
                    </div>
                    <div className="flex items-end justify-end">
                       {!isActive && <span className="text-red-600 text-[10px] font-black uppercase tracking-tighter flex items-center gap-1 bg-red-100 px-2 py-1 rounded">
                        <AlertTriangle size={10}/> Exercise Caution
                       </span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 flex items-center gap-4">
        <FileText className="text-blue-600 shrink-0" size={24} />
        <p className="text-sm text-blue-700 font-medium">
          All verified results with "Add to Report" selected will be automatically compiled into the final <b>Estimator's Edge PDF</b>.
        </p>
      </div>
    </div>
  );
};

export default Phase4DueDiligence;
