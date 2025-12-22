/**
 * Dashboard component - Minimal clean design
 */
import React, { useState } from 'react';
import SpeakerCard from './SpeakerCard';

const Dashboard = ({ devices, zones, onSelectDevice, onRefresh, onAddDevice }) => {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [ipAddress, setIpAddress] = useState('');
  const [addError, setAddError] = useState(null);

  const getDeviceZone = (deviceId) => {
    return zones.find(
      (zone) => zone.master_id === deviceId || zone.slave_ids.includes(deviceId)
    );
  };

  const handleAddDevice = async () => {
    try {
      setAddError(null);
      await onAddDevice(ipAddress);
      setShowAddDialog(false);
      setIpAddress('');
    } catch (err) {
      setAddError(err.response?.data?.detail || 'Failed to add device');
    }
  };

  const pageStyle = {
    minHeight: '100vh',
    backgroundColor: '#1a1a1a',
    padding: '20px 0',
  };

  const containerStyle = {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '0 20px',
  };

  const headerStyle = {
    marginBottom: '30px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '20px',
  };

  const titleStyle = {
    color: 'white',
    fontSize: '32px',
    fontWeight: 'bold',
    margin: 0,
  };

  const buttonStyle = {
    padding: '10px 20px',
    borderRadius: '20px',
    border: 'none',
    fontWeight: 'bold',
    cursor: 'pointer',
    fontSize: '14px',
  };

  const greenButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#1DB954',
    color: 'white',
  };

  const whiteButtonStyle = {
    ...buttonStyle,
    backgroundColor: 'white',
    color: 'black',
  };

  const gridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '20px',
    maxWidth: '1400px',
  };

  if (!devices || devices.length === 0) {
    return (
      <div style={pageStyle}>
        <div style={containerStyle}>
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '60vh',
            textAlign: 'center',
          }}>
          <h2 style={{ color: 'white', fontSize: '24px', marginBottom: '16px' }}>
            No Speakers Found
          </h2>
          <p style={{ color: '#b3b3b3', marginBottom: '24px' }}>
            Add a speaker or scan your network
          </p>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={() => setShowAddDialog(true)} style={greenButtonStyle}>
              Add Speaker
            </button>
            <button onClick={onRefresh} style={whiteButtonStyle}>
              Scan Network
            </button>
          </div>
        </div>

        {showAddDialog && (
          <div style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}>
            <div style={{
              backgroundColor: '#2a2a2a',
              padding: '24px',
              borderRadius: '12px',
              maxWidth: '400px',
              width: '90%',
            }}>
              <h2 style={{ color: 'white', marginTop: 0 }}>Add Speaker</h2>
              <input
                type="text"
                value={ipAddress}
                onChange={(e) => setIpAddress(e.target.value)}
                placeholder="192.168.1.116"
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '8px',
                  border: '1px solid #444',
                  backgroundColor: '#333',
                  color: 'white',
                  fontSize: '14px',
                  marginBottom: '12px',
                  boxSizing: 'border-box',
                }}
              />
              {addError && (
                <p style={{ color: '#e74c3c', fontSize: '14px', marginBottom: '12px' }}>
                  {addError}
                </p>
              )}
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={handleAddDevice}
                  disabled={!ipAddress}
                  style={{
                    ...greenButtonStyle,
                    flex: 1,
                    opacity: ipAddress ? 1 : 0.5,
                    cursor: ipAddress ? 'pointer' : 'not-allowed',
                  }}
                >
                  Add
                </button>
                <button
                  onClick={() => {
                    setShowAddDialog(false);
                    setIpAddress('');
                    setAddError(null);
                  }}
                  style={{ ...whiteButtonStyle, flex: 1 }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      </div>
    );
  }

  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        {/* Header */}
        <div style={headerStyle}>
        <div>
          <h1 style={titleStyle}>Speakers</h1>
          <p style={{ color: '#b3b3b3', margin: '4px 0 0 0' }}>
            {devices.length} {devices.length === 1 ? 'device' : 'devices'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button onClick={() => setShowAddDialog(true)} style={greenButtonStyle}>
            + Add
          </button>
          <button onClick={onRefresh} style={whiteButtonStyle}>
            ↻ Refresh
          </button>
        </div>
      </div>

      {/* Add Speaker Dialog */}
      {showAddDialog && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            backgroundColor: '#2a2a2a',
            padding: '24px',
            borderRadius: '12px',
            maxWidth: '400px',
            width: '90%',
          }}>
            <h2 style={{ color: 'white', marginTop: 0 }}>Add Speaker</h2>
            <input
              type="text"
              value={ipAddress}
              onChange={(e) => setIpAddress(e.target.value)}
              placeholder="192.168.1.116"
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                border: '1px solid #444',
                backgroundColor: '#333',
                color: 'white',
                fontSize: '14px',
                marginBottom: '12px',
                boxSizing: 'border-box',
              }}
            />
            {addError && (
              <p style={{ color: '#e74c3c', fontSize: '14px', marginBottom: '12px' }}>
                {addError}
              </p>
            )}
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={handleAddDevice}
                disabled={!ipAddress}
                style={{
                  ...greenButtonStyle,
                  flex: 1,
                  opacity: ipAddress ? 1 : 0.5,
                  cursor: ipAddress ? 'pointer' : 'not-allowed',
                }}
              >
                Add
              </button>
              <button
                onClick={() => {
                  setShowAddDialog(false);
                  setIpAddress('');
                  setAddError(null);
                }}
                style={{ ...whiteButtonStyle, flex: 1 }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Speakers Grid */}
      <div style={gridStyle}>
        {devices.map((device) => {
          const zone = getDeviceZone(device.device_id);
          const isInZone = zone !== undefined;
          const isMaster = zone?.master_id === device.device_id;

          return (
            <SpeakerCard
              key={device.device_id}
              device={device}
              isInZone={isInZone}
              isMaster={isMaster}
              zoneInfo={zone}
              onClick={() => onSelectDevice(device)}
              onRemove={() => onRefresh()}
              onRefreshDevices={onRefresh}
            />
          );
        })}
      </div>
      </div>
    </div>
  );
};

export default Dashboard;
