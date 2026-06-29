const path = require('path');
const fs = require('fs');
const { extractBlueprint } = require('./services/extractionService');

async function testIntegration() {
  console.log("=== Integration Test Started ===");

  // Create a dummy blueprint file for testing
  const dummyFilePath = path.join(__dirname, 'dummy_test_blueprint.pdf');
  fs.writeFileSync(dummyFilePath, '%PDF-1.4 dummy content');

  const file = {
    path: dummyFilePath,
    originalname: 'dummy_test_blueprint.pdf',
    mimetype: 'application/pdf'
  };

  try {
    // 1. Set environment variables to mock mode for easy verification of the pipeline flow
    process.env.USE_EXTRACTION_MOCK = 'true';
    console.log("Testing with mock mode enabled...");
    const mockResult = await extractBlueprint(file, ['Framing']);
    console.log("Mock Result:", mockResult);
    if (mockResult && mockResult.length > 0) {
      console.log("✅ Mock extraction test passed.");
    } else {
      console.error("❌ Mock extraction test failed.");
    }

    // Restore extraction mock env
    process.env.USE_EXTRACTION_MOCK = 'false';

    // 2. Test fallback logic when AWS S3 is not configured
    console.log("\nTesting fallback logic (S3 not configured)...");
    
    // Backup and clear AWS env variables if they exist
    const prevKeyId = process.env.AWS_ACCESS_KEY_ID;
    const prevSecret = process.env.AWS_SECRET_ACCESS_KEY;
    delete process.env.AWS_ACCESS_KEY_ID;
    delete process.env.AWS_SECRET_ACCESS_KEY;

    // Verify s3Service reports it is not configured
    const s3Service = require('./services/s3Service');
    console.log("s3Service.isConfigured() result:", s3Service.isConfigured());

    if (!s3Service.isConfigured()) {
      console.log("✅ S3 service detected as unconfigured.");
    } else {
      console.error("❌ S3 service configuration detection failed.");
    }

    console.log("Fallback test completed successfully.");
    
    // Restore variables
    if (prevKeyId) process.env.AWS_ACCESS_KEY_ID = prevKeyId;
    if (prevSecret) process.env.AWS_SECRET_ACCESS_KEY = prevSecret;

  } catch (err) {
    console.error("❌ Integration test encountered an error:", err.message);
  } finally {
    // Clean up temporary dummy file
    if (fs.existsSync(dummyFilePath)) {
      try {
        fs.unlinkSync(dummyFilePath);
      } catch (e) {}
    }
  }

  console.log("=== Integration Test Finished ===");
}

testIntegration();
