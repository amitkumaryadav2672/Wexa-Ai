import React, { useState, useEffect } from 'react';
import { ShieldAlert, AlertTriangle, Play, Layers, Code, CheckCircle } from 'lucide-react';
import { fetchBlastRadius } from '../api';

export default function BlastRadiusPanel({ cveNodes = [], onHighlightPath }) {
  const [selectedCve, setSelectedCve] = useState('CVE-2021-44228');
  const [maxHops, setMaxHops] = useState(4);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleAnalyze = async () => {
    setLoading(true);
    try {
      const res = await fetchBlastRadius(selectedCve, maxHops);
      setResult(res);
      if (res && res.nodes && onHighlightPath) {
        onHighlightPath(res.nodes.map(n => n.id));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleAnalyze();
  }, [selectedCve, maxHops]);

  const activeCypher = `MATCH (v:Vulnerability {cveId: '${selectedCve}'})
MATCH path = (app:Application)-[:COMPOSED_OF|DEPENDS_ON|DEPLOYED_ON*1..${maxHops}]->(target)
WHERE (target)-[:HAS_VULNERABILITY]->(v) OR target = v
RETURN app.name AS Application, length(path) AS HopDepth, nodes(path) AS ImpactChain`;

  return (
    <div className="sidebar-content">
      <div className="form-group">
        <label className="form-label">Select Zero-Day CVE Vulnerability</label>
        <select
          className="form-select"
          value={selectedCve}
          onChange={(e) => setSelectedCve(e.target.value)}
        >
          <option value="CVE-2021-44228">CVE-2021-44228 (Log4Shell Remote Code Execution)</option>
          <option value="CVE-2024-3094">CVE-2024-3094 (XZ-Utils Supply Chain Backdoor)</option>
          <option value="CVE-2023-38606">CVE-2023-38606 (JWT Signature Verification Bypass)</option>
          <option value="CVE-2024-21626">CVE-2024-21626 (RunC Container Escape Leak)</option>
        </select>
      </div>

      <div className="form-group">
        <label className="form-label">Multi-Hop Traversal Depth ({maxHops} Hops)</label>
        <input
          type="range"
          min="1"
          max="5"
          value={maxHops}
          onChange={(e) => setMaxHops(parseInt(e.target.value))}
          style={{ width: '100%', accentColor: '#6366f1' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
          <span>1 Hop (Direct)</span>
          <span>3 Hops</span>
          <span>5 Hops (Transitive)</span>
        </div>
      </div>

      <button className="btn-primary" style={{ width: '100%', marginBottom: '20px' }} onClick={handleAnalyze} disabled={loading}>
        <Play size={16} />
        {loading ? 'Running Multi-Hop Cypher...' : 'Execute Blast Radius Cypher'}
      </button>

      {result && (
        <>
          <div className="glass-panel" style={{ padding: '16px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 600 }}>Impact Summary</span>
              <span className="badge badge-critical">{result.affectedApplicationsCount} Applications Impacted</span>
            </div>

            {result.affectedApplications && result.affectedApplications.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {result.affectedApplications.map((appName, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', background: 'rgba(244, 63, 94, 0.1)', padding: '8px 12px', borderRadius: '6px', border: '1px solid rgba(244, 63, 94, 0.2)' }}>
                    <AlertTriangle size={14} color="#f43f5e" />
                    <span style={{ fontWeight: 600, color: '#f8fafc' }}>{appName}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: '0.8rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckCircle size={14} /> No applications impacted within {maxHops} hops.
              </p>
            )}
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Code size={14} /> Executed openCypher Traversal Query
            </label>
            <div className="code-box">
              {activeCypher}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
