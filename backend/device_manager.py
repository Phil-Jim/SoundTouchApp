"""Device discovery and management for SoundTouch speakers."""
import asyncio
import json
import logging
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Dict, Optional, List, Any
import aiohttp
from bosesoundtouchapi import SoundTouchDevice, SoundTouchClient
from bosesoundtouchapi.soundtouchdiscovery import SoundTouchDiscovery
from bosesoundtouchapi.soundtouchkeys import SoundTouchKeys
from bosesoundtouchapi.soundtouchsources import SoundTouchSources
from bosesoundtouchapi.models import KeyStates
from bosesoundtouchapi.models.contentitem import ContentItem
from models import DeviceInfo, VolumeInfo, NowPlayingInfo, PresetInfo, SourceInfo

logger = logging.getLogger(__name__)

# Persistence file path
DEVICES_FILE = Path(__file__).parent / "devices.json"


class DeviceManager:
    """Manages SoundTouch device discovery and connections."""

    def __init__(self):
        """Initialize device manager."""
        self.devices: Dict[str, SoundTouchDevice] = {}
        self.clients: Dict[str, SoundTouchClient] = {}
        self.device_info: Dict[str, DeviceInfo] = {}
        self._discovery_lock = asyncio.Lock()
        self._load_persisted_devices()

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
                    self.clients[device_id] = SoundTouchClient(device)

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

            # Get device info using PascalCase properties directly from device
            device_id = device.DeviceId if hasattr(device, 'DeviceId') else None
            device_name = device.DeviceName if hasattr(device, 'DeviceName') else f'Speaker at {ip_address}'
            device_type = device.DeviceType if hasattr(device, 'DeviceType') else 'SoundTouch'
            mac_address = device.MacAddress if hasattr(device, 'MacAddress') else None

            logger.info(f"Device ID: {device_id}, Name: {device_name}, Type: {device_type}")

            if device_id:
                self.devices[device_id] = device
                self.clients[device_id] = SoundTouchClient(device)

                # Check if device is actually powered on (not in standby)
                is_powered_on = True
                try:
                    now_playing = self.clients[device_id].GetNowPlayingStatus()
                    # Device is in standby if source is STANDBY
                    if now_playing and hasattr(now_playing, 'Source'):
                        is_powered_on = now_playing.Source != 'STANDBY'
                except Exception:
                    # If we can't get status, assume it's on
                    pass

                info = DeviceInfo(
                    device_id=device_id,
                    name=device_name,
                    ip_address=ip_address,
                    mac_address=mac_address,
                    device_type=device_type,
                    is_online=is_powered_on
                )
                self.device_info[device_id] = info

                logger.info(f"Manually added device: {info.name} ({device_id})")

                # Save to persistence file
                self._save_persisted_devices()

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
        client = self.get_client(device_id)
        if not client:
            return None

        try:
            loop = asyncio.get_event_loop()
            volume = await loop.run_in_executor(None, lambda: client.GetVolume())

            return VolumeInfo(
                actual=volume.Actual if hasattr(volume, 'Actual') else 0,
                muted=volume.IsMuted if hasattr(volume, 'IsMuted') else False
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
        client = self.get_client(device_id)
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
        client = self.get_client(device_id)
        if not client:
            return None

        try:
            loop = asyncio.get_event_loop()
            now_playing = await loop.run_in_executor(None, lambda: client.GetNowPlayingStatus())

            return NowPlayingInfo(
                source=now_playing.Source if hasattr(now_playing, 'Source') else None,
                track=now_playing.Track if hasattr(now_playing, 'Track') else None,
                artist=now_playing.Artist if hasattr(now_playing, 'Artist') else None,
                album=now_playing.Album if hasattr(now_playing, 'Album') else None,
                station_name=now_playing.StationName if hasattr(now_playing, 'StationName') else None,
                art_url=now_playing.ArtUrl if hasattr(now_playing, 'ArtUrl') else None,
                play_status=now_playing.PlayStatus if hasattr(now_playing, 'PlayStatus') else None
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
        client = self.get_client(device_id)
        if not client:
            return []

        try:
            loop = asyncio.get_event_loop()
            preset_list_obj = await loop.run_in_executor(None, lambda: client.GetPresetList())

            preset_list = []
            if hasattr(preset_list_obj, 'Presets'):
                for preset in preset_list_obj.Presets:
                    preset_list.append(PresetInfo(
                        preset_id=preset.PresetId if hasattr(preset, 'PresetId') else 0,
                        name=preset.Name if hasattr(preset, 'Name') else None,
                        source=preset.Source if hasattr(preset, 'Source') else None,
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
        client = self.get_client(device_id)
        if not client:
            return False

        try:
            loop = asyncio.get_event_loop()

            # Use the numbered preset methods (SelectPreset1, SelectPreset2, etc.)
            preset_methods = {
                1: client.SelectPreset1,
                2: client.SelectPreset2,
                3: client.SelectPreset3,
                4: client.SelectPreset4,
                5: client.SelectPreset5,
                6: client.SelectPreset6,
            }

            if preset_id not in preset_methods:
                logger.error(f"Invalid preset ID: {preset_id}. Must be 1-6.")
                return False

            await loop.run_in_executor(None, preset_methods[preset_id])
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
        client = self.get_client(device_id)
        if not client:
            return []

        try:
            loop = asyncio.get_event_loop()
            source_list_obj = await loop.run_in_executor(None, lambda: client.GetSourceList())

            source_list = []
            if hasattr(source_list_obj, 'SourceItems'):
                for source in source_list_obj.SourceItems:
                    source_list.append(SourceInfo(
                        source=source.Source if hasattr(source, 'Source') else None,
                        source_account=source.SourceAccount if hasattr(source, 'SourceAccount') else None,
                        status=source.Status if hasattr(source, 'Status') else None,
                        is_local=source.IsLocal if hasattr(source, 'IsLocal') else True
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
        client = self.get_client(device_id)
        if not client:
            return False

        try:
            loop = asyncio.get_event_loop()
            # Use Action method to simulate pressing the POWER key (both press and release)
            await loop.run_in_executor(None, lambda: client.Action(SoundTouchKeys.POWER, KeyStates.Both))
            logger.info(f"Toggled power for {device_id}")
            return True
        except Exception as e:
            logger.error(f"Failed to toggle power for {device_id}: {e}")
            return False

    async def play(self, device_id: str) -> bool:
        """Play."""
        client = self.get_client(device_id)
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
        client = self.get_client(device_id)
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
        client = self.get_client(device_id)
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
        client = self.get_client(device_id)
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
        client = self.get_client(device_id)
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
        client = self.get_client(device_id)
        if not client:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: client.Mute())
            return True
        except Exception as e:
            logger.error(f"Failed to mute {device_id}: {e}")
            return False

    async def select_source(self, device_id: str, source: str, source_account: Optional[str] = None) -> bool:
        """
        Select a source on the device.

        Args:
            device_id: Device ID
            source: Source name (e.g., "AUX", "BLUETOOTH", "SPOTIFY", "PRODUCT")
            source_account: Optional source account

        Returns:
            True if successful
        """
        client = self.get_client(device_id)
        if not client:
            return False

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(None, lambda: client.SelectSource(source.upper(), source_account))
            logger.info(f"Selected source {source} for {device_id}")
            return True

        except Exception as e:
            logger.error(f"Failed to select source {source} for {device_id}: {e}", exc_info=True)
            return False

    async def search_radio_stations(self, device_id: str, query: str, source: str = "TUNEIN") -> List[Dict]:
        """
        Search for radio stations.

        Note: Complex navigation required - not fully implemented yet.
        Use source selection to play TUNEIN/radio sources instead.

        Args:
            device_id: Device ID
            query: Search query
            source: Source name (default: TUNEIN)

        Returns:
            Empty list (not implemented)
        """
        logger.info(f"Radio search not fully implemented - use source selection for {source}")
        return []

    async def play_radio_station(self, device_id: str, station_data: Dict) -> bool:
        """
        Play a radio station.

        Args:
            device_id: Device ID
            station_data: Station data including content_item

        Returns:
            True if successful
        """
        client = self.get_client(device_id)
        if not client:
            return False

        try:
            loop = asyncio.get_event_loop()

            # Try to play using select_source with the station source
            source = station_data.get("source", "TUNEIN")
            # Use select_source to switch to the radio source
            await loop.run_in_executor(None, lambda: client.SelectSource(source, None))
            logger.info(f"Playing radio station on {device_id}: {station_data.get('name')}")
            return True

        except Exception as e:
            logger.error(f"Failed to play radio station for {device_id}: {e}", exc_info=True)
            return False

    async def play_spotify(self, device_id: str, spotify_uri: str, spotify_user_id: str) -> bool:
        """
        Play Spotify content on the device.

        Args:
            device_id: Device ID
            spotify_uri: Spotify URI (track, album, or playlist)
            spotify_user_id: Spotify user ID

        Returns:
            True if successful
        """
        client = self.get_client(device_id)
        if not client:
            return False

        try:
            # Create ContentItem for Spotify
            content_item = ContentItem(
                source=SoundTouchSources.SPOTIFY,
                location=spotify_uri,
                sourceAccount=spotify_user_id
            )

            loop = asyncio.get_event_loop()
            await loop.run_in_executor(
                None,
                lambda: client.PlayContentItem(content_item)
            )
            logger.info(f"Playing Spotify URI {spotify_uri} on {device_id}")
            return True
        except Exception as e:
            logger.error(f"Failed to play Spotify on {device_id}: {e}", exc_info=True)
            return False

    async def search_tunein(self, query: str) -> List[Dict]:
        """
        Search TuneIn for radio stations.

        Args:
            query: Search query string

        Returns:
            List of station results
        """
        try:
            url = f"http://opml.radiotime.com/Search.ashx?query={query}"

            async with aiohttp.ClientSession() as session:
                async with session.get(url) as response:
                    if response.status != 200:
                        logger.error(f"TuneIn search failed with status {response.status}")
                        return []

                    xml_content = await response.text()

            # Parse OPML XML
            root = ET.fromstring(xml_content)
            results = []

            for outline in root.findall('.//outline'):
                outline_type = outline.get('type', '')

                # Only include audio stations (not links or text)
                if outline_type == 'audio':
                    guide_id = outline.get('guide_id', '')
                    results.append({
                        'guide_id': guide_id,
                        'name': outline.get('text', ''),
                        'image': outline.get('image', ''),
                        'bitrate': outline.get('bitrate', ''),
                        'reliability': outline.get('reliability', ''),
                        'subtext': outline.get('subtext', ''),
                    })

            logger.info(f"Found {len(results)} TuneIn stations for query: {query}")
            return results

        except Exception as e:
            logger.error(f"Failed to search TuneIn: {e}", exc_info=True)
            return []

    async def play_tunein_station(self, device_id: str, guide_id: str, station_name: str) -> bool:
        """
        Play a TuneIn station on the device.

        Args:
            device_id: Device ID
            guide_id: TuneIn guide ID (e.g., 's12345')
            station_name: Station name for logging

        Returns:
            True if successful
        """
        client = self.get_client(device_id)
        if not client:
            return False

        try:
            # Get the M3U file from TuneIn to get the stream URL
            url = f"http://opml.radiotime.com/Tune.ashx?id={guide_id}"

            async with aiohttp.ClientSession() as session:
                async with session.get(url) as response:
                    if response.status != 200:
                        logger.error(f"Failed to get TuneIn stream URL: status {response.status}")
                        return False

                    m3u_content = await response.text()

            # Parse M3U to get stream URL
            stream_url = None
            for line in m3u_content.strip().split('\n'):
                line = line.strip()
                # Skip empty lines and comments
                if not line or line.startswith('#'):
                    continue
                # Check if it's a valid URL
                if line.startswith('http://') or line.startswith('https://'):
                    stream_url = line
                    break

            if not stream_url:
                logger.error(f"No stream URL found in M3U file. Content: {m3u_content[:200]}")
                return False

            logger.info(f"Got stream URL for {station_name}: {stream_url}")

            # Use PlayUrl method which is designed for streaming URLs
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(
                None,
                lambda: client.PlayUrl(
                    url=stream_url,
                    artist=station_name,
                    album='TuneIn Radio',
                    track=station_name
                )
            )
            logger.info(f"Playing TuneIn station: {station_name}")
            return True

        except Exception as e:
            logger.error(f"Failed to play TuneIn station {station_name}: {e}", exc_info=True)
            return False

    def _load_persisted_devices(self):
        """Load persisted devices from JSON file."""
        if not DEVICES_FILE.exists():
            logger.info("No persisted devices file found")
            return

        try:
            with open(DEVICES_FILE, 'r') as f:
                data = json.load(f)
                logger.info(f"Loaded {len(data)} persisted devices")

                # Reconnect to persisted devices
                for device_data in data:
                    ip_address = device_data.get('ip_address')
                    if ip_address:
                        # Schedule device reconnection (will be done asynchronously)
                        logger.info(f"Will reconnect to persisted device at {ip_address}")

        except Exception as e:
            logger.error(f"Failed to load persisted devices: {e}")

    def _save_persisted_devices(self):
        """Save manually added devices to JSON file."""
        try:
            # Only save devices with IP addresses (manually added ones)
            devices_to_save = []
            for device_id, info in self.device_info.items():
                if info.ip_address:
                    devices_to_save.append({
                        'device_id': info.device_id,
                        'name': info.name,
                        'ip_address': info.ip_address,
                        'mac_address': info.mac_address,
                        'device_type': info.device_type
                    })

            with open(DEVICES_FILE, 'w') as f:
                json.dump(devices_to_save, f, indent=2)

            logger.info(f"Saved {len(devices_to_save)} devices to {DEVICES_FILE}")

        except Exception as e:
            logger.error(f"Failed to save persisted devices: {e}")

    async def load_persisted_devices(self):
        """Asynchronously load and reconnect to persisted devices."""
        if not DEVICES_FILE.exists():
            return []

        try:
            with open(DEVICES_FILE, 'r') as f:
                data = json.load(f)

            loaded_devices = []
            for device_data in data:
                ip_address = device_data.get('ip_address')
                if ip_address:
                    logger.info(f"Reconnecting to persisted device at {ip_address}")
                    device_info = await self.add_device_by_ip(ip_address)
                    if device_info:
                        loaded_devices.append(device_info)

            return loaded_devices

        except Exception as e:
            logger.error(f"Failed to load persisted devices: {e}")
            return []


# Global device manager instance
device_manager = DeviceManager()
