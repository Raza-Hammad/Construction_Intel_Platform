const fs = require('fs');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { GoogleAIFileManager } = require('@google/generative-ai/server');
const aiKeyManager = require('../utils/aiKeyManager');

/**
 * Normalizes the Gemini service extraction response to a structured BOM.
 */
function normalizeExtraction(data) {
  let parsed = data;
  if (typeof data === 'string') {
    try {
      const cleanData = data.replace(/```json/g, '').replace(/```/g, '').trim();
      parsed = JSON.parse(cleanData);
    } catch (e) {
      console.error("Failed to parse JSON from Gemini", data);
      return null;
    }
  }

  const rawItems = parsed.items || parsed.bom || parsed || [];
  
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    console.warn('AI Extraction: No construction items found. This might not be a blueprint.');
    return null;
  }

  return rawItems.map(item => ({
    item: item.item || item.name || 'Unknown Item',
    quantity: Number(item.quantity) || 0,
    unit: item.unit || 'unit'
  }));
}

/**
 * Normalizes the FastAPI estimate response to a structured BOM (with optional pricing details).
 */
function normalizeFastAPIEstimate(result) {
  if (!result) return null;
  
  let rawItems = [];
  if (Array.isArray(result)) {
    rawItems = result;
  } else if (result.items && Array.isArray(result.items)) {
    rawItems = result.items;
  } else if (result.bom && Array.isArray(result.bom)) {
    rawItems = result.bom;
  } else if (result.estimate && Array.isArray(result.estimate)) {
    rawItems = result.estimate;
  } else if (result.results && Array.isArray(result.results)) {
    rawItems = result.results;
  } else if (typeof result === 'object') {
    rawItems = [result];
  }

  if (rawItems.length === 0) {
    console.warn('[FastAPI Normalization] No items found in result:', result);
    return null;
  }

  return rawItems.map(item => {
    const name = item.item || item.name || item.material || item.scope || item.description || 'Unknown Item';
    const qty = Number(item.quantity !== undefined ? item.quantity : (item.qty !== undefined ? item.qty : item.amount)) || 0;
    const unit = item.unit || item.uom || item.measurement || 'unit';
    
    const normalized = {
      item: name,
      quantity: qty,
      unit: unit
    };

    // If pricing fields are present, map them so Phase 2 is pre-populated
    const matCost = item.unitMaterialCost !== undefined ? item.unitMaterialCost : (item.materialCost !== undefined ? item.materialCost : item.unit_material_cost);
    const labCost = item.unitLaborCost !== undefined ? item.unitLaborCost : (item.laborCost !== undefined ? item.laborCost : item.unit_labor_cost);
    const labHours = item.laborHoursPerUnit !== undefined ? item.laborHoursPerUnit : (item.laborHours !== undefined ? item.laborHours : item.unit_labor_cost_hours);

    if (matCost !== undefined) normalized.unitMaterialCost = Number(matCost) || 0;
    if (labCost !== undefined) normalized.unitLaborCost = Number(labCost) || 0;
    if (labHours !== undefined) normalized.laborHoursPerUnit = Number(labHours) || 0.05;

    return normalized;
  });
}

/**
 * Extracts a Bill of Materials from a blueprint using Gemini.
 */
async function extractBlueprint(file) {
  const useMock = process.env.USE_EXTRACTION_MOCK === 'true';

  if (useMock) {
    return [
      { item: "Wall Paint", quantity: 8000, unit: "sqft" },
      { item: "Carpet", quantity: 3000, unit: "sqft" },
      { item: "Drywall", quantity: 12000, unit: "sqft" }
    ];
  }

  console.log('[Extraction Service] Uploading file to Google AI FileManager...');
  
  return await aiKeyManager.executeWithFailover(async (apiKey) => {
    const fileManager = new GoogleAIFileManager(apiKey);
    const genAI = new GoogleGenerativeAI(apiKey);
    
    // Upload the file to Google AI
    const uploadResult = await fileManager.uploadFile(file.path, {
      mimeType: file.mimetype,
      displayName: file.originalname,
    });
    
    console.log(`[Extraction Service] Uploaded file as ${uploadResult.file.uri}`);
    
    try {

      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
      
      const prompt = `You are a professional construction estimator. Analyze the uploaded document (blueprint floor plans/specifications) and extract a structured Bill of Materials (BOM) representing all components or materials.
For each extracted item, specify:
- item (the description/name of the material/component, e.g. "5/8 Drywall", "Wood Studs 2x4", "Copper Pipe 1/2")
- quantity (a numeric value, e.g. 1500)
- unit (the unit of measurement, e.g. "sqft", "lf", "ea", "lbs")

Return ONLY a valid JSON object with an "items" key containing the array of objects, like this:
{
  "items": [
    { "item": "Drywall", "quantity": 12000, "unit": "sqft" }
  ]
}
Do not include any explanation or markdown formatting outside of the JSON.`;

      console.log('[Extraction Service] Generating content with Gemini...');
      const result = await model.generateContent([
        {
          fileData: {
            mimeType: uploadResult.file.mimeType,
            fileUri: uploadResult.file.uri
          }
        },
        { text: prompt }
      ]);
      
      const text = result.response.text();
      const bom = normalizeExtraction(text);
      if (!bom) {
        throw new Error('Gemini extraction returned empty or unparseable JSON.');
      }
      return bom;
    } finally {
      // Clean up file from Google AI File Manager
      try {
        await fileManager.deleteFile(uploadResult.file.name);
        console.log('[Extraction Service] Cleaned up file from Google AI File Manager.');
      } catch (err) {
        console.error('[Extraction Service] Error deleting file from FileManager:', err.message);
      }
      
      // Clean up local temp file
      if (file.path && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
    }
  });
}

module.exports = { extractBlueprint };
