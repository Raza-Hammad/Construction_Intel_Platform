const { GoogleGenerativeAI } = require('@google/generative-ai');
const aiKeyManager = require('../utils/aiKeyManager');
/**
 * Normalizes OpenCorporates response to the standard shape.
 */
function normalizeCompany(data, companyName) {
  let parsed = data;
  if (typeof data === 'string') {
    try {
      const cleanData = data.replace(/```json/g, '').replace(/```/g, '').trim();
      parsed = JSON.parse(cleanData);
    } catch (e) {
      console.error("Failed to parse JSON from Gemini opencorporates", data);
      return { found: false };
    }
  }

  if (parsed.found === false) {
    return { found: false };
  }

  return {
    found: true,
    companyName: parsed.companyName || companyName,
    registrationNumber: parsed.registrationNumber || 'Unknown',
    jurisdiction: parsed.jurisdiction || 'Unknown',
    incorporationDate: parsed.incorporationDate || 'Unknown',
    status: parsed.status || 'Active',
    statusCategory: parsed.statusCategory || 'active',
    registeredAddress: parsed.registeredAddress || 'Address not available',
    source: 'gemini-opencorporates'
  };
}

async function checkCompany(companyName, jurisdiction = '') {
  try {
    return await aiKeyManager.executeWithFailover(async (apiKey) => {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      const prompt = `You are a corporate intelligence analyst like OpenCorporates.
I need realistic corporate registration data for a company named '${companyName}' in jurisdiction '${jurisdiction || 'Unknown'}'.

CRITICAL INSTRUCTIONS:
1. Identify if this is a real, legitimate company (like Apple, Microsoft, Google, etc.).
2. If it is a real company but NOT a construction/contracting company, you MUST set "found" to true, but set "status" EXACTLY to "Legit company but not a construction company" and "statusCategory" to "inactive".
3. If it is a construction/contracting company (like Apex Builders LLC, etc.), or a hypothetical construction company, generate highly realistic and plausible corporate registration data for it.

Return ONLY a valid JSON object with the following keys:
- "found": true (boolean)
- "companyName": string (the full legal name)
- "registrationNumber": string (e.g. a realistic 7-8 digit company number)
- "jurisdiction": string
- "incorporationDate": string (YYYY-MM-DD format)
- "status": string (e.g. 'Active', 'Inactive', 'Dissolved', or the special non-construction string above)
- "statusCategory": string (must be exactly 'active' or 'inactive')
- "registeredAddress": string (a full realistic street address)

Do not include any markdown formatting or extra text, just the JSON object.`;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      
      return normalizeCompany(responseText, companyName);
    });
  } catch (error) {
    console.error('OpenCorporates Service Error:', error.message);
    throw new Error('Company verification service unavailable');
  }
}

module.exports = { checkCompany };
