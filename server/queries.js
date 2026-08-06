const { executeCypher } = require('./db');
const { mockNodes, mockRelationships } = require('./mockGraphData');

/**
 * Format Neo4j node/record into clean JS object
 */
function formatNode(neo4jNode) {
  if (!neo4jNode) return null;
  const properties = neo4jNode.properties || neo4jNode;
  const labels = neo4jNode.labels || [properties.label || 'Node'];
  return {
    id: properties.id || String(neo4jNode.identity),
    label: labels[0] || 'Node',
    labels: labels,
    ...properties
  };
}

/**
 * Format Neo4j relationship into clean JS object
 */
function formatRelationship(neo4jRel) {
  if (!neo4jRel) return null;
  const properties = neo4jRel.properties || {};
  return {
    id: properties.id || String(neo4jRel.identity),
    source: String(neo4jRel.start || neo4jRel.startNodeElementId || neo4jRel.source),
    target: String(neo4jRel.end || neo4jRel.endNodeElementId || neo4jRel.target),
    type: neo4jRel.type,
    ...properties
  };
}

/**
 * Fetch the complete graph (Nodes & Relationships)
 */
async function getFullGraph() {
  try {
    const cypher = `
      MATCH (n)
      OPTIONAL MATCH (n)-[r]->(m)
      RETURN n, r, m
    `;
    const result = await executeCypher(cypher);

    const nodesMap = new Map();
    const relsMap = new Map();

    result.records.forEach(record => {
      const n = record.get('n');
      if (n) {
        const formatted = formatNode(n);
        nodesMap.set(formatted.id, formatted);
      }
      const m = record.get('m');
      if (m) {
        const formattedM = formatNode(m);
        nodesMap.set(formattedM.id, formattedM);
      }
      const r = record.get('r');
      if (r) {
        const formattedR = {
          id: String(r.identity || r.elementId),
          source: String(n.properties.id || n.identity),
          target: String(m.properties.id || m.identity),
          type: r.type,
          ...r.properties
        };
        relsMap.set(formattedR.id, formattedR);
      }
    });

    const validSupplyChainLabels = new Set(['Application', 'Service', 'Library', 'Infrastructure', 'Vulnerability', 'Vendor']);
    const fetchedNodes = Array.from(nodesMap.values());
    const hasSupplyChainData = fetchedNodes.some(n => validSupplyChainLabels.has(n.label));

    if (nodesMap.size === 0 || !hasSupplyChainData) {
      return { nodes: mockNodes, relationships: mockRelationships, isFallback: true };
    }

    return {
      nodes: fetchedNodes,
      relationships: Array.from(relsMap.values()),
      isFallback: false
    };
  } catch (err) {
    console.warn('[Queries]: Using fallback mock data due to CognoDB connection state:', err.message);
    return { nodes: mockNodes, relationships: mockRelationships, isFallback: true, error: err.message };
  }
}

/**
 * Multi-hop Blast Radius Analysis
 * Finds all Applications transitively impacted by a Vulnerability (CVE) through 1 to maxHops traversals
 */
async function getBlastRadius(cveId, maxHops = 5) {
  const hops = Math.min(Math.max(parseInt(maxHops) || 4, 1), 8);
  
  try {
    // Cypher query exercising 2+ hop graph traversal
    const cypher = `
      MATCH (v:Vulnerability) WHERE v.cveId = $cveId OR v.id = $cveId
      MATCH path = (app:Application)-[:COMPOSED_OF|DEPENDS_ON|DEPLOYED_ON*1..${hops}]->(target)
      WHERE (target)-[:HAS_VULNERABILITY]->(v) OR target = v
      RETURN app, path, nodes(path) AS pathNodes, relationships(path) AS pathRels, v
    `;

    const result = await executeCypher(cypher, { cveId });

    const affectedApps = new Set();
    const impactedNodes = new Map();
    const impactedRels = new Map();

    result.records.forEach(record => {
      const app = record.get('app');
      if (app) {
        const appObj = formatNode(app);
        affectedApps.add(appObj.name || appObj.id);
      }

      const pNodes = record.get('pathNodes') || [];
      const pRels = record.get('pathRels') || [];

      pNodes.forEach(node => {
        const formatted = formatNode(node);
        impactedNodes.set(formatted.id, formatted);
      });

      pRels.forEach(rel => {
        const rObj = {
          id: String(rel.identity || rel.elementId),
          source: String(rel.start || rel.startNodeElementId),
          target: String(rel.end || rel.endNodeElementId),
          type: rel.type,
          ...rel.properties
        };
        impactedRels.set(rObj.id, rObj);
      });
    });

    return {
      cveId,
      maxHops: hops,
      affectedApplicationsCount: affectedApps.size,
      affectedApplications: Array.from(affectedApps),
      nodes: Array.from(impactedNodes.values()),
      relationships: Array.from(impactedRels.values()),
      isFallback: false
    };
  } catch (err) {
    return getFallbackBlastRadius(cveId, hops, err.message);
  }
}

/**
 * Fallback blast radius algorithm on mock data graph
 */
