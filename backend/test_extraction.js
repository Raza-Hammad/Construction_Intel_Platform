require('dotenv').config();
const { extractBlueprint } = require('./services/extractionService');

async function test() {
  try {
    const file = {
      path: './test_blueprint.txt',
      originalname: 'test_blueprint.txt',
      mimetype: 'text/plain'
    };
    
    console.log("Testing Gemini API Extraction...");
    const bom = await extractBlueprint(file);
    console.log("SUCCESS! Extracted BOM:");
    console.log(JSON.stringify(bom, null, 2));
  } catch (e) {
    console.error("FAILED:");
    console.error(e);
  }
}

test();
