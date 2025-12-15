/**
 * PresetButtons component - 6 preset buttons
 */
import React, { useState, useEffect } from 'react';
import * as api from '../services/api';

const PresetButtons = ({ deviceId }) => {
  const [presets, setPresets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activePreset, setActivePreset] = useState(null);

  useEffect(() => {
    fetchPresets();
  }, [deviceId]);

  const fetchPresets = async () => {
    try {
      const response = await api.getPresets(deviceId);
      setPresets(response.data);
    } catch (err) {
      console.error('Failed to fetch presets:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePresetClick = async (presetId) => {
    setActivePreset(presetId);
    try {
      await api.playPreset(deviceId, presetId);
    } catch (err) {
      console.error(`Failed to play preset ${presetId}:`, err);
    } finally {
      setTimeout(() => setActivePreset(null), 1000);
    }
  };

  if (loading) {
    return (
      <div className="text-center text-gray-500 dark:text-gray-400">
        Loading presets...
      </div>
    );
  }

  return (
    <div>
      <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-white">
        Presets
      </h3>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {[1, 2, 3, 4, 5, 6].map((presetId) => {
          const preset = presets.find((p) => p.preset_id === presetId);
          const isActive = activePreset === presetId;

          return (
            <button
              key={presetId}
              onClick={() => handlePresetClick(presetId)}
              disabled={!preset?.is_available}
              className={`
                p-4 rounded-lg border-2 transition-all
                min-h-[80px] flex flex-col items-center justify-center
                ${
                  isActive
                    ? 'border-primary-600 bg-primary-50 dark:bg-primary-900'
                    : 'border-gray-300 dark:border-gray-600'
                }
                ${
                  preset?.is_available
                    ? 'hover:border-primary-500 hover:shadow-md cursor-pointer'
                    : 'opacity-50 cursor-not-allowed'
                }
              `}
            >
              <div className="text-2xl font-bold text-gray-700 dark:text-gray-300 mb-1">
                {presetId}
              </div>
              {preset?.name && (
                <div className="text-xs text-gray-600 dark:text-gray-400 text-center truncate w-full px-2">
                  {preset.name}
                </div>
              )}
              {preset?.source && (
                <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                  {preset.source}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <p className="text-xs text-gray-500 dark:text-gray-400 mt-3 text-center">
        Use the physical buttons on your speaker to save new presets
      </p>
    </div>
  );
};

export default PresetButtons;
