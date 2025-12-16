/**
 * Simplified App - for testing without Tailwind
 */
import React, { useState, useEffect } from 'react';
import './App.css';
import * as api from './services/api';

function AppSimple() {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ipInput, setIpInput] = useState('');
  const [addingIP, setAddingIP] = useState(false);

  useEffect(() => {
    fetchDevices();
  }, []);

  const fetchDevices = async () => {
    try {
      setLoading(true);
      const response = await api.getDevices();
      setDevices(response.data);
      setError(null);
    } catch (err) {
      setError(err.message);
      console.error('Failed to fetch devices:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDiscover = async () => {
    try {
      setLoading(true);
      const response = await api.discoverDevices();
      setDevices(response.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddByIP = async (e) => {
    e.preventDefault();
    if (!ipInput.trim()) return;

    try {
      setAddingIP(true);
      await api.addDeviceByIP(ipInput);
      setIpInput('');
      await fetchDevices();
      alert('Speaker added successfully!');
    } catch (err) {
      alert('Failed to add speaker: ' + err.message);
    } finally {
      setAddingIP(false);
    }
  };

  if (loading && devices.length === 0) {
    return (
      <div className="App">
        <div className="loading-container">
          <div>
            <div className="spinner"></div>
            <p>Discovering speakers...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error && devices.length === 0) {
    return (
      <div className="App">
        <div className="error-container">
          <div className="error-content">
            <div className="error-icon">⚠️</div>
            <h2>Connection Error</h2>
            <p>{error}</p>
            <button className="btn-primary" onClick={fetchDevices}>
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <div style={{ backgroundColor: 'white', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '24px' }}>🔊 SoundTouch Controller</h1>
            <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#666' }}>
              {devices.length} speakers found
            </p>
          </div>
          <button className="btn-primary" onClick={handleDiscover}>
            Scan for Speakers
          </button>
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '40px auto', padding: '0 20px' }}>
        {devices.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <h2>No Speakers Found</h2>
            <p style={{ color: '#666', marginBottom: '20px' }}>
              No SoundTouch speakers were discovered on your network.
            </p>
            <button className="btn-primary" onClick={handleDiscover} style={{ marginBottom: '30px' }}>
              Scan for Speakers
            </button>

            <div style={{ marginTop: '30px', padding: '30px', backgroundColor: 'white', borderRadius: '8px', maxWidth: '500px', margin: '30px auto', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <h3 style={{ marginTop: 0 }}>Add Speaker by IP Address</h3>
              <form onSubmit={handleAddByIP} style={{ display: 'flex', gap: '10px' }}>
                <input
                  type="text"
                  value={ipInput}
                  onChange={(e) => setIpInput(e.target.value)}
                  placeholder="192.168.1.100"
                  style={{
                    flex: 1,
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px'
                  }}
                  disabled={addingIP}
                />
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={addingIP || !ipInput.trim()}
                  style={{ opacity: (addingIP || !ipInput.trim()) ? 0.5 : 1 }}
                >
                  {addingIP ? 'Adding...' : 'Add'}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {devices.map((device) => (
              <div
                key={device.device_id}
                style={{
                  backgroundColor: 'white',
                  padding: '20px',
                  borderRadius: '8px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                  cursor: 'pointer'
                }}
              >
                <h3 style={{ margin: '0 0 8px', fontSize: '18px' }}>{device.name}</h3>
                <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>
                  {device.device_type || 'SoundTouch'} • {device.ip_address}
                </p>
                <div style={{ marginTop: '12px', padding: '8px', backgroundColor: '#f0f9ff', borderRadius: '4px', fontSize: '12px', color: '#0369a1' }}>
                  {device.is_online ? '🟢 Online' : '🔴 Offline'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AppSimple;
