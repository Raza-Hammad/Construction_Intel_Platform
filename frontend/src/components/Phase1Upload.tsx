import React, { useState } from 'react';
import { useProject } from '../context/ProjectContext';
import { Upload, FileText, Loader2, CheckCircle, AlertCircle, XCircle } from 'lucide-react';

const Phase1Upload: React.FC = () => {
  const { setBOM, setCurrentStep, setProjectName, projectName, zipCode, setZipCode, pricing, updatePricing } = useProject();
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [selectedScope, setSelectedScope] = useState<string>('Overall');

  const availableScopes = ['Overall', 'Framing', 'Drywall', 'Electrical', 'Plumbing', 'HVAC'];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type !== 'application/pdf') {
        setError('Please upload a PDF file.');
        return;
      }
      setFile(selectedFile);
      setError(null);
      setSuccess(false);
      // Update project name with current file name
      setProjectName(selectedFile.name.replace('.pdf', ''));
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a blueprint PDF first.');
      return;
    }
    if (!zipCode || zipCode.length < 5) {
      setError('Please enter a valid 5-digit zip code.');
      return;
    }
    if (!projectName || projectName === "New Project") {
      setError('Please enter a project name.');
      return;
    }

    setIsUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);


    try {
      const response = await fetch('http://localhost:5000/api/extract', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to extract data from blueprint.');
      }

      setBOM(data.bom);

      // Check if we received estimated prices from FastAPI
      const hasPricing = data.bom.some((item: any) => item.unitMaterialCost !== undefined);
      if (hasPricing) {
        updatePricing({
          items: data.bom,
          workerCount: pricing.workerCount || 2
        });
      }

      setSuccess(true);
      
      // Short delay to show success state before moving to next step
      setTimeout(() => {
        setCurrentStep(2);
      }, 1500);
    } catch (err: any) {
      if (err.message.includes('Gemini extraction returned empty or unparseable JSON')) {
        setError('Oops! We couldn\'t find any construction material details in your PDF. Please double-check that you\'ve uploaded a blueprint or a document with relevant material information, and try again.');
      } else {
        setError(err.message || 'An unexpected error occurred during extraction.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const resetUpload = () => {
    setFile(null);
    setSuccess(false);
    setError(null);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 py-10">
      <div className="text-center space-y-4">
        <h2 className="text-4xl font-black text-slate-900 tracking-tight">
          Create New Project
        </h2>
        <p className="text-slate-500 text-lg">
          Initialize your estimate with AI-powered blueprint extraction.
        </p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700 ml-1">Project Name</label>
            <input 
              type="text"
              placeholder="e.g. Downtown Office Fix"
              className="w-full px-5 py-3 rounded-2xl border border-slate-200 focus:outline-blue-500 transition-all font-medium"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              disabled={isUploading || success}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700 ml-1">Project Zip Code</label>
            <input 
              type="text"
              placeholder="10001"
              maxLength={5}
              className="w-full px-5 py-3 rounded-2xl border border-slate-200 focus:outline-blue-500 transition-all font-medium"
              value={zipCode}
              onChange={(e) => setZipCode(e.target.value.replace(/\D/g, ''))}
              disabled={isUploading || success}
            />
          </div>
        </div>



        <div className={`relative border-2 border-dashed rounded-3xl p-12 transition-all duration-300 flex flex-col items-center justify-center gap-6 ${
          file ? "border-blue-400 bg-blue-50" : "border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-slate-100"
        }`}>
          {!isUploading && !success && (
            <input 
              type="file" 
              accept=".pdf"
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          )}
          
          {success ? (
            <div className="flex flex-col items-center animate-in zoom-in duration-300">
              <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
                <CheckCircle size={32} />
              </div>
              <p className="text-green-700 font-bold text-xl">Extraction Complete!</p>
              <p className="text-green-600 mb-4 font-medium">Redirecting to pricing analysis...</p>
              <button 
                onClick={resetUpload}
                className="text-blue-600 font-bold hover:underline transition-all"
              >
                Upload a different file
              </button>
            </div>
          ) : isUploading ? (
            <div className="flex flex-col items-center gap-4">
              <Loader2 size={48} className="text-blue-600 animate-spin" />
              <div className="text-center">
                <p className="text-blue-700 font-bold text-xl">AI is reading your blueprint...</p>
                <p className="text-blue-600 font-medium">This may take up to a minute.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-3xl flex items-center justify-center shadow-inner">
                {file ? <FileText size={40} /> : <Upload size={40} />}
              </div>
              
              <div className="text-center">
                <p className="text-slate-700 font-bold text-xl px-4 break-all">
                  {file ? file.name : "Click or drag blueprint here"}
                </p>
                <p className="text-slate-400 font-medium">PDF files only (max 50MB)</p>
                {file && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      resetUpload();
                    }}
                    className="mt-2 text-red-500 text-sm font-bold hover:underline flex items-center justify-center gap-1 mx-auto"
                  >
                    <XCircle size={14} /> Remove and re-upload
                  </button>
                )}
              </div>

              {file && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleUpload();
                  }}
                  className="relative z-10 mt-4 bg-blue-600 hover:bg-blue-700 text-white px-10 py-4 rounded-2xl font-bold text-lg shadow-xl shadow-blue-200 transition-all active:scale-95"
                >
                  Start AI Extraction
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-100 text-red-600 p-5 rounded-2xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
          <AlertCircle size={20} className="shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Extraction Error</p>
            <p className="text-sm font-medium leading-relaxed">{error}</p>
          </div>
        </div>
      )}

      <div className="bg-slate-100 rounded-3xl p-8 space-y-4 border border-slate-200">
        <h4 className="font-bold text-slate-700 flex items-center gap-2 text-lg">
          <CheckCircle size={20} className="text-blue-600" />
          What the AI extracts:
        </h4>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-4 text-slate-600 font-medium">
          <li className="flex items-center gap-2">
            <div className="w-2 h-2 bg-blue-400 rounded-full" />
            Square footage (sqft)
          </li>
          <li className="flex items-center gap-2">
            <div className="w-2 h-2 bg-blue-400 rounded-full" />
            Wall lengths & heights
          </li>
          <li className="flex items-center gap-2">
            <div className="w-2 h-2 bg-blue-400 rounded-full" />
            Fixture counts
          </li>
          <li className="flex items-center gap-2">
            <div className="w-2 h-2 bg-blue-400 rounded-full" />
            Material specifications
          </li>
        </ul>
      </div>
    </div>
  );
};

export default Phase1Upload;

