import React from 'react';
import { Network, ShieldAlert, Building2, Terminal, Database, RefreshCw } from 'lucide-react';

export default function Header({ activeTab, setActiveTab, connStatus, onOpenConfig, onRefresh }) {
  const isHealthy = connStatus && connStatus.status === 'healthy';

  return (
    <header className="app-header">
      <div className="logo-group">
        <div className="logo-icon">
          <Network size={20} color="#ffffff" />
        </div>
        <div className="logo-text">
          <h1>SupplyChain Sentinel</h1>
          <p>CognoDB Graph Database Intelligence</p>
        </div>
      </div>

      <nav className="nav-tabs">
        <button
          className={`tab-btn ${activeTab === 'topology' ? 'active' : ''}`}
          onClick={() => setActiveTab('topology')}
        >
          <Network size={16} />
          Graph Topology
        </button>
        <button
          className={`tab-btn ${activeTab === 'blast-radius' ? 'active' : ''}`}
          onClick={() => setActiveTab('blast-radius')}
        >
          <ShieldAlert size={16} />
          Blast Radius Analyzer
        </button>
        <button
          className={`tab-btn ${activeTab === 'vendor-risk' ? 'active' : ''}`}
          onClick={() => setActiveTab('vendor-risk')}
        >
          <Building2 size={16} />
          Vendor SPOF Risk
        </button>
        <button
          className={`tab-btn ${activeTab === 'cypher-console' ? 'active' : ''}`}
          onClick={() => setActiveTab('cypher-console')}
        >
          <Terminal size={16} />
          Cypher Console
        </button>
      </nav>

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button className="btn-secondary" onClick={onRefresh} title="Refresh graph data">
          <RefreshCw size={14} />
          Refresh
        </button>

        <div className="status-pill" onClick={onOpenConfig}>
          <span className={`status-dot ${isHealthy ? 'healthy' : 'degraded'}`} />
          <span>
            {isHealthy ? 'CognoDB Connected' : 'Demo / Mock Mode'}
          </span>
          <Database size={14} color="#94a3b8" />
        </div>
      </div>
    </header>
  );
}
