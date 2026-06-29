const axios = require('axios');

async function testEstimation() {
  const baseUrl = 'https://paybue-quee.hnhsofttechsolutions.com';
  
  // Make a sample request
  console.log("Sending POST /estimate...");
  try {
    const postResponse = await axios.post(`${baseUrl}/estimate`, {
      pdf_key: 'estimates/pdfs/input/floor_plan.pdf',
      job_id: '123e4567-e89b-12d3-a456-426614174000',
      selected_scopes: ['Drywall', 'Electrical']
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    });

    console.log("POST /estimate response status:", postResponse.status);
    console.log("POST /estimate response data:", JSON.stringify(postResponse.data, null, 2));

    const taskId = postResponse.data.task_id;
    if (!taskId) {
      console.error("No task_id returned!");
      return;
    }

    // Now poll status
    console.log(`Polling status for task ${taskId}...`);
    for (let i = 0; i < 10; i++) {
      await new Promise(resolve => setTimeout(resolve, 3000));
      const statusResponse = await axios.get(`${baseUrl}/estimate/status/${taskId}`);
      console.log(`\nPoll #${i+1} Status:`, statusResponse.status);
      console.log(`Poll #${i+1} Data:`, JSON.stringify(statusResponse.data, null, 2));
      
      const status = statusResponse.data.status;
      if (status === 'SUCCESS' || status === 'FAILED' || status === 'SUCCESSFUL' || statusResponse.data.result) {
        console.log("Task finished!");
        break;
      }
    }
  } catch (error) {
    console.error("Error in testEstimation:", error.response ? error.response.data : error.message);
  }
}

testEstimation();
