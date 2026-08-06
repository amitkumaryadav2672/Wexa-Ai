const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { testConnection, getConfig } = require('./db');
const {
  getFullGraph,
  getBlastRadius,
  getVendorRisk,
  getShortestPath,
  runCustomCypher
} = require('./queries');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

/**
 * GET /api
 * Root API overview and endpoint directory
 */
app.get('/api', (req, res) => {
  res.json({
    name: 'SupplyChain Sentinel API',
    description: 'CognoDB Cloud Graph Database Intelligence Engine (openCypher over Bolt)',
    status: 'online',
    endpoints: {
      health: '/api/health',
      graph: '/api/graph',
      blastRadius: '/api/blast-radius?cveId=CVE-2021-44228&maxHops=4',
      vendorRisk: '/api/vendor-risk',
      shortestPath: '/api/shortest-path?startAppId=app-1&targetCveId=CVE-2021-44228',
      cypherConsole: 'POST /api/cypher',
      config: 'POST /api/config'
    }
  });
});

/**
 * GET /api/health
 * Returns database connectivity status and configuration details
 */
app.get('/api/health', async (req, res) => {
  const status = await testConnection();
  res.json({
    status: status.success ? 'healthy' : 'degraded',
    database: 'CognoDB Cloud (openCypher over Bolt)',
    connection: status,
    config: getConfig()
  });
});

/**
 * POST /api/config
 * Update database credentials at runtime from UI modal
 */
app.post('/api/config', async (req, res) => {
  const { uri, user, password } = req.body;
  if (!uri || !user || !password) {
    return res.status(400).json({ error: 'uri, user, and password are required' });
  }

  const status = await testConnection({ uri, user, password });
  res.json({
    connection: status,
    config: getConfig()
  });
});

/**
 * GET /api/graph
 * Retrieve entire graph topology
 */
app.get('/api/graph', async (req, res) => {
  const data = await getFullGraph();
  res.json(data);
});

/**
 * GET /api/blast-radius
 * Multi-hop blast radius Cypher query for CVE vulnerabilities
 */
app.get('/api/blast-radius', async (req, res) => {
  const cveId = req.query.cveId || 'CVE-2021-44228';
  const maxHops = req.query.maxHops || 4;
  const result = await getBlastRadius(cveId, maxHops);
  res.json(result);
});

/**
 * GET /api/vendor-risk
 * Multi-hop SPOF and vendor concentration analysis
 */
app.get('/api/vendor-risk', async (req, res) => {
  const result = await getVendorRisk();
  res.json(result);
});

/**
 * GET /api/shortest-path
 * Find shortest path between an application and a vulnerability
 */
app.get('/api/shortest-path', async (req, res) => {
  const { startAppId, targetCveId } = req.query;
  if (!startAppId || !targetCveId) {
    return res.status(400).json({ error: 'startAppId and targetCveId query parameters required' });
  }
  const result = await getShortestPath(startAppId, targetCveId);
  res.json(result);
});

/**
 * POST /api/cypher
 * Execute parameterized Cypher query from interactive console
 */
app.post('/api/cypher', async (req, res) => {
  const { query, params } = req.body;
  if (!query) {
    return res.status(400).json({ error: 'Cypher query string required' });
  }
  const result = await runCustomCypher(query, params || {});
  res.json(result);
});

app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`SupplyChain Sentinel API Server running on port ${PORT}`);
  console.log(`API Base: http://localhost:${PORT}/api`);
  console.log(`====================================================`);
});