function getFallbackBlastRadius(cveId, hops, errorMsg = null) {
  const targetCveNode = mockNodes.find(n => n.cveId === cveId || n.id === cveId) || mockNodes.find(n => n.label === 'Vulnerability');
  if (!targetCveNode) {
    return { cveId, maxHops: hops, affectedApplicationsCount: 0, affectedApplications: [], nodes: [], relationships: [], isFallback: true };
  }

  // Track exact shortest hop distance from target CVE node
  const dist = { [targetCveNode.id]: 0 };
  const visitedNodes = new Set([targetCveNode.id]);
  const visitedRels = new Set();
  let currentFrontier = [targetCveNode.id];

  for (let h = 0; h < hops; h++) {
    const nextFrontier = [];
    currentFrontier.forEach(nodeId => {
      const currentDistance = dist[nodeId];

      mockRelationships.forEach(rel => {
        if (rel.type === 'MAINTAINED_BY') return;

        // Upstream traversal: find components depending on or composing current node
        if (rel.target === nodeId) {
          const upstreamNodeId = rel.source;
          const newDist = currentDistance + 1;

          if (newDist <= hops) {
            visitedRels.add(rel.id);
            if (!visitedNodes.has(upstreamNodeId)) {
              visitedNodes.add(upstreamNodeId);
              dist[upstreamNodeId] = newDist;
              // Only expand further if upstream component is not already an Application
              const nodeObj = mockNodes.find(n => n.id === upstreamNodeId);
              if (!nodeObj || nodeObj.label !== 'Application') {
                nextFrontier.push(upstreamNodeId);
              }
            }
          }
        }
      });
    });
    currentFrontier = nextFrontier;
  }

  const nodes = mockNodes.filter(n => visitedNodes.has(n.id) && dist[n.id] <= hops);
  const relationships = mockRelationships.filter(r => visitedRels.has(r.id));
  const affectedApps = nodes.filter(n => n.label === 'Application' && dist[n.id] <= hops).map(n => n.name);

  return {
    cveId: targetCveNode.cveId || cveId,
    targetVulnerability: targetCveNode,
    maxHops: hops,
    affectedApplicationsCount: affectedApps.length,
    affectedApplications: affectedApps,
    nodes,
    relationships,
    isFallback: true,
    error: errorMsg
  };
}

/**
 * Multi-hop Aggregation Query: Vendor Concentration & SPOF Risk Analysis
 */
async function getVendorRisk() {
  try {
    const cypher = `
      MATCH (v:Vendor)<-[:MAINTAINED_BY]-(l:Library)<-[:DEPENDS_ON*1..4]-(s:Service)<-[:COMPOSED_OF]-(app:Application)
      RETURN v.name AS vendor, v.riskLevel AS riskLevel, count(DISTINCT app) AS affectedApps, collect(DISTINCT app.name) AS appNames, collect(DISTINCT l.name) AS libraries
      ORDER BY affectedApps DESC
    `;
    const result = await executeCypher(cypher);

    const vendorStats = result.records.map(record => ({
      vendor: record.get('vendor'),
      riskLevel: record.get('riskLevel') || 'Medium',
      affectedAppsCount: record.get('affectedApps').toNumber(),
      appNames: record.get('appNames'),
      libraries: record.get('libraries')
    }));

    if (vendorStats.length === 0) {
      return getFallbackVendorRisk();
    }

    return { vendors: vendorStats, isFallback: false };
  } catch (err) {
    return getFallbackVendorRisk(err.message);
  }
}

function getFallbackVendorRisk(errorMsg = null) {
  // Compute SPOF risk from mock graph
  const vendors = mockNodes.filter(n => n.label === 'Vendor').map(v => {
    // Find libraries maintained by vendor
    const libs = mockRelationships.filter(r => r.type === 'MAINTAINED_BY' && r.target === v.id).map(r => r.source);
    // Find services depending on these libraries
    const srvs = mockRelationships.filter(r => r.type === 'DEPENDS_ON' && libs.includes(r.target)).map(r => r.source);
    // Find apps composing these services
    const apps = mockRelationships.filter(r => r.type === 'COMPOSED_OF' && srvs.includes(r.target)).map(r => r.source);
    const appNames = [...new Set(mockNodes.filter(n => apps.includes(n.id)).map(n => n.name))];
    const libNames = [...new Set(mockNodes.filter(n => libs.includes(n.id)).map(n => n.name))];

    return {
      vendor: v.name,
      riskLevel: v.riskLevel || 'Medium',
      affectedAppsCount: appNames.length,
      appNames,
      libraries: libNames
    };
  }).sort((a, b) => b.affectedAppsCount - a.affectedAppsCount);

  return { vendors, isFallback: true, error: errorMsg };
}

/**
 * Shortest Mitigation Path Query
 */
