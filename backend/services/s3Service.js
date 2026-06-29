const fs = require('fs');
const path = require('path');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');

// Helper to check if S3 is configured
function isConfigured() {
  return !!(process.env.AWS_ACCESS_KEY_ID && 
            process.env.AWS_SECRET_ACCESS_KEY && 
            process.env.AWS_ACCESS_KEY_ID !== 'your_aws_access_key_id');
}

/**
 * Uploads a local file to S3 and returns the S3 Key.
 * @param {string} filePath - Path to the local file
 * @param {string} originalName - Original name of the file
 * @param {string} mimeType - File mimetype
 * @returns {Promise<string>} The S3 Key
 */
async function uploadToS3(filePath, originalName, mimeType) {
  if (!isConfigured()) {
    throw new Error('S3 credentials are not configured in the environment.');
  }

  const region = process.env.AWS_REGION || 'us-east-1';
  const bucketName = process.env.AWS_S3_BUCKET || 'paybue-invoice-estimation';

  const s3 = new S3Client({
    region,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    }
  });

  const fileBuffer = fs.readFileSync(filePath);
  const sanitizedName = originalName.replace(/[^a-zA-Z0-9.-]/g, '_');
  const uniqueKey = `estimates/pdfs/input/${Date.now()}_${sanitizedName}`;

  console.log(`[S3 Service] Uploading file to s3://${bucketName}/${uniqueKey}...`);

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: uniqueKey,
    Body: fileBuffer,
    ContentType: mimeType,
  });

  await s3.send(command);
  console.log(`[S3 Service] Upload completed successfully.`);
  return uniqueKey;
}

module.exports = {
  isConfigured,
  uploadToS3
};
