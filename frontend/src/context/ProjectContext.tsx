import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface BOMItem {
  item: string;
  quantity: number;
  unit: string;
  unitMaterialCost?: number;
  unitLaborCost?: number;
  laborHoursPerUnit?: number;
}

export interface PricingData {
  items: BOMItem[];
  workerCount: number;
}

export interface Margins {
  overhead: number;
  contingency: number;
  profit: number;
}

export interface DueDiligenceResult {
  name: string;
  status: string;
  regNumber: string;
  jurisdiction: string;
  incDate: string;
  addToReport: boolean;
}

interface ProjectContextType {
  projectName: string;
  zipCode: string;
  currentStep: number;
  bom: BOMItem[];
  pricing: PricingData;
  margins: Margins;
  dueDiligence: DueDiligenceResult[];
  setProjectName: (name: string) => void;
  setZipCode: (zip: string) => void;
  setCurrentStep: (step: number) => void;
  setBOM: (bom: BOMItem[]) => void;
  updatePricing: (pricing: PricingData) => void;
  updateMargins: (margins: Margins) => void;
  addDueDiligence: (result: DueDiligenceResult) => void;
  toggleDueDiligenceReport: (index: number) => void;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export const ProjectProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [projectName, setProjectName] = useState("Mock Project");
  const [zipCode, setZipCode] = useState("90210");
  const [currentStep, setCurrentStep] = useState(2); // Start at Phase 2
  const [bom, setBOM] = useState<BOMItem[]>([
    { item: "Wall Paint", quantity: 8000, unit: "sqft" },
    { item: "Carpet", quantity: 3000, unit: "sqft" }
  ]);
  const [pricing, setPricing] = useState<PricingData>({
    items: [],
    workerCount: 2
  });
  const [margins, setMargins] = useState<Margins>({
    overhead: 10,
    contingency: 5,
    profit: 15
  });
  const [dueDiligence, setDueDiligence] = useState<DueDiligenceResult[]>([]);

  const updatePricing = (newPricing: PricingData) => setPricing(newPricing);
  const updateMargins = (newMargins: Margins) => setMargins(newMargins);
  const addDueDiligence = (result: DueDiligenceResult) => setDueDiligence(prev => [...prev, result]);
  const toggleDueDiligenceReport = (index: number) => {
    setDueDiligence(prev => prev.map((item, i) => i === index ? { ...item, addToReport: !item.addToReport } : item));
  };

  return (
    <ProjectContext.Provider value={{
      projectName, zipCode, currentStep, bom, pricing, margins, dueDiligence,
      setProjectName, setZipCode, setCurrentStep, setBOM, updatePricing, updateMargins,
      addDueDiligence, toggleDueDiligenceReport
    }}>
      {children}
    </ProjectContext.Provider>
  );
};

export const useProject = () => {
  const context = useContext(ProjectContext);
  if (!context) throw new Error("useProject must be used within a ProjectProvider");
  return context;
};
