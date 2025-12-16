/**
 * Main App component
 */
import React, { useState, useEffect, useCallback } from 'react';
import './App.css';
import Dashboard from './components/Dashboard';
import SpeakerDetail from './components/SpeakerDetail';
import ZoneManager from './components/ZoneManager';
import { useDevices } from './hooks/useDevices';
import { useZones } from './hooks/useZones';
import { useWebSocket } from './hooks/useWebSocket';

function App() {
  const [view, setView] = useState('dashboard'); // 'dashboard', 'detail', 'zones'
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [darkMode, setDarkMode] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const { devices, loading, error, fetchDevices, discoverDevices, addDevice, updateDevice } = useDevices();
  const { zones, fetchZones } = useZones();

  // Handle WebSocket messages
  const handleWebSocketMessage = useCallback((message) => {
    const { event_type, device_id, data } = message;

    switch (event_type) {
      case 'volume_update':
      case 'now_playing_update':
      case 'presets_update':
        // Update device state
        updateDevice(device_id, { lastUpdate: Date.now() });
        // Refresh device list
        fetchDevices();
        break;

      case 'zone_update':
        // Refresh zones
        fetchZones();
        break;

      default:
        console.log('Unknown WebSocket event:', event_type);
    }
  }, [updateDevice, fetchDevices, fetchZones]);

  const { isConnected } = useWebSocket(handleWebSocketMessage);

  // Load dark mode preference
  useEffect(() => {
    const savedDarkMode = localStorage.getItem('darkMode') === 'true';
    setDarkMode(savedDarkMode);
    if (savedDarkMode) {
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleDarkMode = () => {
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);
    localStorage.setItem('darkMode', newDarkMode.toString());

    if (newDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const handleSelectDevice = (device) => {
    setSelectedDevice(device);
    setView('detail');
  };

  const handleBackToDashboard = () => {
    setView('dashboard');
    setSelectedDevice(null);
    fetchDevices();
  };

  const handleRefresh = async () => {
    await discoverDevices();
    await fetchZones();
  };

  const handleOpenZoneManager = () => {
    setView('zones');
    setShowMenu(false);
  };

  const handleCloseZoneManager = () => {
    setView('dashboard');
    fetchZones();
  };

  if (loading && devices.length === 0) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        backgroundColor: '#1a1a1a'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '64px',
            height: '64px',
            border: '4px solid transparent',
            borderTopColor: '#1DB954',
            borderRadius: '50%',
            margin: '0 auto 16px',
            animation: 'spin 1s linear infinite'
          }}></div>
          <p style={{ color: '#b3b3b3', fontSize: '18px' }}>
            Discovering speakers...
          </p>
        </div>
      </div>
    );
  }

  if (error && devices.length === 0) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        backgroundColor: '#1a1a1a',
        padding: '16px'
      }}>
        <div style={{ textAlign: 'center', maxWidth: '400px' }}>
          <div style={{ fontSize: '64px', marginBottom: '16px' }}>⚠️</div>
          <h2 style={{
            fontSize: '24px',
            fontWeight: 'bold',
            color: 'white',
            marginBottom: '8px'
          }}>
            Connection Error
          </h2>
          <p style={{ color: '#b3b3b3', marginBottom: '24px' }}>
            {error}
          </p>
          <button
            onClick={handleRefresh}
            style={{
              padding: '12px 24px',
              backgroundColor: '#1DB954',
              color: 'white',
              borderRadius: '20px',
              border: 'none',
              fontWeight: 'bold',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const headerStyle = {
    backgroundColor: '#1a1a1a',
    position: 'sticky',
    top: 0,
    zIndex: 20,
    borderBottom: '1px solid #2a2a2a',
  };

  const headerContainerStyle = {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '16px 20px',
  };

  const headerContentStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  };

  const titleSectionStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  };

  const titleStyle = {
    color: 'white',
    fontSize: '20px',
    fontWeight: 'bold',
    margin: 0,
  };

  const statusStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '12px',
    color: '#b3b3b3',
    marginTop: '4px',
  };

  const connectionDotStyle = {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: isConnected ? '#1DB954' : '#e74c3c',
  };

  const buttonGroupStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  };

  const iconButtonStyle = {
    padding: '8px',
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background-color 0.2s',
  };

  const menuStyle = {
    position: 'absolute',
    right: '20px',
    marginTop: '8px',
    width: '200px',
    backgroundColor: '#2a2a2a',
    borderRadius: '8px',
    boxShadow: '0 4px 6px rgba(0,0,0,0.3)',
    border: '1px solid #333',
    zIndex: 30,
  };

  const menuButtonStyle = {
    width: '100%',
    padding: '12px 16px',
    textAlign: 'left',
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#1a1a1a' }}>
      {/* Top Bar */}
      {view === 'dashboard' && (
        <div style={headerStyle}>
          <div style={headerContainerStyle}>
            <div style={headerContentStyle}>
              <div style={titleSectionStyle}>
                <div>
                  <h1 style={titleStyle}>SoundTouch Controller</h1>
                  <div style={statusStyle}>
                    <span>{devices.length} speakers</span>
                    {zones.length > 0 && <span>• {zones.length} zones</span>}
                    <span>•</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: isConnected ? '#1DB954' : '#e74c3c' }}>
                      <span style={connectionDotStyle}></span>
                      {isConnected ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>
                </div>
              </div>

              <div style={buttonGroupStyle}>
                {/* Menu Button */}
                <button
                  onClick={() => setShowMenu(!showMenu)}
                  style={iconButtonStyle}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#2a2a2a'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  aria-label="Menu"
                >
                  <svg style={{ width: '24px', height: '24px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Dropdown Menu */}
            {showMenu && (
              <div style={menuStyle}>
                <button
                  onClick={handleOpenZoneManager}
                  style={{ ...menuButtonStyle, borderRadius: '8px' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#333'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <div style={{ fontWeight: 'bold', color: 'white', marginBottom: '2px' }}>Zone Manager</div>
                  <div style={{ fontSize: '11px', color: '#b3b3b3' }}>Manage multiroom zones</div>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      {view === 'dashboard' && (
        <Dashboard
          devices={devices}
          zones={zones}
          onSelectDevice={handleSelectDevice}
          onRefresh={handleRefresh}
          onAddDevice={addDevice}
        />
      )}

      {view === 'detail' && selectedDevice && (
        <SpeakerDetail
          device={selectedDevice}
          onBack={handleBackToDashboard}
          onUpdate={fetchDevices}
        />
      )}

      {view === 'zones' && (
        <ZoneManager
          devices={devices}
          onClose={handleCloseZoneManager}
        />
      )}
    </div>
  );
}

export default App;
