import React, { useState } from 'react';
import { Database, X, CheckCircle2, AlertTriangle, ExternalLink } from 'lucide-react';
import { updateDatabaseConfig } from '../api';

export default function DatabaseConfigModal({ isOpen, onClose, currentConfig, onConfigUpdated }) {
  const [uri, setUri] = useState(currentConfig?.uri || 'bolt+s://demo.databases.cognodb.cloud');
  const [user, setUser] = useState(currentConfig?.user || 'cognodb');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState(null);
  const [testing, setTesting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTesting(true);
    setStatus(null);

    try {
      const res = await updateDatabaseConfig({ uri, user, password });
      setStatus(res.connection);
      if (res.connection && res.connection.success && onConfigUpdated) {
        onConfigUpdated(res.connection);
      }
    } catch (err) {
      setStatus({ success: false, error: err.message });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Database size={20} color="#6366f1" />
            CognoDB Cloud Connection Settings
          </div>
          <button className="btn-secondary" onClick={onClose} style={{ padding: '4px 8px' }}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Connection Bolt URI</label>
            <input
              type="text"
              className="form-input"
              value={uri}
              onChange={(e) => setUri(e.target.value)}
              placeholder="bolt+s://<instance-id>.databases.cognodb.cloud"
              required
            />
            <span style={{ fontSize: '0.725rem', color: '#64748b', marginTop: '4px', display: 'block' }}>
              CognoDB Cloud provides connection URIs in bolt+s:// or bolt:// format.
            </span>
          </div>

          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              type="text"
              className="form-input"
              value={user}
              onChange={(e) => setUser(e.target.value)}
              placeholder="cognodb"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              required
            />
          </div>

          {status && (
            <div style={{ marginBottom: '16px', padding: '12px', borderRadius: '8px', background: status.success ? 'rgba(16, 185, 129, 0.1)' : 'rgba(244, 63, 94, 0.1)', border: `1px solid ${status.success ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)'}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', fontWeight: 600, color: status.success ? '#6ee7b7' : '#fda4af' }}>
                {status.success ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                {status.success ? 'Connected to CognoDB Cloud!' : 'Connection Failed'}
              </div>
              <p style={{ fontSize: '0.775rem', color: '#94a3b8', marginTop: '4px' }}>
                {status.success ? status.message : status.error || status.details}
              </p>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
            <a
              href="https://console.cognodb.cloud/signup"
              target="_blank"
              rel="noreferrer"
              style={{ fontSize: '0.8rem', color: '#6366f1', display: 'flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}
            >
              Get Free CognoDB Instance <ExternalLink size={12} />
            </a>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={testing}>
                {testing ? 'Testing...' : 'Connect & Save'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
