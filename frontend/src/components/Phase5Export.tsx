import React from 'react';
import { useProject } from '../context/ProjectContext';
import { FileDown, Award, Printer, ShieldCheck } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const Phase5Export: React.FC = () => {
  const { projectName, zipCode, bom, pricing, margins, dueDiligence } = useProject();

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(val);
  };

  const generatePDF = () => {
    const doc = new jsPDF();
    const primaryColor: [number, number, number] = [30, 41, 59]; // slate-800
    const accentColor: [number, number, number] = [37, 99, 235]; // blue-600
    const secondaryColor: [number, number, number] = [71, 85, 105]; // slate-600

    // Footer Helper
    const addFooter = () => {
      const pageCount = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(`Construction Intelligence Platform | Generated: ${new Date().toLocaleString()} | Page ${i} of ${pageCount}`, 105, 285, { align: 'center' });
      }
    };

    // --- Page 1: COVER PAGE ---
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, 210, 80, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(32);
    doc.setFont("helvetica", "bold");
    doc.text("ESTIMATOR'S EDGE", 105, 35, { align: 'center' });
    doc.setFontSize(14);
    doc.setFont("helvetica", "normal");
    doc.text("PROFESSIONAL BID & DUE DILIGENCE REPORT", 105, 50, { align: 'center' });

    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text(projectName, 20, 105);
    
    doc.setDrawColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.setLineWidth(1.5);
    doc.line(20, 110, 80, 110);

    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text(`Project Location (Zip Code):`, 20, 125);
    doc.setFont("helvetica", "bold");
    doc.text(zipCode, 80, 125);
    
    doc.setFont("helvetica", "normal");
    doc.text(`Report Prepared On:`, 20, 135);
    doc.setFont("helvetica", "bold");
    doc.text(new Date().toLocaleDateString(), 80, 135);

    // Summary Box
    const baseCost = pricing.items.reduce((acc, item) => acc + (item.quantity * ((item.unitMaterialCost || 0) + (item.unitLaborCost || 0))), 0);
    const overhead = baseCost * (margins.overhead / 100);
    const contingency = baseCost * (margins.contingency / 100);
    const breakEven = baseCost + overhead + contingency;
    const profit = breakEven * (margins.profit / 100);
    const finalBid = breakEven + profit;

    doc.setFillColor(248, 250, 252);
    doc.roundedRect(40, 160, 130, 60, 5, 5, 'F');
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFontSize(14);
    doc.text("Total Proposal Bid Amount", 105, 180, { align: 'center' });
    doc.setFontSize(32);
    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.text(formatCurrency(finalBid), 105, 200, { align: 'center' });

    // --- Page 2 onwards: Content with tightly packed tables ---
    doc.addPage();
    let currentY = 20;

    // 1. Bill of Materials
    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("1. Bill of Materials (AI Extraction)", 20, currentY);
    
    autoTable(doc, {
      startY: currentY + 3,
      head: [['Item Name', 'Quantity', 'Unit']],
      body: bom.map(item => [item.item, item.quantity.toLocaleString(), item.unit]),
      headStyles: { fillColor: primaryColor, halign: 'center' },
      styles: { fontSize: 9, cellPadding: 2 },
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'center' } },
      margin: { left: 20, right: 20 }
    });

    currentY = (doc as any).lastAutoTable.finalY + 10;

    // 2. Pricing & Labor Forecast
    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("2. Market Pricing & Labor Forecast", 20, currentY);
    
    const pricingBody = pricing.items.map(item => {
      const matTotal = (item.unitMaterialCost || 0) * item.quantity;
      const labTotal = (item.unitLaborCost || 0) * item.quantity;
      return [
        item.item,
        formatCurrency(item.unitMaterialCost || 0),
        formatCurrency(item.unitLaborCost || 0),
        formatCurrency(matTotal + labTotal)
      ];
    });

    autoTable(doc, {
      startY: currentY + 3,
      head: [['Item', 'Unit Mat.', 'Unit Lab.', 'Line Total']],
      body: pricingBody,
      headStyles: { fillColor: primaryColor, halign: 'center' },
      styles: { fontSize: 9, cellPadding: 2 },
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
      margin: { left: 20, right: 20 }
    });

    // Schedule Summary (Inside same page if space)
    currentY = (doc as any).lastAutoTable.finalY + 5;
    if (currentY > 260) { doc.addPage(); currentY = 20; }

    const totalLaborHours = pricing.items.reduce((acc, item) => acc + (item.quantity * (item.laborHoursPerUnit || 0.05)), 0);
    const estDays = (totalLaborHours / (pricing.workerCount * 8)).toFixed(1);
    
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(20, currentY, 170, 15, 2, 2, 'F');
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text(`Schedule: ${totalLaborHours.toFixed(1)} Labor Hours | Crew: ${pricing.workerCount} Workers | Duration: ${estDays} Days`, 105, currentY + 10, { align: 'center' });

    currentY += 25;
    if (currentY > 240) { doc.addPage(); currentY = 20; }

    // 3. Margin Summary
    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("3. Strategic Margin Optimization", 20, currentY);
    
    autoTable(doc, {
      startY: currentY + 3,
      body: [
        ['Total Base Construction Cost', formatCurrency(baseCost)],
        [`Operating Overhead (${margins.overhead}%)`, `+ ${formatCurrency(overhead)}`],
        [`Risk & Contingency (${margins.contingency}%)`, `+ ${formatCurrency(contingency)}`],
        ['Project Break-Even Point', { content: formatCurrency(breakEven), styles: { fontStyle: 'bold' } }],
        [`Target Profit Margin (${margins.profit}%)`, `+ ${formatCurrency(profit)}`],
        ['PROPOSED FINAL CLIENT BID', { content: formatCurrency(finalBid), styles: { fontStyle: 'bold', textColor: accentColor, fontSize: 11 } }]
      ],
      theme: 'grid',
      styles: { cellPadding: 3, fontSize: 9 },
      columnStyles: { 1: { halign: 'right', minCellWidth: 40 } },
      margin: { left: 20, right: 20 }
    });

    currentY = (doc as any).lastAutoTable.finalY + 10;

    // 4. Due Diligence
    const selectedDD = dueDiligence.filter(d => d.addToReport);
    if (selectedDD.length > 0) {
      if (currentY > 230) { doc.addPage(); currentY = 20; }
      doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
      doc.setFontSize(14);
      doc.text("4. Pre-Bid Due Diligence", 20, currentY);

      autoTable(doc, {
        startY: currentY + 3,
        head: [['Company Name', 'Jurisdiction', 'Registration #', 'Status']],
        body: selectedDD.map(d => [d.name, d.jurisdiction.toUpperCase(), d.regNumber, d.status]),
        headStyles: { fillColor: primaryColor },
        styles: { fontSize: 8, cellPadding: 2 },
        margin: { left: 20, right: 20 }
      });
    }

    addFooter();
    doc.save(`${projectName.replace(/\s+/g, '_')}_Final_Proposal.pdf`);
  };

  return (
    <div className="max-w-4xl mx-auto py-12 space-y-12 animate-in zoom-in duration-500">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center p-4 bg-green-100 text-green-600 rounded-full mb-4">
          <Award size={48} />
        </div>
        <h2 className="text-4xl font-black text-slate-800 tracking-tight">Generate Final Proposal</h2>
        <p className="text-slate-500 text-lg">Your bid is optimized. Export your branded PDF proposal with live market data.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xl space-y-6">
          <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <ShieldCheck className="text-blue-600" />
            Proposal Includes:
          </h3>
          <ul className="space-y-4 font-medium">
            {[
              "Executive Cover Page with Summary Bid",
              "AI-Extracted Bill of Materials (BOM)",
              "Live Market Labor & Material Pricing",
              "Project Schedule & Crew Forecasting",
              "Detailed Overhead & Profit Breakdown",
              "Stakeholder Due Diligence Results"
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
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-6 rounded-3xl font-black text-2xl flex items-center justify-center gap-3 shadow-xl shadow-blue-200 transition-all transform hover:-translate-y-1 active:scale-95"
          >
            <FileDown size={32} />
            Download PDF Report
          </button>
          <button 
            onClick={() => window.print()}
            className="w-full bg-white border-2 border-slate-200 hover:border-slate-300 text-slate-600 py-4 rounded-3xl font-bold flex items-center justify-center gap-3 transition-all active:scale-95"
          >
            <Printer size={20} />
            Print Preview
          </button>
        </div>
      </div>
    </div>
  );
};

export default Phase5Export;
