/**
 * Custom hook for managing devices
 */
import { useState, useEffect, useCallback } from 'react';
import * as api from '../services/api';

export const useDevices = () => {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDevices = useCallback(async () => {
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
  }, []);

  const discoverDevices = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.discoverDevices();
      setDevices(response.data);
      setError(null);
      return response.data;
    } catch (err) {
      setError(err.message);
      console.error('Failed to discover devices:', err);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const addDevice = useCallback(async (ipAddress) => {
    try {
      const response = await api.addDeviceByIP(ipAddress);
      await fetchDevices();
      return response.data;
    } catch (err) {
      console.error('Failed to add device:', err);
      throw err;
    }
  }, [fetchDevices]);

  const updateDevice = useCallback((deviceId, updates) => {
    setDevices((prevDevices) =>
      prevDevices.map((device) =>
        device.device_id === deviceId ? { ...device, ...updates } : device
      )
    );
  }, []);

  useEffect(() => {
    fetchDevices();
  }, [fetchDevices]);

  return {
    devices,
    loading,
    error,
    fetchDevices,
    discoverDevices,
    addDevice,
    updateDevice,
  };
};
