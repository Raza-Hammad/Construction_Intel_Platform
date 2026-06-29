const { GoogleGenerativeAI } = require('@google/generative-ai');
const aiKeyManager = require('../utils/aiKeyManager');
/**
 * Normalizes CoreLogic response to the standard shape.
 */
function normalizeBenchmark(data, zipCode, squareFootage, projectType) {
  let parsed = data;
  if (typeof data === 'string') {
    try {
      const cleanData = data.replace(/```json/g, '').replace(/```/g, '').trim();
      parsed = JSON.parse(cleanData);
    } catch (e) {
      console.error("Failed to parse JSON from Gemini benchmark", data);
      return { available: false };
    }
  }

  return {
    available: true,
    replacementCostValue: Number(parsed.replacementCostValue) || ((squareFootage || 1000) * 150),
    currency: parsed.currency || 'USD',
    zipCode: parsed.zipCode || zipCode,
    squareFootage: parsed.squareFootage || squareFootage,
    projectType: parsed.projectType || projectType,
    source: 'gemini-corelogic'
  };
}

async function getBenchmark(zipCode, squareFootage, projectType) {
  try {
    return await aiKeyManager.executeWithFailover(async (apiKey) => {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      const prompt = `You are a professional construction insurance estimator like CoreLogic Marshall & Swift.
Please estimate the total replacement cost value (in USD) to rebuild a property with the following details:
- Zip Code: ${zipCode}
- Square Footage: ${squareFootage} sqft
- Project Type: ${projectType}

Return ONLY a valid JSON object with the following keys:
- "replacementCostValue": the estimated total cost to rebuild (number)
- "currency": "USD" (string)
- "zipCode": "${zipCode}" (string)
- "squareFootage": ${squareFootage} (number)
- "projectType": "${projectType}" (string)

Do not include any markdown formatting or extra text, just the JSON object.`;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      
      return normalizeBenchmark(responseText, zipCode, squareFootage, projectType);
    });
  } catch (error) {
    console.error('CoreLogic Service Error:', error.message);
    return { available: false };
  }
}

module.exports = { getBenchmark };