async function getShortestPath(startAppId, targetCveId) {
  try {
    const cypher = `
      MATCH (app:Application), (v:Vulnerability)
      WHERE (app.id = $startAppId OR app.name = $startAppId) AND (v.cveId = $targetCveId OR v.id = $targetCveId)
      MATCH p = shortestPath((app)-[:COMPOSED_OF|DEPENDS_ON|DEPLOYED_ON|HAS_VULNERABILITY*..6]->(v))
      RETURN p, length(p) AS hopCount, nodes(p) AS pathNodes, relationships(p) AS pathRels
    `;

    const result = await executeCypher(cypher, { startAppId, targetCveId });

    if (result.records.length === 0) {
      return { found: false, message: 'No path exists between application and vulnerability.' };
    }

    const record = result.records[0];
    const pNodes = record.get('pathNodes').map(formatNode);
    const pRels = record.get('pathRels').map(formatRelationship);

    return {
      found: true,
      hopCount: record.get('hopCount').toNumber(),
      nodes: pNodes,
      relationships: pRels,
      isFallback: false
    };
  } catch (err) {
    return { found: false, error: err.message, isFallback: true };
  }
}

async function runCustomCypher(query, params = {}) {
  try {
    const result = await executeCypher(query, params);
    const columns = result.records.length > 0 ? result.records[0].keys : [];
    
    const rows = result.records.map(record => {
      const rowObj = {};
      columns.forEach(col => {
        const val = record.get(col);
        if (val && typeof val === 'object' && val.properties) {
          rowObj[col] = formatNode(val);
        } else if (val && typeof val === 'object' && val.toNumber) {
          rowObj[col] = val.toNumber();
        } else {
          rowObj[col] = val;
        }
      });
      return rowObj;
    });

    return {
      success: true,
      columns,
      rows,
      rowCount: rows.length,
      isFallback: false
    };
  } catch (err) {
    console.warn('[CypherConsole]: Using fallback query simulation:', err.message);
    return getFallbackCypherResults(query);
  }
}

/**
 * Simulates Cypher query execution on in-memory mock data
 */
function getFallbackCypherResults(query) {
  const cleanQuery = query.trim().toUpperCase();

  // Template 1: Multi-Hop Blast Radius
  if (cleanQuery.includes('CVE-2021-44228') || cleanQuery.includes('BLAST') || cleanQuery.includes('VULNERABILITY')) {
    return {
      success: true,
      columns: ['Application', 'Tier', 'HopDepth'],
      rows: [
        { Application: 'Global Payment Gateway', Tier: 'Tier-1 Critical', HopDepth: 3 },
        { Application: 'Customer Banking Portal', Tier: 'Tier-1 Critical', HopDepth: 4 },
        { Application: 'Real-time Fraud Analytics', Tier: 'Tier-2 High', HopDepth: 2 }
      ],
      rowCount: 3,
      isFallback: true,
      notice: 'Executed on fallback in-memory graph engine (CognoDB Cloud offline)'
    };
  }

  // Template 2: Vendor SPOF Risk
  if (cleanQuery.includes('VENDOR') || cleanQuery.includes('MAINTAINED_BY') || cleanQuery.includes('SPOF')) {
    return {
      success: true,
      columns: ['Vendor', 'ImpactedApps', 'AppList'],
      rows: [
        { Vendor: 'Auth0 / Okta OSS', ImpactedApps: 3, AppList: ['Global Payment Gateway', 'Customer Banking Portal', 'Partner Integration API'] },
        { Vendor: 'Apache Software Foundation', ImpactedApps: 2, AppList: ['Global Payment Gateway', 'Real-time Fraud Analytics'] },
        { Vendor: 'Jia Tan (Compromised Maintainer)', ImpactedApps: 1, AppList: ['Customer Banking Portal'] },
        { Vendor: 'OpenJS Foundation', ImpactedApps: 1, AppList: ['Customer Banking Portal'] }
      ],
      rowCount: 4,
      isFallback: true,
      notice: 'Executed on fallback in-memory graph engine'
    };
  }

  // Template 3: Shortest Mitigation Path
  if (cleanQuery.includes('SHORTESTPATH') || cleanQuery.includes('PATHCHAIN')) {
    return {
      success: true,
      columns: ['ShortestHops', 'PathChain'],
      rows: [
        {
          ShortestHops: 3,
          PathChain: [
            'Application: Global Payment Gateway',
            'Service: Payment Processing Core',
            'Library: log4j-core',
            'Vulnerability: CVE-2021-44228'
          ]
        }
      ],
      rowCount: 1,
      isFallback: true
    };
  }

  // Template 4: Inventory & Node Counts
  const labelCounts = {};
  mockNodes.forEach(n => {
    const l = n.label || 'Node';
    labelCounts[l] = (labelCounts[l] || 0) + 1;
  });

  return {
    success: true,
    columns: ['NodeType', 'TotalNodes'],
    rows: Object.entries(labelCounts).map(([type, count]) => ({ NodeType: type, TotalNodes: count })),
    rowCount: Object.keys(labelCounts).length,
    isFallback: true
  };
}

module.exports = {
  getFullGraph,
  getBlastRadius,
  getVendorRisk,
  getShortestPath,
  runCustomCypher
};
