import React, { useEffect, useState } from 'react';
import ForceGraph2D from 'react-force-graph-2d';

const GraphExplorer = () => {
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Replace with your FastAPI URL if different
    fetch('http://localhost:8000/api/graph/explorer')
      .then((res) => res.json())
      .then((data) => {
        setGraphData(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching graph:", err);
        setLoading(false);
      });
  }, []);

  return (
    <div style={{ padding: '20px', height: '100%' }}>
      <h2 style={{ color: '#fff', marginBottom: '10px' }}>Network Graph Explorer</h2>
      <p style={{ color: '#aaa' }}>Visualizing relationships between Customers and Merchants</p>
      
      <div style={{ 
        border: '1px solid #333', 
        borderRadius: '10px', 
        overflow: 'hidden', 
        background: '#0a0a0a',
        height: '600px' 
      }}>
        {loading ? (
          <div style={{ color: '#fff', textAlign: 'center', marginTop: '100px' }}>Loading Graph...</div>
        ) : (
          <ForceGraph2D
            graphData={graphData}
            nodeLabel="id"
            nodeColor={() => '#3b82f6'} // Blue nodes for your theme
            linkColor={() => '#444'}     // Subtle grey lines
            nodeRelSize={6}
            linkDirectionalParticles={2}
            linkDirectionalParticleSpeed={0.005}
          />
        )}
      </div>
    </div>
  );
};

export default GraphExplorer;