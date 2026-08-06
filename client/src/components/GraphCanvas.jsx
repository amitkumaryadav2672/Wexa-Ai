import React, { useEffect, useRef } from 'react';
import { Network } from 'vis-network';
import { DataSet } from 'vis-data';

const NODE_COLORS = {
  Application: { background: '#6366f1', border: '#4f46e5', highlight: '#818cf8' },
  Service: { background: '#06b6d4', border: '#0891b2', highlight: '#67e8f9' },
  Library: { background: '#3b82f6', border: '#2563eb', highlight: '#93c5fd' },
  Infrastructure: { background: '#10b981', border: '#059669', highlight: '#6ee7b7' },
  Vulnerability: { background: '#f43f5e', border: '#e11d48', highlight: '#fda4af' },
  Vendor: { background: '#a855f7', border: '#9333ea', highlight: '#d8b4fe' },
  Default: { background: '#64748b', border: '#475569', highlight: '#cbd5e1' }
};

export default function GraphCanvas({ nodes = [], relationships = [], highlightedNodeIds = [], onSelectNode }) {
  const containerRef = useRef(null);
  const networkRef = useRef(null);

  // Store node positions across updates to guarantee layout stability
  const nodePositionsRef = useRef({});

  useEffect(() => {
    if (!containerRef.current) return;

    // Preserve existing node coordinates if network instance already exists
    if (networkRef.current) {
      try {
        const currentPositions = networkRef.current.getPositions();
        Object.assign(nodePositionsRef.current, currentPositions);
      } catch (e) {
        // ignore position capture errors during teardown
      }
    }

    // Transform raw nodes to Vis.js DataSet
    const visNodes = new DataSet(
      nodes.map(n => {
        const labelType = n.label || 'Default';
        const color = NODE_COLORS[labelType] || NODE_COLORS.Default;
        const isHighlighted = highlightedNodeIds.length > 0 && highlightedNodeIds.includes(n.id);

        let shape = 'dot';
        if (labelType === 'Vulnerability') shape = 'star';
        if (labelType === 'Application') shape = 'hexagon';
        if (labelType === 'Infrastructure') shape = 'square';
        if (labelType === 'Service') shape = 'diamond';
        if (labelType === 'Vendor') shape = 'triangle';

        const cachedPos = nodePositionsRef.current[n.id];

        return {
          id: n.id,
          label: n.name || n.cveId || n.id,
          title: `<b>${labelType}</b>: ${n.name || n.cveId || n.id}<br/><i>Click to view properties</i>`,
          shape,
          size: isHighlighted ? 26 : labelType === 'Vulnerability' ? 22 : labelType === 'Application' ? 20 : 16,
          x: cachedPos ? cachedPos.x : undefined,
          y: cachedPos ? cachedPos.y : undefined,
          color: {
            background: isHighlighted ? '#ff0055' : color.background,
            border: isHighlighted ? '#ffffff' : color.border,
            highlight: {
              background: color.highlight,
              border: '#ffffff'
            }
          },
          font: {
            color: '#f8fafc',
            size: 11,
            face: 'Inter',
            strokeWidth: 3,
            strokeColor: '#07090e'
          },
          shadow: isHighlighted ? { enabled: true, color: '#ff0055', size: 15 } : { enabled: true, color: 'rgba(0,0,0,0.4)', size: 6 }
        };
      })
    );

    // Transform raw relationships to Vis.js DataSet
    const visEdges = new DataSet(
      relationships.map(r => ({
        id: r.id || `${r.source}-${r.target}`,
        from: r.source,
        to: r.target,
        label: r.type,
        arrows: 'to',
        color: {
          color: 'rgba(148, 163, 184, 0.4)',
          highlight: '#6366f1',
          hover: '#06b6d4'
        },
        font: {
          color: '#94a3b8',
          size: 9,
          align: 'middle',
          strokeWidth: 2,
          strokeColor: '#07090e'
        },
        smooth: {
          type: 'cubicBezier',
          forceDirection: 'none',
          roundness: 0.2
        }
      }))
    );

    const data = { nodes: visNodes, edges: visEdges };

    const options = {
      physics: {
        enabled: Object.keys(nodePositionsRef.current).length === 0,
        solver: 'forceAtlas2Based',
        forceAtlas2Based: {
          gravitationalConstant: -60,
          centralGravity: 0.008,
          springLength: 180,
          springConstant: 0.05
        },
        stabilization: {
          enabled: true,
          iterations: 150,
          fit: true
        }
      },
      interaction: {
        hover: true,
        tooltipDelay: 100,
        zoomView: true,
        dragNodes: true
      }
    };

    networkRef.current = new Network(containerRef.current, data, options);

    // Lock positions after initial stabilization to freeze layout in place
    networkRef.current.once('stabilizationIterationsDone', () => {
      if (networkRef.current) {
        const positions = networkRef.current.getPositions();
        Object.assign(nodePositionsRef.current, positions);
        networkRef.current.setOptions({ physics: { enabled: false } });
      }
    });

    networkRef.current.on('dragEnd', () => {
      if (networkRef.current) {
        const positions = networkRef.current.getPositions();
        Object.assign(nodePositionsRef.current, positions);
      }
    });

    networkRef.current.on('click', (params) => {
      if (params.nodes.length > 0) {
        const nodeId = params.nodes[0];
        const selectedObj = nodes.find(n => n.id === nodeId);
        if (selectedObj && onSelectNode) {
          onSelectNode(selectedObj);
        }
      }
    });

    return () => {
      if (networkRef.current) {
        try {
          const finalPositions = networkRef.current.getPositions();
          Object.assign(nodePositionsRef.current, finalPositions);
        } catch (e) {}
        networkRef.current.destroy();
        networkRef.current = null;
      }
    };
  }, [nodes, relationships, highlightedNodeIds]);

  return (
    <div className="graph-viewport">
      <div ref={containerRef} className="vis-network-container" />
      
      {/* Interactive Legend Overlay */}
      <div className="legend-bar">
        {Object.entries(NODE_COLORS).filter(([key]) => key !== 'Default').map(([type, color]) => (
          <div key={type} className="legend-item">
            <span className="legend-color" style={{ backgroundColor: color.background }} />
            <span>{type}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
