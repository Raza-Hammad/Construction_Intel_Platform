const axios = require('axios');
const { crypto } = require('crypto');

const baseUrl = process.env.VITE_AI_SERVICE_URL || 
                process.env.AI_SERVICE_URL || 
                'https://paybue-quee.hnhsofttechsolutions.com';

/**
 * Generates a random v4 UUID (custom fallback if crypto.randomUUID is not defined in older environments)
 */
function generateUUID() {
  try {
    const cryptoMod = require('crypto');
    if (cryptoMod.randomUUID) return cryptoMod.randomUUID();
  } catch (e) {}
  
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Triggers the FastAPI estimation pipeline Celery task.
 * @param {string} pdfKey - The S3 object key of the uploaded blueprint
 * @param {string[]} selectedScopes - Array of scopes to estimate (e.g. ['Drywall', 'Electrical'])
 * @returns {Promise<string>} The Celery task ID
 */
async function triggerEstimation(pdfKey, selectedScopes = ['General']) {
  const jobId = generateUUID();
  const url = `${baseUrl}/estimate`;

  console.log(`[FastAPI Service] Triggering estimation for PDF key: ${pdfKey}, scopes: ${JSON.stringify(selectedScopes)}, job ID: ${jobId}`);

  const response = await axios.post(url, {
    pdf_key: pdfKey,
    selected_scopes: selectedScopes.length > 0 ? selectedScopes : ['General'],
    job_id: jobId
  }, {
    headers: {
      'Content-Type': 'application/json'
    }
  });

  if (response.status !== 200 || !response.data.task_id) {
    throw new Error(`FastAPI trigger failed with status ${response.status}: ${JSON.stringify(response.data)}`);
  }

  console.log(`[FastAPI Service] Task triggered successfully. Task ID: ${response.data.task_id}`);
  return response.data.task_id;
}

/**
 * Polls the FastAPI estimation status endpoint until the task succeeds or fails.
 * @param {string} taskId - The task ID to poll
 * @param {number} intervalMs - Time to wait between polls
 * @param {number} maxRetries - Max number of polling attempts
 * @returns {Promise<any>} The estimation result
 */
async function pollEstimationStatus(taskId, intervalMs = 3000, maxRetries = 40) {
  const url = `${baseUrl}/estimate/status/${taskId}`;
  let attempts = 0;

  console.log(`[FastAPI Service] Polling status for task ${taskId}...`);

  while (attempts < maxRetries) {
    attempts++;
    try {
      const response = await axios.get(url);
      const data = response.data;
      const status = (data.status || '').toUpperCase();

      console.log(`[FastAPI Service] Poll #${attempts}: status = ${status}`);

      if (status === 'SUCCESS' || status === 'SUCCESSFUL' || data.result) {
        console.log(`[FastAPI Service] Task finished successfully.`);
        // Note: The FastAPI server might place the result in data.result or data directly depending on how Celery is configured
        return data.result || data;
      }

      if (status === 'FAILURE' || status === 'FAILED' || data.error) {
        const errMsg = data.error || (data.result && data.result.error) || 'Celery task execution failed';
        throw new Error(errMsg);
      }

      // If status is PENDING, RECEIVED, STARTED, RETRY etc, we wait and poll again
    } catch (error) {
      // If it's a connection/network issue, we log it and retry, but if it is an explicit FAILURE state or S3 error, we throw it
      if (error.message.includes('PDF not found in S3') || error.message.includes('Access Denied')) {
        throw error;
      }
      console.warn(`[FastAPI Service] Polling warning on attempt ${attempts}: ${error.message}`);
    }

    await new Promise(resolve => setTimeout(resolve, intervalMs));
  }

  throw new Error('Estimation task timed out.');
}

module.exports = {
  triggerEstimation,
  pollEstimationStatus
};
