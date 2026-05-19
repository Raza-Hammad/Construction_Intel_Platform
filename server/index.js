const express = require('express');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Mock Data for Phase 2: Pricing
const pricingDatabase = {
  "Wall Paint": { unitMaterialCost: 0.5, unitLaborCost: 1.2, unit: "sqft", laborHoursPerUnit: 0.01 },
  "Carpet": { unitMaterialCost: 2.0, unitLaborCost: 1.5, unit: "sqft", laborHoursPerUnit: 0.02 },
  "Drywall": { unitMaterialCost: 1.2, unitLaborCost: 2.5, unit: "sqft", laborHoursPerUnit: 0.03 },
  "Hardwood Floor": { unitMaterialCost: 8.0, unitLaborCost: 6.0, unit: "sqft", laborHoursPerUnit: 0.05 },
};

app.get('/api/pricing', (req, res) => {
  const { item, zip } = req.query;
  const data = pricingDatabase[item] || { 
    unitMaterialCost: 1.0, 
    unitLaborCost: 1.0, 
    unit: "unit", 
    laborHoursPerUnit: 0.02 
  };
  // Simulate variation based on zip if needed
  res.json(data);
});

// Mock Data for Phase 3: Benchmark
app.post('/api/benchmark', (req, res) => {
  const { zipCode, squareFootage, projectType } = req.body;
  // Mock logic for insurance benchmark
  const replacementCostValue = (squareFootage || 1000) * 150; 
  res.json({ replacementCostValue });
});

// Mock Data for Phase 4: Company Check
app.get('/api/company-check', (req, res) => {
  const { name } = req.query;
  const companies = [
    { name: "BuildRight Inc", status: "Active", regNumber: "123456", jurisdiction: "California", incDate: "2010-05-20" },
    { name: "Legacy Construction", status: "Inactive / Dissolved", regNumber: "654321", jurisdiction: "Texas", incDate: "1995-10-12" }
  ];

  const found = companies.find(c => c.name.toLowerCase().includes(name.toLowerCase()));
  
  if (found) {
    res.json(found);
  } else {
    res.status(404).json({ message: "No records found" });
  }
});

app.listen(PORT, () => {
  console.log(`Mock server running on port ${PORT}`);
});
