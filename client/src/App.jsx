import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import GraphCanvas from './components/GraphCanvas';
import BlastRadiusPanel from './components/BlastRadiusPanel';
import VendorRiskPanel from './components/VendorRiskPanel';
import CypherConsole from './components/CypherConsole';
import DatabaseConfigModal from './components/DatabaseConfigModal';
import NodeInspector from './components/NodeInspector';
import { fetchHealth, fetchFullGraph } from './api';
import { Network, ShieldAlert, Building2, Terminal } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('topology');
  const [graphData, setGraphData] = useState({ nodes: [], relationships: [] });
  const [connStatus, setConnStatus] = useState(null);
  const [highlightedNodeIds, setHighlightedNodeIds] = useState([]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadHealthAndGraph = async () => {
    setLoading(true);
    try {
      const healthRes = await fetchHealth();
      setConnStatus(healthRes);

      const graphRes = await fetchFullGraph();
      if (graphRes && graphRes.nodes) {
        setGraphData(graphRes);
      }
    } catch (err) {
      console.error('Failed to load application data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHealthAndGraph();
  }, []);

  return (
    <div className="app-container">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        connStatus={connStatus}
        onOpenConfig={() => setIsConfigOpen(true)}
        onRefresh={loadHealthAndGraph}
      />

      <main className="main-layout">
        {/* Interactive 2D Graph Visualizer Viewport */}
        <GraphCanvas
          nodes={graphData.nodes}
          relationships={graphData.relationships}
          highlightedNodeIds={highlightedNodeIds}
          onSelectNode={setSelectedNode}
        />

        {/* Dynamic Sidebar Control Panels */}
        <aside className="sidebar-panel">
          <div className="sidebar-header">
            <div className="sidebar-title">
              {activeTab === 'topology' && <Network size={18} color="#6366f1" />}
              {activeTab === 'blast-radius' && <ShieldAlert size={18} color="#f43f5e" />}
              {activeTab === 'vendor-risk' && <Building2 size={18} color="#a855f7" />}
              {activeTab === 'cypher-console' && <Terminal size={18} color="#06b6d4" />}
              
              {activeTab === 'topology' && 'Graph Inventory & Topology'}
              {activeTab === 'blast-radius' && 'Multi-Hop Blast Radius'}
              {activeTab === 'vendor-risk' && 'Vendor Risk & SPOF Analytics'}
              {activeTab === 'cypher-console' && 'openCypher Live Console'}
            </div>
            <span className="badge badge-info">
              {graphData.nodes.length} Nodes / {graphData.relationships.length} Edges
            </span>
          </div>

          {activeTab === 'topology' && (
            <div className="sidebar-content">
              <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '16px' }}>
                Explore the complete graph data model containing Applications, Services, Libraries, Infrastructure, CVE Vulnerabilities, and Vendors. Click any node on the graph to inspect properties.
              </p>

              <div className="glass-panel" style={{ padding: '14px', marginBottom: '14px' }}>
                <h4 style={{ fontSize: '0.825rem', color: '#cbd5e1', marginBottom: '8px' }}>Graph Summary</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.775rem', color: '#94a3b8' }}>
                  <div>Applications: <strong style={{ color: '#6366f1' }}>{graphData.nodes.filter(n => n.label === 'Application').length}</strong></div>
                  <div>Services: <strong style={{ color: '#06b6d4' }}>{graphData.nodes.filter(n => n.label === 'Service').length}</strong></div>
                  <div>Libraries: <strong style={{ color: '#3b82f6' }}>{graphData.nodes.filter(n => n.label === 'Library').length}</strong></div>
                  <div>Infrastructure: <strong style={{ color: '#10b981' }}>{graphData.nodes.filter(n => n.label === 'Infrastructure').length}</strong></div>
                  <div>Vulnerabilities: <strong style={{ color: '#f43f5e' }}>{graphData.nodes.filter(n => n.label === 'Vulnerability').length}</strong></div>
                  <div>Vendors: <strong style={{ color: '#a855f7' }}>{graphData.nodes.filter(n => n.label === 'Vendor').length}</strong></div>
                </div>
              </div>

              <NodeInspector
                selectedNode={selectedNode}
                relationships={graphData.relationships}
                onClose={() => setSelectedNode(null)}
              />
            </div>
          )}

          {activeTab === 'blast-radius' && (
            <BlastRadiusPanel
              cveNodes={graphData.nodes.filter(n => n.label === 'Vulnerability')}
              onHighlightPath={setHighlightedNodeIds}
            />
          )}

          {activeTab === 'vendor-risk' && (
            <VendorRiskPanel />
          )}

          {activeTab === 'cypher-console' && (
            <CypherConsole />
          )}
        </aside>
      </main>

      <DatabaseConfigModal
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
        currentConfig={connStatus?.config}
        onConfigUpdated={loadHealthAndGraph}
      />
    </div>
  );
}
