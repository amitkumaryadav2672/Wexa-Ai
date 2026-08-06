/**
 * SupplyChain Sentinel API Client
 */

export async function fetchHealth() {
  const res = await fetch('/api/health');
  return res.json();
}

export async function updateDatabaseConfig(config) {
  const res = await fetch('/api/config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config)
  });
  return res.json();
}

export async function fetchFullGraph() {
  const res = await fetch('/api/graph');
  return res.json();
}

export async function fetchBlastRadius(cveId, maxHops = 4) {
  const res = await fetch(`/api/blast-radius?cveId=${encodeURIComponent(cveId)}&maxHops=${maxHops}`);
  return res.json();
}

export async function fetchVendorRisk() {
  const res = await fetch('/api/vendor-risk');
  return res.json();
}

export async function fetchShortestPath(startAppId, targetCveId) {
  const res = await fetch(`/api/shortest-path?startAppId=${encodeURIComponent(startAppId)}&targetCveId=${encodeURIComponent(targetCveId)}`);
  return res.json();
}

export async function executeCustomCypher(query, params = {}) {
  const res = await fetch('/api/cypher', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, params })
  });
  return res.json();
}
