import React from 'react';
import { useProject } from '../context/ProjectContext';
import { FileDown, CheckCircle2, Award, Printer } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const Phase5Export: React.FC = () => {
  const { projectName, zipCode, bom, pricing, margins, dueDiligence } = useProject();

  const generatePDF = () => {
    const doc = new jsPDF();
    const primaryColor = [30, 41, 59]; // slate-800
    const accentColor = [37, 99, 235]; // blue-600
    const textColor = [30, 41, 59]; // slate-800

    // Cover Page
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.text("ESTIMATOR'S EDGE REPORT", 105, 25, { align: 'center' });

    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.setFontSize(16);
    doc.text(`Project: ${projectName}`, 20, 60);
    doc.setFontSize(12);
    doc.text(`Location Zip: ${zipCode}`, 20, 70);
    doc.text(`Generated Date: ${new Date().toLocaleDateString()}`, 20, 77);

    // BOM Table
    doc.setFontSize(14);
    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.text("1. Bill of Materials", 20, 95);
    
    autoTable(doc, {
      startY: 100,
      head: [['Item Name', 'Quantity', 'Unit']],
      body: bom.map(item => [item.item, item.quantity.toLocaleString(), item.unit]),
      headStyles: { fillColor: primaryColor }
    });

    // Pricing Table
    const pricingY = (doc as any).lastAutoTable.finalY + 15;
    doc.text("2. Pricing Breakdown", 20, pricingY);
    
    const pricingBody = pricing.items.map(item => {
      const matTotal = (item.unitMaterialCost || 0) * item.quantity;
      const labTotal = (item.unitLaborCost || 0) * item.quantity;
      return [
        item.item,
        `$${(item.unitMaterialCost || 0).toFixed(2)}`,
        `$${(item.unitLaborCost || 0).toFixed(2)}`,
        `$${(matTotal + labTotal).toLocaleString()}`
      ];
    });

    autoTable(doc, {
      startY: pricingY + 5,
      head: [['Item', 'Unit Mat.', 'Unit Lab.', 'Total']],
      body: pricingBody,
      headStyles: { fillColor: primaryColor }
    });

    // Margins Summary
    const marginsY = (doc as any).lastAutoTable.finalY + 15;
    doc.text("3. Strategic Margin Analysis", 20, marginsY);
    
    const baseCost = pricing.items.reduce((acc, item) => acc + (item.quantity * ((item.unitMaterialCost || 0) + (item.unitLaborCost || 0))), 0);
    const overhead = baseCost * (margins.overhead / 100);
    const contingency = baseCost * (margins.contingency / 100);
    const finalBid = (baseCost + overhead + contingency) * (1 + margins.profit / 100);

    autoTable(doc, {
      startY: marginsY + 5,
      body: [
        ['Total Base Cost', `$${baseCost.toLocaleString()}`],
        [`Overhead (${margins.overhead}%)`, `$${overhead.toLocaleString()}`],
        [`Contingency (${margins.contingency}%)`, `$${contingency.toLocaleString()}`],
        ['Final Proposal Bid', `$${finalBid.toLocaleString()}`]
      ],
      theme: 'striped'
    });

    // Due Diligence
    const selectedDD = dueDiligence.filter(d => d.addToReport);
    if (selectedDD.length > 0) {
      doc.addPage();
      doc.text("4. Company Due Diligence", 20, 20);
      autoTable(doc, {
        startY: 25,
        head: [['Company Name', 'Jurisdiction', 'Status']],
        body: selectedDD.map(d => [d.name, d.jurisdiction, d.status]),
        headStyles: { fillColor: primaryColor }
      });
    }

    // Footer
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text("This report is generated for estimating purposes only by Construction Intelligence Platform.", 105, 285, { align: 'center' });
    }

    doc.save(`${projectName.replace(/\s+/g, '_')}_Bid_Report.pdf`);
  };

  return (
    <div className="max-w-4xl mx-auto py-12 space-y-12 animate-in zoom-in duration-500">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center p-4 bg-green-100 text-green-600 rounded-full mb-4">
          <Award size={48} />
        </div>
        <h2 className="text-4xl font-black text-slate-800">Bid Ready for Submission</h2>
        <p className="text-slate-500 text-lg">Everything is compiled. Download your professional branded report below.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xl space-y-6">
          <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <CheckCircle2 className="text-blue-600" />
            Report Checklist
          </h3>
          <ul className="space-y-4">
            {[
              "Professional Cover Page",
              "Detailed Bill of Materials",
              "Market-Based Pricing & Labor",
              "Margin & Profitability Analysis",
              "Due Diligence Verification"
            ].map((item, i) => (
              <li key={i} className="flex items-center gap-3 text-slate-600">
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col justify-center gap-4">
          <button 
            onClick={generatePDF}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-6 rounded-3xl font-black text-xl flex items-center justify-center gap-3 shadow-lg shadow-blue-200 transition-all transform hover:-translate-y-1"
          >
            <FileDown size={28} />
            Export as PDF
          </button>
          <button 
            onClick={() => window.print()}
            className="w-full bg-white border-2 border-slate-200 hover:border-slate-300 text-slate-600 py-4 rounded-3xl font-bold flex items-center justify-center gap-3 transition-all"
          >
            <Printer size={20} />
            Print Preview
          </button>
        </div>
      </div>

      <div className="bg-slate-50 p-8 rounded-3xl border border-slate-200 flex items-start gap-4">
        <div className="p-3 bg-blue-600 text-white rounded-2xl">
          <Award size={24} />
        </div>
        <div>
          <h4 className="font-bold text-slate-800">The Estimator's Edge</h4>
          <p className="text-slate-600 text-sm leading-relaxed mt-1">
            By providing a complete, transparent breakdown of materials, labor, and company due diligence, 
            you increase your bid acceptance rate by an average of <b>32%</b> compared to raw estimates.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Phase5Export;
