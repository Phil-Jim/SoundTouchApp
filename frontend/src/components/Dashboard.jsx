/**
 * Dashboard component - main view showing all speakers
 */
import React, { useState } from 'react';
import SpeakerCard from './SpeakerCard';

const Dashboard = ({ devices, zones, onSelectDevice, onRefresh }) => {
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'

  const getDeviceZone = (deviceId) => {
    return zones.find(
      (zone) => zone.master_id === deviceId || zone.slave_ids.includes(deviceId)
    );
  };

  if (!devices || devices.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-8">
        <h2 className="text-2xl font-bold mb-4 text-gray-700 dark:text-gray-300">
          No Speakers Found
        </h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6 text-center">
          No SoundTouch speakers were discovered on your network.
        </p>
        <button
          onClick={onRefresh}
          className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700
                     transition-colors font-semibold"
        >
          Scan for Speakers
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-white">
          My Speakers
        </h1>

        <div className="flex gap-2">
          {/* View Mode Toggle */}
          <div className="flex bg-gray-200 dark:bg-gray-700 rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-4 py-2 rounded transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-gray-600 shadow'
                  : 'hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              Grid
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-4 py-2 rounded transition-colors ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-gray-600 shadow'
                  : 'hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              List
            </button>
          </div>

          {/* Refresh Button */}
          <button
            onClick={onRefresh}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg
                       hover:bg-primary-700 transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Speakers Grid/List */}
      <div
        className={
          viewMode === 'grid'
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
            : 'flex flex-col gap-4'
        }
      >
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
            />
          );
        })}
      </div>
    </div>
  );
};

export default Dashboard;
