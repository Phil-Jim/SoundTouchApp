/**
 * Custom hook for managing zones
 */
import { useState, useEffect, useCallback } from 'react';
import * as api from '../services/api';

export const useZones = () => {
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchZones = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.getZones();
      setZones(response.data);
      setError(null);
    } catch (err) {
      setError(err.message);
      console.error('Failed to fetch zones:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const createZone = useCallback(async (masterId, slaveIds) => {
    try {
      const response = await api.createZone(masterId, slaveIds);
      await fetchZones();
      return response.data;
    } catch (err) {
      console.error('Failed to create zone:', err);
      throw err;
    }
  }, [fetchZones]);

  const addToZone = useCallback(async (zoneId, deviceId) => {
    try {
      await api.addToZone(zoneId, deviceId);
      await fetchZones();
    } catch (err) {
      console.error('Failed to add device to zone:', err);
      throw err;
    }
  }, [fetchZones]);

  const removeFromZone = useCallback(async (zoneId, deviceId) => {
    try {
      await api.removeFromZone(zoneId, deviceId);
      await fetchZones();
    } catch (err) {
      console.error('Failed to remove device from zone:', err);
      throw err;
    }
  }, [fetchZones]);

  const dissolveZone = useCallback(async (zoneId) => {
    try {
      await api.dissolveZone(zoneId);
      await fetchZones();
    } catch (err) {
      console.error('Failed to dissolve zone:', err);
      throw err;
    }
  }, [fetchZones]);

  const getDeviceZone = useCallback(async (deviceId) => {
    try {
      const response = await api.getDeviceZone(deviceId);
      return response.data;
    } catch (err) {
      console.error('Failed to get device zone:', err);
      return null;
    }
  }, []);

  useEffect(() => {
    fetchZones();
  }, [fetchZones]);

  return {
    zones,
    loading,
    error,
    fetchZones,
    createZone,
    addToZone,
    removeFromZone,
    dissolveZone,
    getDeviceZone,
  };
};
