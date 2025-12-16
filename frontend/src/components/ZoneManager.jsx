/**
 * ZoneManager component - manage multiroom zones
 */
import React, { useState } from 'react';
import { useZones } from '../hooks/useZones';

const ZoneManager = ({ devices, onClose }) => {
  const { zones, createZone, addToZone, removeFromZone, dissolveZone } = useZones();
  const [selectedMaster, setSelectedMaster] = useState('');
  const [selectedSlaves, setSelectedSlaves] = useState([]);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState(null);

  const handleCreateZone = async () => {
    if (!selectedMaster || selectedSlaves.length === 0) {
      setError('Please select a master and at least one slave speaker');
      return;
    }

    setIsCreating(true);
    setError(null);

    try {
      await createZone(selectedMaster, selectedSlaves);
      setSelectedMaster('');
      setSelectedSlaves([]);
      alert('Zone created successfully!');
    } catch (err) {
      console.error('Create zone error:', err);
      console.error('Error response:', err.response?.data);
      const errorMsg = err.response?.data?.detail || err.message || 'Unknown error';
      setError('Failed to create zone: ' + errorMsg);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDissolveZone = async (zoneId) => {
    if (!window.confirm('Are you sure you want to dissolve this zone?')) {
      return;
    }

    try {
      await dissolveZone(zoneId);
      alert('Zone dissolved successfully!');
    } catch (err) {
      setError('Failed to dissolve zone: ' + err.message);
    }
  };

  const handleSlaveToggle = (deviceId) => {
    setSelectedSlaves((prev) =>
      prev.includes(deviceId)
        ? prev.filter((id) => id !== deviceId)
        : [...prev, deviceId]
    );
  };

  const getDeviceById = (deviceId) => {
    return devices.find((d) => d.device_id === deviceId);
  };

  const isDeviceInZone = (deviceId) => {
    return zones.some(
      (zone) => zone.master_id === deviceId || zone.slave_ids.includes(deviceId)
    );
  };

  const closeButtonStyle = {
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

  const dissolveButtonStyle = {
    padding: '6px 12px',
    backgroundColor: '#e74c3c',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0,0,0,0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 50,
      padding: '16px',
    }}>
      <div style={{
        backgroundColor: '#2a2a2a',
        borderRadius: '12px',
        boxShadow: '0 20px 25px rgba(0,0,0,0.5)',
        maxWidth: '1000px',
        width: '100%',
        maxHeight: '90vh',
        overflowY: 'auto',
      }}>
        {/* Header */}
        <div style={{
          position: 'sticky',
          top: 0,
          backgroundColor: '#2a2a2a',
          borderBottom: '1px solid #444',
          padding: '24px',
          zIndex: 10,
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <h2 style={{
              fontSize: '24px',
              fontWeight: 'bold',
              color: 'white',
              margin: 0,
            }}>
              Zone Manager
            </h2>
            <button
              onClick={onClose}
              style={closeButtonStyle}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#444'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <svg
                style={{ width: '24px', height: '24px' }}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>

        <div style={{ padding: '24px' }}>
          {/* Error Message */}
          {error && (
            <div style={{
              marginBottom: '16px',
              padding: '16px',
              backgroundColor: '#e74c3c',
              color: 'white',
              borderRadius: '8px',
            }}>
              {error}
            </div>
          )}

          {/* Existing Zones */}
          {zones.length > 0 && (
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{
                fontSize: '20px',
                fontWeight: '600',
                marginBottom: '16px',
                color: 'white',
              }}>
                Active Zones
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {zones.map((zone) => {
                  const master = getDeviceById(zone.master_id);

                  return (
                    <div
                      key={zone.zone_id}
                      style={{
                        padding: '16px',
                        backgroundColor: '#1a1a1a',
                        borderRadius: '8px',
                        border: '2px solid #1DB954',
                      }}
                    >
                      <div style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        marginBottom: '12px',
                      }}>
                        <div>
                          <h4 style={{
                            fontWeight: '600',
                            color: '#1DB954',
                            margin: '0 0 4px 0',
                          }}>
                            Zone: {master?.name || 'Unknown'}
                          </h4>
                          <p style={{
                            fontSize: '14px',
                            color: '#b3b3b3',
                            margin: 0,
                          }}>
                            Master Speaker
                          </p>
                        </div>
                        <button
                          onClick={() => handleDissolveZone(zone.zone_id)}
                          style={dissolveButtonStyle}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#c0392b'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#e74c3c'}
                        >
                          Dissolve
                        </button>
                      </div>

                      <div style={{ marginTop: '12px' }}>
                        <p style={{
                          fontSize: '14px',
                          fontWeight: '500',
                          color: 'white',
                          marginBottom: '8px',
                        }}>
                          Slave Speakers:
                        </p>
                        <div style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '8px',
                        }}>
                          {zone.slave_ids.map((slaveId) => {
                            const slave = getDeviceById(slaveId);
                            return (
                              <span
                                key={slaveId}
                                style={{
                                  padding: '6px 12px',
                                  backgroundColor: '#2a2a2a',
                                  borderRadius: '20px',
                                  fontSize: '14px',
                                  border: '1px solid #444',
                                  color: 'white',
                                }}
                              >
                                {slave?.name || slaveId}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Create New Zone */}
          <div>
            <h3 style={{
              fontSize: '20px',
              fontWeight: '600',
              marginBottom: '16px',
              color: 'white',
            }}>
              Create New Zone
            </h3>

            {/* Select Master */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                color: '#b3b3b3',
                marginBottom: '8px',
              }}>
                Select Master Speaker
              </label>
              <select
                value={selectedMaster}
                onChange={(e) => setSelectedMaster(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  border: '1px solid #444',
                  borderRadius: '8px',
                  backgroundColor: '#1a1a1a',
                  color: 'white',
                  fontSize: '14px',
                }}
              >
                <option value="">Choose a master speaker...</option>
                {devices
                  .filter((device) => !isDeviceInZone(device.device_id))
                  .map((device) => (
                    <option key={device.device_id} value={device.device_id}>
                      {device.name}
                    </option>
                  ))}
              </select>
            </div>

            {/* Select Slaves */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                color: '#b3b3b3',
                marginBottom: '8px',
              }}>
                Select Slave Speakers (Multiple)
              </label>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                gap: '12px',
              }}>
                {devices
                  .filter(
                    (device) =>
                      !isDeviceInZone(device.device_id) &&
                      device.device_id !== selectedMaster
                  )
                  .map((device) => (
                    <label
                      key={device.device_id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: '12px',
                        borderRadius: '8px',
                        border: selectedSlaves.includes(device.device_id)
                          ? '2px solid #1DB954'
                          : '2px solid #444',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        backgroundColor: selectedSlaves.includes(device.device_id)
                          ? '#1a1a1a'
                          : 'transparent',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedSlaves.includes(device.device_id)}
                        onChange={() => handleSlaveToggle(device.device_id)}
                        style={{
                          marginRight: '12px',
                          width: '20px',
                          height: '20px',
                          accentColor: '#1DB954',
                        }}
                      />
                      <span style={{ color: 'white' }}>
                        {device.name}
                      </span>
                    </label>
                  ))}
              </div>
            </div>

            {/* Create Button */}
            <button
              onClick={handleCreateZone}
              disabled={isCreating || !selectedMaster || selectedSlaves.length === 0}
              style={{
                width: '100%',
                padding: '14px 24px',
                backgroundColor: '#1DB954',
                color: 'white',
                borderRadius: '20px',
                border: 'none',
                fontWeight: 'bold',
                cursor: isCreating || !selectedMaster || selectedSlaves.length === 0
                  ? 'not-allowed'
                  : 'pointer',
                opacity: isCreating || !selectedMaster || selectedSlaves.length === 0 ? 0.5 : 1,
                fontSize: '16px',
              }}
            >
              {isCreating ? 'Creating Zone...' : 'Create Zone'}
            </button>
          </div>

          {/* Help Text */}
          <div style={{
            marginTop: '24px',
            padding: '16px',
            backgroundColor: '#1a1a1a',
            borderRadius: '8px',
            border: '1px solid #444',
          }}>
            <h4 style={{
              fontWeight: '600',
              color: '#1DB954',
              marginTop: 0,
              marginBottom: '8px',
            }}>
              About Multiroom Zones
            </h4>
            <ul style={{
              fontSize: '14px',
              color: '#b3b3b3',
              margin: 0,
              paddingLeft: '20px',
            }}>
              <li style={{ marginBottom: '4px' }}>The master speaker controls playback for the entire zone</li>
              <li style={{ marginBottom: '4px' }}>All speakers in a zone play the same content in sync</li>
              <li style={{ marginBottom: '4px' }}>Volume can be adjusted individually for each speaker</li>
              <li>Dissolving a zone separates all speakers</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ZoneManager;
