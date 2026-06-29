const { GoogleGenerativeAI } = require('@google/generative-ai');
const aiKeyManager = require('../utils/aiKeyManager');

/**
 * Auto-pricing via Gemini.
 * Returns pricing details for a batch of items based on the provided ZIP code.
 */
async function getBatchPricing(items, zipCode) {
  if (!Array.isArray(items) || items.length === 0) {
    return [];
  }

  return await aiKeyManager.executeWithFailover(async (apiKey) => {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `You are a construction cost estimator. For each of the following items, provide unit material cost (USD), unit labor cost (USD), and labor hours per unit. Use the provided ZIP code ${zipCode} to reference regional market rates. Return a JSON array where each element has fields: item (matching input), unitMaterialCost, unitLaborCost, laborHoursPerUnit. Return ONLY the JSON array, no extra text or markdown formatting. Items: ${JSON.stringify(items)}.`;

    const result = await model.generateContent([prompt]);
    const text = result.response.text();
    try {
      const cleanData = text.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleanData);
      return parsed.map(p => ({
        item: p.item || p.name || 'Unknown Item',
        unitMaterialCost: Number(p.unitMaterialCost) || 0,
        unitLaborCost: Number(p.unitLaborCost) || 0,
        laborHoursPerUnit: Number(p.laborHoursPerUnit) || 0.05,
      }));
    } catch (e) {
      console.error('Failed to parse pricing response', text, e);
      throw new Error('Gemini pricing response parsing failed');
    }
  });
}

module.exports = { getBatchPricing };
