import React, { useState, useEffect } from 'react';
import { Building2, ShieldAlert, Package, Layers, RefreshCw } from 'lucide-react';
import { fetchVendorRisk } from '../api';

export default function VendorRiskPanel() {
  const [vendorData, setVendorData] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchVendorRisk();
      if (res && res.vendors) {
        setVendorData(res.vendors);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="sidebar-content">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Building2 size={18} color="#a855f7" />
          Single Point of Failure (SPOF) Risk
        </h3>
        <button className="btn-secondary" onClick={loadData} disabled={loading} style={{ padding: '4px 8px', fontSize: '0.75rem' }}>
          <RefreshCw size={12} /> Refresh
        </button>
      </div>

      <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '16px' }}>
        Analyzes multi-hop maintainer relationships <code style={{ color: '#a855f7' }}>(Vendor)&lt;-[:MAINTAINED_BY]-(Library)&lt;-[:DEPENDS_ON*]-(Service)&lt;-[:COMPOSED_OF]-(App)</code> to identify critical vendor concentration.
      </p>

      {loading ? (
        <p style={{ fontSize: '0.85rem', color: '#64748b' }}>Analyzing vendor dependency depth...</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {vendorData.map((v, idx) => (
            <div key={idx} className="glass-panel" style={{ padding: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontWeight: 600, fontSize: '0.9rem', color: '#f8fafc' }}>{v.vendor}</span>
                <span className={`badge ${v.riskLevel === 'Critical' ? 'badge-critical' : v.riskLevel === 'High' ? 'badge-high' : 'badge-info'}`}>
                  {v.riskLevel} Risk
                </span>
              </div>

              <div style={{ fontSize: '0.8rem', color: '#94a3b8', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div>
                  <strong style={{ color: '#cbd5e1' }}>Impacted Core Apps:</strong> {v.affectedAppsCount} app(s)
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                    {v.appNames && v.appNames.map((app, i) => (
                      <span key={i} style={{ background: 'rgba(99, 102, 241, 0.15)', color: '#a5f3fc', padding: '2px 6px', borderRadius: '4px', fontSize: '0.725rem' }}>
                        {app}
                      </span>
                    ))}
                  </div>
                </div>

                <div style={{ marginTop: '6px' }}>
                  <strong style={{ color: '#cbd5e1' }}>Maintained Libraries:</strong>
                  <div style={{ color: '#64748b', fontSize: '0.75rem', marginTop: '2px' }}>
                    {v.libraries && v.libraries.join(', ')}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
