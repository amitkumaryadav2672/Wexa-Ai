import React from 'react';
import { Info, X, Tag, Link2 } from 'lucide-react';

export default function NodeInspector({ selectedNode, relationships = [], onClose }) {
  if (!selectedNode) return null;

  const connectedRels = relationships.filter(
    r => r.source === selectedNode.id || r.target === selectedNode.id
  );

  return (
    <div className="glass-panel" style={{ padding: '16px', marginTop: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Tag size={16} color="#06b6d4" />
          <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#f8fafc' }}>
            {selectedNode.name || selectedNode.cveId || selectedNode.id}
          </span>
        </div>
        <span className="badge badge-info">{selectedNode.label}</span>
      </div>

      <div style={{ fontSize: '0.8rem', color: '#94a3b8', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {Object.entries(selectedNode).map(([key, val]) => {
          if (['id', 'label', 'labels'].includes(key)) return null;
          return (
            <div key={key} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '4px' }}>
              <span style={{ color: '#64748b', textTransform: 'capitalize' }}>{key}:</span>
              <span style={{ color: '#cbd5e1', fontWeight: 500 }}>{String(val)}</span>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: '16px' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}>
          <Link2 size={12} /> Connected Graph Edges ({connectedRels.length})
        </span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '120px', overflowY: 'auto' }}>
          {connectedRels.map((r, idx) => (
            <div key={idx} style={{ fontSize: '0.725rem', background: 'rgba(15, 23, 42, 0.6)', padding: '4px 8px', borderRadius: '4px', display: 'flex', justifyContent: 'space-between', border: '1px solid rgba(255,255,255,0.05)' }}>
              <span style={{ color: '#6366f1' }}>[:{r.type}]</span>
              <span style={{ color: '#94a3b8' }}>{r.source === selectedNode.id ? `➔ ${r.target}` : `⬅ ${r.source}`}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
