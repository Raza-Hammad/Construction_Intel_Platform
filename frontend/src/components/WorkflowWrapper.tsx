import React from 'react';
import { useProject } from '../context/ProjectContext';
import Phase1Upload from './Phase1Upload';
import Phase2Pricing from './Phase2Pricing';
import Phase3Margins from './Phase3Margins';
import Phase4DueDiligence from './Phase4DueDiligence';
import Phase5Export from './Phase5Export';
import { ChevronRight, ChevronLeft, Check } from 'lucide-react';

const steps = [
  { id: 1, name: 'Blueprint Upload', component: Phase1Upload },
  { id: 2, name: 'Pricing & Labor', component: Phase2Pricing },
  { id: 3, name: 'Margin Analysis', component: Phase3Margins },
  { id: 4, name: 'Due Diligence', component: Phase4DueDiligence },
  { id: 5, name: 'Export Report', component: Phase5Export },
];

const WorkflowWrapper: React.FC = () => {
  const { currentStep, setCurrentStep, projectName } = useProject();

  const ActiveComponent = steps.find(s => s.id === currentStep)?.component || Phase1Upload;

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">C</div>
            <h1 className="font-bold text-slate-800 text-lg hidden sm:block">Construction Intel Platform</h1>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400 uppercase font-bold tracking-widest">Active Project</p>
            <p className="text-slate-700 font-medium">{projectName}</p>
          </div>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="bg-white border-b border-slate-200 py-6 mb-8">
        <div className="max-w-4xl mx-auto px-4">
          <div className="relative flex justify-between items-center">
            {/* Line connecting steps */}
            <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-100 -translate-y-1/2 z-0" />
            <div 
              className="absolute top-1/2 left-0 h-0.5 bg-blue-600 -translate-y-1/2 z-0 transition-all duration-500" 
              style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
            />

            {steps.map((step, idx) => {
              const isActive = step.id === currentStep;
              const isCompleted = step.id < currentStep;

              return (
                <button
                  key={step.id}
                  onClick={() => isCompleted && setCurrentStep(step.id)}
                  disabled={!isCompleted && !isActive}
                  className="relative z-10 flex flex-col items-center gap-2 group"
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                    isActive ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200 scale-110" :
                    isCompleted ? "bg-white border-blue-600 text-blue-600" :
                    "bg-white border-slate-200 text-slate-400"
                  }`}>
                    {isCompleted ? <Check size={20} /> : <span className="font-bold">{idx + 1}</span>}
                  </div>
                  <span className={`text-xs font-bold whitespace-nowrap hidden sm:block ${
                    isActive ? "text-blue-600" : "text-slate-400"
                  }`}>
                    {step.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4">
        <ActiveComponent />
      </main>

      {/* Navigation Footer */}
      <footer className="fixed bottom-0 left-0 w-full bg-white border-t border-slate-200 p-4 z-40">
        <div className="max-w-5xl mx-auto flex justify-between items-center">
          <button
            onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
            disabled={currentStep === 1}
            className="flex items-center gap-2 px-6 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-100 disabled:opacity-0 transition-all"
          >
            <ChevronLeft size={20} />
            Back
          </button>
          
          {currentStep > 1 && currentStep < 5 && (
            <button
              onClick={() => setCurrentStep(Math.min(5, currentStep + 1))}
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-blue-100 transition-all"
            >
              Continue to {steps.find(s => s.id === currentStep + 1)?.name}
              <ChevronRight size={20} />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};

export default WorkflowWrapper;
