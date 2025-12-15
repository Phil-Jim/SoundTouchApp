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
      setError('Failed to create zone: ' + err.message);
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

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 z-10">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
              Zone Manager
            </h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <svg
                className="w-6 h-6"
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

        <div className="p-6">
          {/* Error Message */}
          {error && (
            <div className="mb-4 p-4 bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 rounded-lg">
              {error}
            </div>
          )}

          {/* Existing Zones */}
          {zones.length > 0 && (
            <div className="mb-8">
              <h3 className="text-xl font-semibold mb-4 text-gray-800 dark:text-white">
                Active Zones
              </h3>
              <div className="space-y-4">
                {zones.map((zone) => {
                  const master = getDeviceById(zone.master_id);

                  return (
                    <div
                      key={zone.zone_id}
                      className="p-4 bg-primary-50 dark:bg-primary-900 rounded-lg border-2 border-primary-200 dark:border-primary-700"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-semibold text-primary-800 dark:text-primary-200">
                            Zone: {master?.name || 'Unknown'}
                          </h4>
                          <p className="text-sm text-primary-600 dark:text-primary-300">
                            Master Speaker
                          </p>
                        </div>
                        <button
                          onClick={() => handleDissolveZone(zone.zone_id)}
                          className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600
                                     transition-colors text-sm"
                        >
                          Dissolve
                        </button>
                      </div>

                      <div className="mt-3">
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Slave Speakers:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {zone.slave_ids.map((slaveId) => {
                            const slave = getDeviceById(slaveId);
                            return (
                              <span
                                key={slaveId}
                                className="px-3 py-1 bg-white dark:bg-gray-700 rounded-full
                                           text-sm border border-primary-300 dark:border-primary-600"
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
            <h3 className="text-xl font-semibold mb-4 text-gray-800 dark:text-white">
              Create New Zone
            </h3>

            {/* Select Master */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Select Master Speaker
              </label>
              <select
                value={selectedMaster}
                onChange={(e) => setSelectedMaster(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600
                           rounded-lg bg-white dark:bg-gray-700
                           text-gray-800 dark:text-white"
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
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Select Slave Speakers (Multiple)
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {devices
                  .filter(
                    (device) =>
                      !isDeviceInZone(device.device_id) &&
                      device.device_id !== selectedMaster
                  )
                  .map((device) => (
                    <label
                      key={device.device_id}
                      className={`
                        flex items-center p-3 rounded-lg border-2 cursor-pointer
                        transition-colors
                        ${selectedSlaves.includes(device.device_id)
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900'
                          : 'border-gray-300 dark:border-gray-600 hover:border-primary-300'
                        }
                      `}
                    >
                      <input
                        type="checkbox"
                        checked={selectedSlaves.includes(device.device_id)}
                        onChange={() => handleSlaveToggle(device.device_id)}
                        className="mr-3 w-5 h-5 text-primary-600 rounded"
                      />
                      <span className="text-gray-800 dark:text-white">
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
              className="w-full px-6 py-3 bg-primary-600 text-white rounded-lg
                         hover:bg-primary-700 transition-colors font-semibold
                         disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCreating ? 'Creating Zone...' : 'Create Zone'}
            </button>
          </div>

          {/* Help Text */}
          <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900 rounded-lg">
            <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">
              About Multiroom Zones
            </h4>
            <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
              <li>• The master speaker controls playback for the entire zone</li>
              <li>• All speakers in a zone play the same content in sync</li>
              <li>• Volume can be adjusted individually for each speaker</li>
              <li>• Dissolving a zone separates all speakers</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ZoneManager;
