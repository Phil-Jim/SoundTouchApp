"""Device discovery and management for SoundTouch speakers."""
import asyncio
import json
import logging
import os
from typing import Dict, Optional, List
from bosesoundtouchapi import SoundTouchDevice, SoundTouchClient
from bosesoundtouchapi.soundtouchdiscovery import SoundTouchDiscovery
from models import DeviceInfo, VolumeInfo, NowPlayingInfo, PresetInfo, SourceInfo

logger = logging.getLogger(__name__)

CONFIG_FILE = os.path.join(os.path.dirname(__file__), "devices_config.json")


class DeviceManager:
    """Manages SoundTouch device discovery and connections."""

    def __init__(self):
        """Initialize device manager."""
        self.devices: Dict[str, SoundTouchDevice] = {}
        self.clients: Dict[str, SoundTouchClient] = {}  # Client objects for control
        self.device_info: Dict[str, DeviceInfo] = {}
        self._discovery_lock = asyncio.Lock()

    def _load_config(self) -> List[dict]:
        """Load device configuration from file."""
        try:
            if os.path.exists(CONFIG_FILE):
                with open(CONFIG_FILE, 'r') as f:
                    config = json.load(f)
                    return config.get('devices', [])
            return []
        except Exception as e:
            logger.error(f"Failed to load device config: {e}")
            return []

    def _save_config(self):
        """Save device configuration to file."""
        try:
            devices_list = []
            for device_id, info in self.device_info.items():
                devices_list.append({
                    'ip_address': info.ip_address,
                    'device_id': device_id,
                    'name': info.name
                })

            config = {'devices': devices_list}
            with open(CONFIG_FILE, 'w') as f:
                json.dump(config, f, indent=2)
            logger.info(f"Saved {len(devices_list)} devices to config")
        except Exception as e:
            logger.error(f"Failed to save device config: {e}")

    async def load_devices_from_config(self, timeout: int = 5):
        """
        Load and initialize devices from config file.

        Args:
            timeout: Timeout in seconds for each device connection (default: 5)
        """
        devices_config = self._load_config()
        logger.info(f"Loading {len(devices_config)} devices from config...")

        async def load_single_device(device_config):
            """Helper to load a single device with timeout."""
            ip_address = device_config.get('ip_address')
            if not ip_address:
                return

            logger.info(f"Loading device at {ip_address}...")
            try:
                # Add timeout to prevent blocking startup for offline devices
                device_info = await asyncio.wait_for(
                    self.add_device_by_ip(ip_address, save_config=False),
                    timeout=timeout
                )
                if device_info:
                    logger.info(f"  ✓ Loaded: {device_info.name}")
                else:
                    logger.warning(f"  ✗ Failed to load device at {ip_address}")
            except asyncio.TimeoutError:
                logger.warning(f"  ✗ Timeout loading device at {ip_address} (offline or unreachable)")
            except Exception as e:
                logger.warning(f"  ✗ Error loading device at {ip_address}: {e}")

        # Load all devices in parallel for faster startup
        await asyncio.gather(*[load_single_device(config) for config in devices_config])

        logger.info(f"Finished loading devices. Total active: {len(self.devices)}")

    async def discover_devices(self, timeout: int = 10) -> List[DeviceInfo]:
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
                logger.info(f"Using discovery timeout: {timeout} seconds")

                devices = await loop.run_in_executor(
                    None,
                    lambda: discovery.DiscoverDevices(timeout=timeout)
                )

                logger.info(f"Discovered {len(devices)} devices")
                if len(devices) == 0:
                    logger.warning("No devices found. This could be due to:")
                    logger.warning("  - Windows Firewall blocking SSDP/UPnP discovery")
                    logger.warning("  - Devices on different network segment")
                    logger.warning("  - Router blocking multicast packets")
                    logger.warning("  - You can still add devices manually by IP address")

                # Update device registry
                for device in devices:
                    # Debug: Check what type of object we received
                    logger.info(f"Device type: {type(device)}")
                    logger.info(f"Device attributes: {dir(device)}")

                    # Handle different return types
                    if hasattr(device, 'config') and device.config:
                        device_id = device.config.device_id
                    elif hasattr(device, 'device_id'):
                        device_id = device.device_id
                    elif hasattr(device, 'DeviceId'):
                        device_id = device.DeviceId
                    else:
                        logger.error(f"Unknown device type: {type(device)}, value: {device}")
                        continue

                    self.devices[device_id] = device

                    # Create client for device control
                    client = SoundTouchClient(device)
                    self.clients[device_id] = client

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

        # Try to get config if available (for discovered devices)
        if hasattr(device, 'config') and device.config:
            config = device.config
            return DeviceInfo(
                device_id=config.device_id,
                name=config.name,
                ip_address=config.host,
                mac_address=getattr(config, 'mac_address', None),
                device_type=config.type,
                is_online=True
            )
        # For manually created devices, use property accessors
        elif hasattr(device, 'DeviceId'):
            return DeviceInfo(
                device_id=device.DeviceId,
                name=device.DeviceName if hasattr(device, 'DeviceName') else f"Speaker at {device.Host}",
                ip_address=device.Host,
                mac_address=device.MacAddress if hasattr(device, 'MacAddress') else None,
                device_type=device.DeviceType if hasattr(device, 'DeviceType') else "SoundTouch",
                is_online=True
            )
        else:
            # Fallback
            ip = getattr(device, 'Host', getattr(device, 'host', 'Unknown'))
            device_id = ip.replace('.', '_') if ip != 'Unknown' else 'unknown'

            return DeviceInfo(
                device_id=device_id,
                name=f"Speaker at {ip}",
                ip_address=ip,
                mac_address=None,
                device_type="Unknown",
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

    def get_client(self, device_id: str) -> Optional[SoundTouchClient]:
        """
        Get client by device ID.

        Args:
            device_id: Device ID

        Returns:
            SoundTouch client or None
        """
        return self.clients.get(device_id)

    def get_all_devices(self) -> List[DeviceInfo]:
        """
        Get all known devices.

        Returns:
            List of device information
        """
        return list(self.device_info.values())

    async def add_device_by_ip(self, ip_address: str, save_config: bool = True) -> Optional[DeviceInfo]:
        """
        Add a device by IP address.

        Args:
            ip_address: Device IP address
            save_config: Whether to save to config file (default: True)

        Returns:
            Device information or None if failed
        """
        try:
            loop = asyncio.get_event_loop()

            # Create device
            device = await loop.run_in_executor(
                None,
                lambda: SoundTouchDevice(ip_address)
            )

            # Get device ID
            if hasattr(device, 'DeviceId'):
                device_id = device.DeviceId
            else:
                device_id = ip_address.replace('.', '_')

            # Create client for device control
            client = SoundTouchClient(device)

            # Store device and client
            self.devices[device_id] = device
            self.clients[device_id] = client

            # Get device info using the updated _get_device_info method
            info = await self._get_device_info(device)
            self.device_info[device_id] = info

            logger.info(f"Manually added device: {info.name} ({device_id}) at {ip_address}")

            # Save to config file
            if save_config:
                self._save_config()

            return info

        except Exception as e:
            logger.error(f"Failed to add device at {ip_address}: {e}")
            import traceback
            logger.error(f"Traceback: {traceback.format_exc()}")

        return None

    def remove_device(self, device_id: str) -> bool:
        """
        Remove a device.

        Args:
            device_id: Device ID

        Returns:
            True if successful
        """
        try:
            if device_id in self.devices:
                del self.devices[device_id]
            if device_id in self.clients:
                del self.clients[device_id]
            if device_id in self.device_info:
                del self.device_info[device_id]

            # Save updated config
            self._save_config()

            logger.info(f"Removed device: {device_id}")
            return True
        except Exception as e:
            logger.error(f"Failed to remove device {device_id}: {e}")
            return False

    async def get_volume(self, device_id: str) -> Optional[VolumeInfo]:
        """
        Get device volume.

        Args:
            device_id: Device ID

        Returns:
            Volume information or None
        """
        client = self.clients.get(device_id)
        if not client:
            logger.error(f"No client found for device {device_id}")
            return None

        try:
            loop = asyncio.get_event_loop()

            # Use client to get volume
            logger.info(f"Getting volume for device {device_id}")
            volume = await loop.run_in_executor(None, lambda: client.GetVolume())

            logger.info(f"Volume response: {volume}")

            return VolumeInfo(
                actual=volume.Actual if hasattr(volume, 'Actual') else 0,
                muted=volume.Muted if hasattr(volume, 'Muted') else False
            )
        except Exception as e:
            logger.error(f"Failed to get volume for {device_id}: {e}")
            import traceback
            logger.error(f"Traceback: {traceback.format_exc()}")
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
        client = self.clients.get(device_id)
        if not client:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: client.SetVolumeLevel(volume))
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
        client = self.clients.get(device_id)
        if not client:
            logger.error(f"No client found for device {device_id}")
            return None

        try:
            loop = asyncio.get_event_loop()

            # Use client to get now playing status
            now_playing = await loop.run_in_executor(None, lambda: client.GetNowPlayingStatus())

            return NowPlayingInfo(
                source=getattr(now_playing, 'Source', None),
                track=getattr(now_playing, 'Track', None),
                artist=getattr(now_playing, 'Artist', None),
                album=getattr(now_playing, 'Album', None),
                station_name=getattr(now_playing, 'StationName', None),
                art_url=getattr(now_playing, 'ArtUrl', None),
                play_status=getattr(now_playing, 'PlayStatus', None)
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
        client = self.clients.get(device_id)
        if not client:
            logger.error(f"No client found for device {device_id}")
            return []

        try:
            loop = asyncio.get_event_loop()
            presets = await loop.run_in_executor(None, lambda: client.GetPresetList())

            preset_list = []
            for preset in presets:
                preset_list.append(PresetInfo(
                    preset_id=preset.PresetId if hasattr(preset, 'PresetId') else preset.preset_id,
                    name=preset.Name if hasattr(preset, 'Name') else getattr(preset, 'name', None),
                    source=preset.Source if hasattr(preset, 'Source') else getattr(preset, 'source', None),
                    is_available=True
                ))

            return preset_list
        except Exception as e:
            logger.error(f"Failed to get presets for {device_id}: {e}")
            import traceback
            logger.error(f"Traceback: {traceback.format_exc()}")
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
        client = self.clients.get(device_id)
        if not client:
            logger.error(f"No client found for device {device_id}")
            return False

        try:
            loop = asyncio.get_event_loop()
            # Use convenience methods SelectPreset1() through SelectPreset6()
            preset_methods = {
                1: client.SelectPreset1,
                2: client.SelectPreset2,
                3: client.SelectPreset3,
                4: client.SelectPreset4,
                5: client.SelectPreset5,
                6: client.SelectPreset6,
            }

            if preset_id not in preset_methods:
                logger.error(f"Invalid preset ID {preset_id}. Must be 1-6.")
                return False

            await loop.run_in_executor(None, preset_methods[preset_id])
            logger.info(f"Playing preset {preset_id} on {device_id}")
            return True
        except Exception as e:
            logger.error(f"Failed to play preset {preset_id} on {device_id}: {e}")
            import traceback
            logger.error(f"Traceback: {traceback.format_exc()}")
            return False

    async def get_sources(self, device_id: str) -> List[SourceInfo]:
        """
        Get available sources.

        Args:
            device_id: Device ID

        Returns:
            List of sources
        """
        client = self.clients.get(device_id)
        if not client:
            logger.error(f"No client found for device {device_id}")
            return []

        try:
            loop = asyncio.get_event_loop()
            sources = await loop.run_in_executor(None, lambda: client.GetSourceList())

            source_list = []
            for source in sources:
                source_list.append(SourceInfo(
                    source=source.Source if hasattr(source, 'Source') else source.source,
                    source_account=source.SourceAccount if hasattr(source, 'SourceAccount') else getattr(source, 'source_account', None),
                    status=source.Status if hasattr(source, 'Status') else getattr(source, 'status', None),
                    is_local=source.IsLocal if hasattr(source, 'IsLocal') else getattr(source, 'is_local', True)
                ))

            return source_list
        except Exception as e:
            logger.error(f"Failed to get sources for {device_id}: {e}")
            import traceback
            logger.error(f"Traceback: {traceback.format_exc()}")
            return []

    async def power_toggle(self, device_id: str) -> bool:
        """
        Toggle device power.

        Args:
            device_id: Device ID

        Returns:
            True if successful
        """
        client = self.clients.get(device_id)
        if not client:
            logger.error(f"No client found for device {device_id}")
            logger.error(f"Available clients: {list(self.clients.keys())}")
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: client.Power())
            logger.info(f"Toggled power for {device_id}")
            return True
        except Exception as e:
            logger.error(f"Failed to toggle power for {device_id}: {e}")
            import traceback
            logger.error(f"Traceback: {traceback.format_exc()}")
            return False

    async def play(self, device_id: str) -> bool:
        """Play."""
        client = self.clients.get(device_id)
        if not client:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: client.MediaPlay())
            return True
        except Exception as e:
            logger.error(f"Failed to play on {device_id}: {e}")
            return False

    async def pause(self, device_id: str) -> bool:
        """Pause."""
        client = self.clients.get(device_id)
        if not client:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: client.MediaPause())
            return True
        except Exception as e:
            logger.error(f"Failed to pause on {device_id}: {e}")
            return False

    async def stop(self, device_id: str) -> bool:
        """Stop."""
        client = self.clients.get(device_id)
        if not client:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: client.MediaStop())
            return True
        except Exception as e:
            logger.error(f"Failed to stop on {device_id}: {e}")
            return False

    async def next_track(self, device_id: str) -> bool:
        """Next track."""
        client = self.clients.get(device_id)
        if not client:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: client.MediaNextTrack())
            return True
        except Exception as e:
            logger.error(f"Failed to skip to next track on {device_id}: {e}")
            return False

    async def previous_track(self, device_id: str) -> bool:
        """Previous track."""
        client = self.clients.get(device_id)
        if not client:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: client.MediaPreviousTrack())
            return True
        except Exception as e:
            logger.error(f"Failed to go to previous track on {device_id}: {e}")
            return False

    async def mute(self, device_id: str) -> bool:
        """Toggle mute."""
        client = self.clients.get(device_id)
        if not client:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: client.Mute())
            return True
        except Exception as e:
            logger.error(f"Failed to mute {device_id}: {e}")
            return False


# Global device manager instance
device_manager = DeviceManager()
