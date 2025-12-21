"""Device discovery and management for SoundTouch speakers."""
import asyncio
import logging
from typing import Dict, Optional, List
from bosesoundtouchapi import SoundTouchDevice
from bosesoundtouchapi.soundtouchdiscovery import SoundTouchDiscovery
from models import DeviceInfo, VolumeInfo, NowPlayingInfo, PresetInfo, SourceInfo

logger = logging.getLogger(__name__)


class DeviceManager:
    """Manages SoundTouch device discovery and connections."""

    def __init__(self):
        """Initialize device manager."""
        self.devices: Dict[str, SoundTouchDevice] = {}
        self.device_info: Dict[str, DeviceInfo] = {}
        self._discovery_lock = asyncio.Lock()

    async def discover_devices(self, timeout: int = 5) -> List[DeviceInfo]:
        """
        Discover SoundTouch devices on the network.

        Args:
            timeout: Discovery timeout in seconds

        Returns:
            List of discovered device information
        """
        async with self._discovery_lock:
            logger.info("Starting device discovery...")

            try:
                # Run discovery in thread pool since it's blocking
                loop = asyncio.get_event_loop()
                discovery = SoundTouchDiscovery()
                devices = await loop.run_in_executor(
                    None,
                    lambda: discovery.DiscoverDevices(timeout=timeout)
                )

                logger.info(f"Discovered {len(devices)} devices")

                # Update device registry
                for device in devices:
                    device_id = device.config.device_id
                    self.devices[device_id] = device

                    # Get device info
                    info = await self._get_device_info(device)
                    self.device_info[device_id] = info
                    logger.info(f"Added device: {info.name} ({device_id})")

                return list(self.device_info.values())

            except Exception as e:
                logger.error(f"Device discovery failed: {e}")
                return []

    async def _get_device_info(self, device: SoundTouchDevice) -> DeviceInfo:
        """
        Get device information.

        Args:
            device: SoundTouch device

        Returns:
            Device information
        """
        loop = asyncio.get_event_loop()
        config = device.config

        return DeviceInfo(
            device_id=config.device_id,
            name=config.name,
            ip_address=config.host,
            mac_address=getattr(config, 'mac_address', None),
            device_type=config.type,
            is_online=True
        )

    def get_device(self, device_id: str) -> Optional[SoundTouchDevice]:
        """
        Get device by ID.

        Args:
            device_id: Device ID

        Returns:
            SoundTouch device or None
        """
        return self.devices.get(device_id)

    def get_all_devices(self) -> List[DeviceInfo]:
        """
        Get all known devices.

        Returns:
            List of device information
        """
        return list(self.device_info.values())

    async def add_device_by_ip(self, ip_address: str) -> Optional[DeviceInfo]:
        """
        Add a device by IP address.

        Args:
            ip_address: Device IP address

        Returns:
            Device information or None if failed
        """
        try:
            logger.info(f"Attempting to add device at {ip_address}")
            loop = asyncio.get_event_loop()
            device = await loop.run_in_executor(
                None,
                lambda: SoundTouchDevice(ip_address)
            )
            logger.info(f"SoundTouchDevice created for {ip_address}")

            # Get device info using PascalCase properties
            device_id = device.DeviceId if hasattr(device, 'DeviceId') else None
            device_name = device.DeviceName if hasattr(device, 'DeviceName') else f'Speaker at {ip_address}'
            device_type = device.DeviceType if hasattr(device, 'DeviceType') else 'SoundTouch'
            mac_address = device.MacAddress if hasattr(device, 'MacAddress') else None

            logger.info(f"Device ID: {device_id}, Name: {device_name}, Type: {device_type}")

            if device_id:
                self.devices[device_id] = device

                info = DeviceInfo(
                    device_id=device_id,
                    name=device_name,
                    ip_address=ip_address,
                    mac_address=mac_address,
                    device_type=device_type,
                    is_online=True
                )
                self.device_info[device_id] = info

                logger.info(f"Manually added device: {info.name} ({device_id})")
                return info
            else:
                logger.error(f"Failed to add device at {ip_address}: Could not get device_id")

        except Exception as e:
            logger.error(f"Failed to add device at {ip_address}: {e}", exc_info=True)

        return None

    async def get_volume(self, device_id: str) -> Optional[VolumeInfo]:
        """
        Get device volume.

        Args:
            device_id: Device ID

        Returns:
            Volume information or None
        """
        device = self.get_device(device_id)
        if not device:
            return None

        try:
            loop = asyncio.get_event_loop()
            volume = await loop.run_in_executor(None, lambda: device.volume())

            return VolumeInfo(
                actual=volume.actual,
                muted=volume.muted if hasattr(volume, 'muted') else False
            )
        except Exception as e:
            logger.error(f"Failed to get volume for {device_id}: {e}")
            return None

    async def set_volume(self, device_id: str, volume: int) -> bool:
        """
        Set device volume.

        Args:
            device_id: Device ID
            volume: Volume level (0-100)

        Returns:
            True if successful
        """
        device = self.get_device(device_id)
        if not device:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: device.set_volume(volume))
            logger.info(f"Set volume for {device_id} to {volume}")
            return True
        except Exception as e:
            logger.error(f"Failed to set volume for {device_id}: {e}")
            return False

    async def get_now_playing(self, device_id: str) -> Optional[NowPlayingInfo]:
        """
        Get now playing information.

        Args:
            device_id: Device ID

        Returns:
            Now playing information or None
        """
        device = self.get_device(device_id)
        if not device:
            return None

        try:
            loop = asyncio.get_event_loop()
            now_playing = await loop.run_in_executor(None, lambda: device.now_playing())

            return NowPlayingInfo(
                source=now_playing.source if hasattr(now_playing, 'source') else None,
                track=now_playing.track if hasattr(now_playing, 'track') else None,
                artist=now_playing.artist if hasattr(now_playing, 'artist') else None,
                album=now_playing.album if hasattr(now_playing, 'album') else None,
                station_name=now_playing.station_name if hasattr(now_playing, 'station_name') else None,
                art_url=now_playing.art_url if hasattr(now_playing, 'art_url') else None,
                play_status=now_playing.play_status if hasattr(now_playing, 'play_status') else None
            )
        except Exception as e:
            logger.error(f"Failed to get now playing for {device_id}: {e}")
            return None

    async def get_presets(self, device_id: str) -> List[PresetInfo]:
        """
        Get device presets.

        Args:
            device_id: Device ID

        Returns:
            List of presets
        """
        device = self.get_device(device_id)
        if not device:
            return []

        try:
            loop = asyncio.get_event_loop()
            presets = await loop.run_in_executor(None, lambda: device.presets())

            preset_list = []
            for preset in presets:
                preset_list.append(PresetInfo(
                    preset_id=preset.preset_id,
                    name=preset.name if hasattr(preset, 'name') else None,
                    source=preset.source if hasattr(preset, 'source') else None,
                    is_available=True
                ))

            return preset_list
        except Exception as e:
            logger.error(f"Failed to get presets for {device_id}: {e}")
            return []

    async def play_preset(self, device_id: str, preset_id: int) -> bool:
        """
        Play a preset.

        Args:
            device_id: Device ID
            preset_id: Preset ID (1-6)

        Returns:
            True if successful
        """
        device = self.get_device(device_id)
        if not device:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: device.select_preset(preset_id))
            logger.info(f"Playing preset {preset_id} on {device_id}")
            return True
        except Exception as e:
            logger.error(f"Failed to play preset {preset_id} on {device_id}: {e}")
            return False

    async def get_sources(self, device_id: str) -> List[SourceInfo]:
        """
        Get available sources.

        Args:
            device_id: Device ID

        Returns:
            List of sources
        """
        device = self.get_device(device_id)
        if not device:
            return []

        try:
            loop = asyncio.get_event_loop()
            sources = await loop.run_in_executor(None, lambda: device.list_sources())

            source_list = []
            for source in sources:
                source_list.append(SourceInfo(
                    source=source.source,
                    source_account=source.source_account if hasattr(source, 'source_account') else None,
                    status=source.status if hasattr(source, 'status') else None,
                    is_local=source.is_local if hasattr(source, 'is_local') else True
                ))

            return source_list
        except Exception as e:
            logger.error(f"Failed to get sources for {device_id}: {e}")
            return []

    async def power_toggle(self, device_id: str) -> bool:
        """
        Toggle device power.

        Args:
            device_id: Device ID

        Returns:
            True if successful
        """
        device = self.get_device(device_id)
        if not device:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: device.power_toggle())
            logger.info(f"Toggled power for {device_id}")
            return True
        except Exception as e:
            logger.error(f"Failed to toggle power for {device_id}: {e}")
            return False

    async def play(self, device_id: str) -> bool:
        """Play."""
        device = self.get_device(device_id)
        if not device:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: device.play())
            return True
        except Exception as e:
            logger.error(f"Failed to play on {device_id}: {e}")
            return False

    async def pause(self, device_id: str) -> bool:
        """Pause."""
        device = self.get_device(device_id)
        if not device:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: device.pause())
            return True
        except Exception as e:
            logger.error(f"Failed to pause on {device_id}: {e}")
            return False

    async def stop(self, device_id: str) -> bool:
        """Stop."""
        device = self.get_device(device_id)
        if not device:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: device.stop())
            return True
        except Exception as e:
            logger.error(f"Failed to stop on {device_id}: {e}")
            return False

    async def next_track(self, device_id: str) -> bool:
        """Next track."""
        device = self.get_device(device_id)
        if not device:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: device.next_track())
            return True
        except Exception as e:
            logger.error(f"Failed to skip to next track on {device_id}: {e}")
            return False

    async def previous_track(self, device_id: str) -> bool:
        """Previous track."""
        device = self.get_device(device_id)
        if not device:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: device.previous_track())
            return True
        except Exception as e:
            logger.error(f"Failed to go to previous track on {device_id}: {e}")
            return False

    async def mute(self, device_id: str) -> bool:
        """Toggle mute."""
        device = self.get_device(device_id)
        if not device:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: device.mute())
            return True
        except Exception as e:
            logger.error(f"Failed to mute {device_id}: {e}")
            return False


# Global device manager instance
device_manager = DeviceManager()
