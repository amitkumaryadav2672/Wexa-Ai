import React, { useState } from 'react';
import { Terminal, Play, FileCode, CheckCircle, AlertCircle } from 'lucide-react';
import { executeCustomCypher } from '../api';

const SAMPLE_QUERIES = [
  {
    name: 'Multi-Hop Blast Radius (2-4 Hops)',
    query: `MATCH (v:Vulnerability {cveId: 'CVE-2021-44228'})
MATCH path = (app:Application)-[:COMPOSED_OF|DEPENDS_ON|DEPLOYED_ON*1..4]->(target)
WHERE (target)-[:HAS_VULNERABILITY]->(v) OR target = v
RETURN app.name AS Application, app.tier AS Tier, length(path) AS HopDepth`
  },
  {
    name: 'Single Point of Failure (SPOF) Risk',
    query: `MATCH (v:Vendor)<-[:MAINTAINED_BY]-(l:Library)<-[:DEPENDS_ON*1..4]-(s:Service)<-[:COMPOSED_OF]-(app:Application)
RETURN v.name AS Vendor, count(DISTINCT app) AS ImpactedApps, collect(DISTINCT app.name) AS AppList
ORDER BY ImpactedApps DESC`
  },
  {
    name: 'Shortest Mitigation Path Query',
    query: `MATCH (app:Application {id: 'app-1'}), (v:Vulnerability {cveId: 'CVE-2021-44228'})
MATCH p = shortestPath((app)-[*..6]->(v))
RETURN length(p) AS ShortestHops, [n IN nodes(p) | labels(n)[0] + ': ' + coalesce(n.name, n.cveId)] AS PathChain`
  },
  {
    name: 'Graph Inventory & Node Distribution',
    query: `MATCH (n)
RETURN labels(n)[0] AS NodeType, count(n) AS TotalNodes
ORDER BY TotalNodes DESC`
  }
];

export default function CypherConsole() {
  const [cypherQuery, setCypherQuery] = useState(SAMPLE_QUERIES[0].query);
  const [loading, setLoading] = useState(false);
  const [queryResult, setQueryResult] = useState(null);

  const handleRun = async () => {
    setLoading(true);
    try {
      const res = await executeCustomCypher(cypherQuery);
      setQueryResult(res);
    } catch (err) {
      setQueryResult({ success: false, error: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sidebar-content" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="form-group">
        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <FileCode size={14} color="#6366f1" /> Pre-configured openCypher Templates
        </label>
        <select
          className="form-select"
          onChange={(e) => setCypherQuery(e.target.value)}
        >
          {SAMPLE_QUERIES.map((q, idx) => (
            <option key={idx} value={q.query}>{q.name}</option>
          ))}
        </select>
      </div>

      <div className="form-group" style={{ flex: '0 0 auto' }}>
        <label className="form-label">Cypher Editor (CognoDB openCypher / Bolt)</label>
        <textarea
          className="form-textarea"
          rows={6}
          value={cypherQuery}
          onChange={(e) => setCypherQuery(e.target.value)}
        />
      </div>

      <button className="btn-primary" style={{ width: '100%', marginBottom: '16px' }} onClick={handleRun} disabled={loading}>
        <Play size={16} />
        {loading ? 'Executing on CognoDB Cloud...' : 'Run openCypher Query'}
      </button>

      {queryResult && (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {queryResult.success ? (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.8rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle size={14} /> Query Executed ({queryResult.rowCount} rows)
                </span>
              </div>

              {queryResult.rows.length > 0 ? (
                <div style={{ overflowX: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        {queryResult.columns.map((col, idx) => (
                          <th key={idx}>{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {queryResult.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {queryResult.columns.map((col, cIdx) => (
                            <td key={cIdx}>
                              {typeof row[col] === 'object'
                                ? JSON.stringify(row[col])
                                : String(row[col])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p style={{ fontSize: '0.8rem', color: '#64748b' }}>No records returned.</p>
              )}
            </div>
          ) : (
            <div style={{ background: 'rgba(244, 63, 94, 0.1)', border: '1px solid rgba(244, 63, 94, 0.3)', padding: '12px', borderRadius: '8px', color: '#fda4af', fontSize: '0.825rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, marginBottom: '4px' }}>
                <AlertCircle size={14} /> Query Execution Error
              </div>
              {queryResult.error}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
