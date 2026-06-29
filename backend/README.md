# Construction Intelligence Platform - Backend

This is the backend server for the Construction Intelligence Platform, handling pricing, benchmarking, and company verification.

## Getting Started

1.  Navigate to the root directory.
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the server:
    ```bash
    npm run start:backend
    ```

The server runs on `http://localhost:5000` by default.

## Environment Variables (.env)

The following variables in `backend/.env` control the integration modes:

- `AI_SERVICE_URL`: URL for the Craftsman Book Company AI pricing service.
- `USE_PRICING_MOCK`: Set to `true` to use mock pricing data, `false` for live AI service.
- `OPENCORPORATES_API_KEY`: Your API key for OpenCorporates.
- `OPENCORPORATES_BASE_URL`: Base URL for OpenCorporates API.
- `USE_OPENCORPORATES_MOCK`: Set to `true` to use mock company data, `false` for live API.
- `CORELOGIC_API_KEY`: Your API key for CoreLogic.
- `CORELOGIC_BASE_URL`: Base URL for CoreLogic API.
- `USE_CORELOGIC_MOCK`: Set to `true` to use mock benchmark data, `false` for live API.
- `ALLOWED_ORIGIN`: The origin allowed to make CORS requests (typically your frontend URL).
- `PORT`: The port the server listens on.

## Going Live

To switch from mock data to real integrations:

1.  **Craftsman (Pricing)**: Set `USE_PRICING_MOCK=false`.
2.  **Blueprint Extraction**: Set `USE_EXTRACTION_MOCK=false`.
3.  **OpenCorporates (Company Check)**: Add your real API key to `OPENCORPORATES_API_KEY` and set `USE_OPENCORPORATES_MOCK=false`.
4.  **CoreLogic (Benchmark)**: Add your real API key to `CORELOGIC_API_KEY` and set `USE_CORELOGIC_MOCK=false`.

## API Endpoints

- `POST /api/extract`: Upload a PDF blueprint and extract a Bill of Materials (BOM).
- `GET /api/pricing?item=...&zip=...`: Get material and labor pricing.
- `POST /api/benchmark`: Get insurance rebuild benchmark cost.
- `GET /api/company-check?name=...`: Verify company legal status.
- `GET /api/health`: Check the status and mode of all integrations.
