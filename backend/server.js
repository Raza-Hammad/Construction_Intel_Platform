const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const pricingRoutes = require('./routes/pricing');
const benchmarkRoutes = require('./routes/benchmark');
const companyCheckRoutes = require('./routes/companyCheck');
const extractionRoutes = require('./routes/extraction');

const app = express();
const PORT = process.env.PORT || 5000;

// CORS configuration
app.use(cors({
  origin: process.env.ALLOWED_ORIGIN || 'http://localhost:5173'
}));

// Request body parsing
app.use(express.json());

// Logging
app.use(morgan('[:timestamp] :method :url :status - :response-time ms'));

// Custom token for timestamp in morgan
morgan.token('timestamp', () => new Date().toISOString());

// Routes
app.use('/api/pricing', pricingRoutes);
app.use('/api/benchmark', benchmarkRoutes);
app.use('/api/company-check', companyCheckRoutes);
app.use('/api/extract', extractionRoutes);

// Health Endpoint
app.get('/api/health', (req, res) => {
  res.json({
    pricing: { 
      mode: process.env.USE_PRICING_MOCK === 'true' ? 'mock' : 'live', 
      serviceReachable: process.env.USE_PRICING_MOCK === 'true' ? false : true 
    },
    extraction: {
      mode: process.env.USE_EXTRACTION_MOCK === 'true' ? 'mock' : 'live',
      serviceReachable: !!(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_key_here')
    },
    opencorporates: { 
      mode: process.env.USE_OPENCORPORATES_MOCK === 'true' ? 'mock' : 'live', 
      keyPresent: !!(process.env.OPENCORPORATES_API_KEY && process.env.OPENCORPORATES_API_KEY !== 'your_key_here')
    },
    corelogic: { 
      mode: process.env.USE_CORELOGIC_MOCK === 'true' ? 'mock' : 'live', 
      keyPresent: !!(process.env.CORELOGIC_API_KEY && process.env.CORELOGIC_API_KEY !== 'your_key_here')
    }
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
