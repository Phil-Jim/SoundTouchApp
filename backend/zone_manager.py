"""Zone management for multiroom audio."""
import asyncio
import logging
from typing import Dict, List, Optional
from bosesoundtouchapi import SoundTouchDevice
from models import ZoneInfo
from device_manager import device_manager

logger = logging.getLogger(__name__)


class ZoneManager:
    """Manages multiroom zones."""

    def __init__(self):
        """Initialize zone manager."""
        self.zones: Dict[str, ZoneInfo] = {}
        self._zone_lock = asyncio.Lock()

    async def create_zone(self, master_id: str, slave_ids: List[str]) -> Optional[ZoneInfo]:
        """
        Create a new zone with master and slaves.

        Args:
            master_id: Master device ID
            slave_ids: List of slave device IDs

        Returns:
            Zone information or None if failed
        """
        async with self._zone_lock:
            master_device = device_manager.get_device(master_id)
            master_client = device_manager.get_client(master_id)

            if not master_device or not master_client:
                logger.error(f"Master device or client {master_id} not found")
                return None

            # Get slave devices
            slave_devices = []
            for slave_id in slave_ids:
                slave = device_manager.get_device(slave_id)
                if slave:
                    slave_devices.append(slave)
                else:
                    logger.warning(f"Slave device {slave_id} not found, skipping")

            if not slave_devices:
                logger.error("No valid slave devices found")
                return None

            try:
                loop = asyncio.get_event_loop()

                # Create zone using CreateZoneFromDevices helper method
                zone = await loop.run_in_executor(
                    None,
                    lambda: master_client.CreateZoneFromDevices(master_device, slave_devices)
                )

                # Apply the zone configuration
                await loop.run_in_executor(
                    None,
                    lambda: master_client.CreateZone(zone)
                )

                # Create zone info
                zone_id = f"zone_{master_id}"
                zone_info = ZoneInfo(
                    zone_id=zone_id,
                    master_id=master_id,
                    slave_ids=slave_ids
                )

                self.zones[zone_id] = zone_info
                logger.info(f"Created zone {zone_id} with master {master_id} and slaves {slave_ids}")

                return zone_info

            except Exception as e:
                logger.error(f"Failed to create zone: {e}")
                return None

    async def add_to_zone(self, zone_id: str, device_id: str) -> bool:
        """
        Add a device to an existing zone.

        Args:
            zone_id: Zone ID
            device_id: Device ID to add

        Returns:
            True if successful
        """
        async with self._zone_lock:
            zone = self.zones.get(zone_id)
            if not zone:
                logger.error(f"Zone {zone_id} not found")
                return False

            if device_id in zone.slave_ids:
                logger.warning(f"Device {device_id} already in zone {zone_id}")
                return True

            master_device = device_manager.get_device(zone.master_id)
            master_client = device_manager.get_client(zone.master_id)
            new_slave = device_manager.get_device(device_id)

            if not master_device or not master_client or not new_slave:
                logger.error("Master device/client or slave device not found")
                return False

            try:
                loop = asyncio.get_event_loop()

                # Create ZoneMember object for the new slave
                from bosesoundtouchapi.models.zonemember import ZoneMember
                zone_member = ZoneMember(new_slave.DeviceId, new_slave.Host)

                # Add slave to zone using AddZoneMembers
                await loop.run_in_executor(
                    None,
                    lambda: master_client.AddZoneMembers([zone_member])
                )

                zone.slave_ids.append(device_id)
                logger.info(f"Added device {device_id} to zone {zone_id}")

                return True

            except Exception as e:
                logger.error(f"Failed to add device to zone: {e}")
                return False

    async def remove_from_zone(self, zone_id: str, device_id: str) -> bool:
        """
        Remove a device from a zone.

        Args:
            zone_id: Zone ID
            device_id: Device ID to remove

        Returns:
            True if successful
        """
        async with self._zone_lock:
            zone = self.zones.get(zone_id)
            if not zone:
                logger.error(f"Zone {zone_id} not found")
                return False

            if device_id not in zone.slave_ids:
                logger.warning(f"Device {device_id} not in zone {zone_id}")
                return True

            master_device = device_manager.get_device(zone.master_id)
            master_client = device_manager.get_client(zone.master_id)
            slave_device = device_manager.get_device(device_id)

            if not master_device or not master_client or not slave_device:
                logger.error("Master device/client or slave device not found")
                return False

            try:
                loop = asyncio.get_event_loop()

                # Create ZoneMember object for the slave to remove
                from bosesoundtouchapi.models.zonemember import ZoneMember
                zone_member = ZoneMember(slave_device.DeviceId, slave_device.Host)

                # Remove slave from zone using RemoveZoneMembers
                await loop.run_in_executor(
                    None,
                    lambda: master_client.RemoveZoneMembers([zone_member])
                )

                zone.slave_ids.remove(device_id)
                logger.info(f"Removed device {device_id} from zone {zone_id}")

                return True

            except Exception as e:
                logger.error(f"Failed to remove device from zone: {e}")
                return False

    async def dissolve_zone(self, zone_id: str) -> bool:
        """
        Dissolve a zone completely.

        Args:
            zone_id: Zone ID

        Returns:
            True if successful
        """
        async with self._zone_lock:
            zone = self.zones.get(zone_id)
            if not zone:
                logger.error(f"Zone {zone_id} not found")
                return False

            master_device = device_manager.get_device(zone.master_id)
            master_client = device_manager.get_client(zone.master_id)

            if not master_device or not master_client:
                logger.error(f"Master device/client {zone.master_id} not found")
                return False

            try:
                loop = asyncio.get_event_loop()

                # Use RemoveZone to dissolve the entire zone
                await loop.run_in_executor(
                    None,
                    lambda: master_client.RemoveZone()
                )

                # Remove zone from registry
                del self.zones[zone_id]
                logger.info(f"Dissolved zone {zone_id}")

                return True

            except Exception as e:
                logger.error(f"Failed to dissolve zone: {e}")
                return False

    def get_zone(self, zone_id: str) -> Optional[ZoneInfo]:
        """
        Get zone information.

        Args:
            zone_id: Zone ID

        Returns:
            Zone information or None
        """
        return self.zones.get(zone_id)

    def get_all_zones(self) -> List[ZoneInfo]:
        """
        Get all zones.

        Returns:
            List of zone information
        """
        return list(self.zones.values())

    async def get_device_zone(self, device_id: str) -> Optional[ZoneInfo]:
        """
        Get the zone a device belongs to.

        Args:
            device_id: Device ID

        Returns:
            Zone information or None if not in a zone
        """
        for zone in self.zones.values():
            if zone.master_id == device_id or device_id in zone.slave_ids:
                return zone
        return None


# Global zone manager instance
zone_manager = ZoneManager()
