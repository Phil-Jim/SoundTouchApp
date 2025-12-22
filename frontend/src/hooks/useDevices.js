/**
 * Custom hook for managing devices
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import * as api from '../services/api';

export const useDevices = () => {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updateCounter, setUpdateCounter] = useState(0);
  const isFetchingRef = useRef(false);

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

  const pollDevices = useCallback(async () => {
    // Skip if already fetching to avoid overlapping requests
    if (isFetchingRef.current) return;

    try {
      isFetchingRef.current = true;
      const response = await api.getDevices();
      // Add timestamp to each device to force React to see it as new
      const devicesWithTimestamp = response.data.map(device => ({
        ...device,
        _lastUpdate: Date.now()
      }));
      setDevices(devicesWithTimestamp);
      setUpdateCounter(prev => prev + 1);
      setError(null);
    } catch (err) {
      console.error('Failed to poll devices:', err);
    } finally {
      isFetchingRef.current = false;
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
    // Initial fetch
    fetchDevices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Poll every 5 seconds to keep power states in sync
    const interval = setInterval(() => {
      pollDevices();
    }, 5000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    devices,
    loading,
    error,
    fetchDevices,
    discoverDevices,
    addDevice,
    updateDevice,
    updateCounter,
  };
};
