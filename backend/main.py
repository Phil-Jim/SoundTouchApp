"""FastAPI main application for SoundTouch Controller."""
import logging
import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import os

from config import settings
from models import (
    DeviceInfo, VolumeInfo, VolumeSet, NowPlayingInfo,
    PresetInfo, SourceInfo, SourceSelect, ZoneInfo,
    ZoneCreate, ZoneModify, PowerState, RadioStationInfo
)
from device_manager import device_manager
from zone_manager import zone_manager
from websocket_handler import connection_manager
import spotify_manager as spotify_module
from spotify_manager import initialize_spotify

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager."""
    # Startup
    logger.info("Starting SoundTouch Controller API...")

    # Initialize Spotify
    if settings.SPOTIFY_CLIENT_ID and settings.SPOTIFY_CLIENT_SECRET:
        logger.info("Initializing Spotify API...")
        initialize_spotify(settings.SPOTIFY_CLIENT_ID, settings.SPOTIFY_CLIENT_SECRET)
    else:
        logger.warning("Spotify API credentials not configured")

    # Load persisted devices first
    logger.info("Loading persisted devices...")
    persisted = await device_manager.load_persisted_devices()
    logger.info(f"Loaded {len(persisted)} persisted devices")

    # Then discover new devices
    logger.info("Discovering devices...")
    await device_manager.discover_devices(timeout=settings.DISCOVERY_TIMEOUT)
    logger.info(f"Found {len(device_manager.get_all_devices())} devices total")

    yield

    # Shutdown
    logger.info("Shutting down SoundTouch Controller API...")


app = FastAPI(
    title="SoundTouch Controller API",
    description="Control Bose SoundTouch speakers with multiroom support",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ===== Device Management Endpoints =====

@app.get("/api/devices", response_model=list[DeviceInfo])
async def list_devices():
    """List all discovered SoundTouch devices."""
    devices = device_manager.get_all_devices()

    # Update power status for each device
    for device in devices:
        try:
            client = device_manager.get_client(device.device_id)
            if client:
                loop = asyncio.get_event_loop()
                now_playing = await loop.run_in_executor(
                    None,
                    lambda c=client: c.GetNowPlayingStatus()
                )
                # Update is_online based on whether device is in standby
                if now_playing and hasattr(now_playing, 'Source'):
                    old_status = device.is_online
                    device.is_online = now_playing.Source != 'STANDBY'
                    logger.info(f"{device.name}: Source={now_playing.Source}, is_online={device.is_online} (was {old_status})")
                else:
                    logger.warning(f"{device.name}: now_playing has no Source attribute")
        except Exception as e:
            # If we can't get status, keep current state
            logger.error(f"{device.name}: Failed to get power status: {e}")
            pass

    return devices


@app.get("/api/devices/discover", response_model=list[DeviceInfo])
async def discover_devices():
    """Trigger device discovery scan."""
    return await device_manager.discover_devices(timeout=settings.DISCOVERY_TIMEOUT)


@app.post("/api/devices/add")
async def add_device(ip_address: str):
    """Add a device by IP address."""
    device_info = await device_manager.add_device_by_ip(ip_address)
    if not device_info:
        raise HTTPException(status_code=400, detail="Failed to add device")
    return device_info


@app.get("/api/devices/{device_id}/info", response_model=DeviceInfo)
async def get_device_info(device_id: str):
    """Get device details."""
    devices = device_manager.get_all_devices()
    device_info = next((d for d in devices if d.device_id == device_id), None)

    if not device_info:
        raise HTTPException(status_code=404, detail="Device not found")

    return device_info


# ===== Playback Control Endpoints =====

@app.post("/api/devices/{device_id}/power")
async def power_toggle(device_id: str):
    """Toggle power on/off."""
    success = await device_manager.power_toggle(device_id)
    if not success:
        raise HTTPException(status_code=400, detail="Failed to toggle power")
    return {"status": "success", "action": "power_toggled"}


@app.post("/api/devices/{device_id}/play")
async def play(device_id: str):
    """Play."""
    success = await device_manager.play(device_id)
    if not success:
        raise HTTPException(status_code=400, detail="Failed to play")
    return {"status": "success", "action": "play"}


@app.post("/api/devices/{device_id}/pause")
async def pause(device_id: str):
    """Pause."""
    success = await device_manager.pause(device_id)
    if not success:
        raise HTTPException(status_code=400, detail="Failed to pause")
    return {"status": "success", "action": "pause"}


@app.post("/api/devices/{device_id}/stop")
async def stop(device_id: str):
    """Stop."""
    success = await device_manager.stop(device_id)
    if not success:
        raise HTTPException(status_code=400, detail="Failed to stop")
    return {"status": "success", "action": "stop"}


@app.post("/api/devices/{device_id}/next")
async def next_track(device_id: str):
    """Next track."""
    success = await device_manager.next_track(device_id)
    if not success:
        raise HTTPException(status_code=400, detail="Failed to skip track")
    return {"status": "success", "action": "next_track"}


@app.post("/api/devices/{device_id}/previous")
async def previous_track(device_id: str):
    """Previous track."""
    success = await device_manager.previous_track(device_id)
    if not success:
        raise HTTPException(status_code=400, detail="Failed to go to previous track")
    return {"status": "success", "action": "previous_track"}


# ===== Volume Endpoints =====

@app.get("/api/devices/{device_id}/volume", response_model=VolumeInfo)
async def get_volume(device_id: str):
    """Get current volume."""
    volume = await device_manager.get_volume(device_id)
    if not volume:
        raise HTTPException(status_code=404, detail="Failed to get volume")
    return volume


@app.post("/api/devices/{device_id}/volume")
async def set_volume(device_id: str, volume_data: VolumeSet):
    """Set volume (0-100)."""
    success = await device_manager.set_volume(device_id, volume_data.volume)
    if not success:
        raise HTTPException(status_code=400, detail="Failed to set volume")
    return {"status": "success", "volume": volume_data.volume}


@app.post("/api/devices/{device_id}/mute")
async def mute(device_id: str):
    """Toggle mute."""
    success = await device_manager.mute(device_id)
    if not success:
        raise HTTPException(status_code=400, detail="Failed to toggle mute")
    return {"status": "success", "action": "mute_toggled"}


# ===== Now Playing Endpoint =====

@app.get("/api/devices/{device_id}/now-playing", response_model=NowPlayingInfo)
async def get_now_playing(device_id: str):
    """Get current playback info."""
    now_playing = await device_manager.get_now_playing(device_id)
    if not now_playing:
        raise HTTPException(status_code=404, detail="Failed to get now playing info")
    return now_playing


# ===== Preset Endpoints =====

@app.get("/api/devices/{device_id}/presets", response_model=list[PresetInfo])
async def get_presets(device_id: str):
    """List presets (1-6)."""
    return await device_manager.get_presets(device_id)


@app.post("/api/devices/{device_id}/presets/{preset_id}/play")
async def play_preset(device_id: str, preset_id: int):
    """Play a preset."""
    if preset_id < 1 or preset_id > 6:
        raise HTTPException(status_code=400, detail="Preset ID must be between 1 and 6")

    success = await device_manager.play_preset(device_id, preset_id)
    if not success:
        raise HTTPException(status_code=400, detail="Failed to play preset")

    return {"status": "success", "preset_id": preset_id}


@app.post("/api/devices/{device_id}/presets/{preset_id}/store")
async def store_preset(device_id: str, preset_id: int):
    """Store current as preset."""
    if preset_id < 1 or preset_id > 6:
        raise HTTPException(status_code=400, detail="Preset ID must be between 1 and 6")

    # Note: Storing presets requires playing content first, then saving it
    # This is typically done through the speaker's physical buttons
    # API support for storing may be limited
    raise HTTPException(
        status_code=501,
        detail="Storing presets via API is not fully supported. Use speaker buttons."
    )


# ===== Source Endpoints =====

@app.get("/api/devices/{device_id}/sources", response_model=list[SourceInfo])
async def get_sources(device_id: str):
    """List available sources."""
    return await device_manager.get_sources(device_id)


@app.post("/api/devices/{device_id}/sources/select")
async def select_source(device_id: str, source_data: SourceSelect):
    """Select a source (AUX, BLUETOOTH, SPOTIFY, etc.)."""
    device = device_manager.get_device(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")

    success = await device_manager.select_source(
        device_id,
        source_data.source,
        source_data.source_account
    )

    if not success:
        raise HTTPException(status_code=400, detail="Failed to select source")

    return {"status": "success", "source": source_data.source}


# ===== Radio Endpoints =====

@app.get("/api/tunein/search")
async def search_tunein(query: str):
    """Search TuneIn for radio stations."""
    if not query or len(query.strip()) < 2:
        raise HTTPException(status_code=400, detail="Query must be at least 2 characters")

    results = await device_manager.search_tunein(query)
    return results


@app.post("/api/devices/{device_id}/tunein/play")
async def play_tunein_station(device_id: str, station_data: dict):
    """Play a TuneIn station."""
    device = device_manager.get_device(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")

    guide_id = station_data.get("guide_id")
    station_name = station_data.get("name", "Unknown Station")

    if not guide_id:
        raise HTTPException(status_code=400, detail="Missing guide_id")

    success = await device_manager.play_tunein_station(device_id, guide_id, station_name)
    if not success:
        raise HTTPException(status_code=400, detail="Failed to play station")

    return {"status": "success", "station": station_name}


# ===== Spotify Endpoints =====

@app.get("/api/spotify/search/tracks")
async def search_spotify_tracks(query: str, limit: int = 20):
    """Search Spotify for tracks."""
    if not spotify_module.spotify_manager or not spotify_module.spotify_manager.is_configured():
        raise HTTPException(
            status_code=503,
            detail="Spotify API not configured. Please set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET."
        )

    if not query or len(query.strip()) < 2:
        raise HTTPException(status_code=400, detail="Query must be at least 2 characters")

    results = await spotify_module.spotify_manager.search_tracks(query, limit)
    return results


@app.get("/api/spotify/search/albums")
async def search_spotify_albums(query: str, limit: int = 20):
    """Search Spotify for albums."""
    if not spotify_module.spotify_manager or not spotify_module.spotify_manager.is_configured():
        raise HTTPException(
            status_code=503,
            detail="Spotify API not configured. Please set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET."
        )

    if not query or len(query.strip()) < 2:
        raise HTTPException(status_code=400, detail="Query must be at least 2 characters")

    results = await spotify_module.spotify_manager.search_albums(query, limit)
    return results


@app.get("/api/spotify/search/playlists")
async def search_spotify_playlists(query: str, limit: int = 20):
    """Search Spotify for playlists."""
    if not spotify_module.spotify_manager or not spotify_module.spotify_manager.is_configured():
        raise HTTPException(
            status_code=503,
            detail="Spotify API not configured. Please set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET."
        )

    if not query or len(query.strip()) < 2:
        raise HTTPException(status_code=400, detail="Query must be at least 2 characters")

    results = await spotify_module.spotify_manager.search_playlists(query, limit)
    return results


@app.get("/api/devices/{device_id}/spotify/user-id")
async def get_spotify_user_id(device_id: str):
    """Get available Spotify user IDs from the device's sources."""
    device = device_manager.get_device(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")

    try:
        sources = await device_manager.get_sources(device_id)

        # Find all Spotify sources
        spotify_sources = [
            s for s in sources
            if s.source and s.source.upper() == "SPOTIFY" and s.source_account
        ]

        if not spotify_sources:
            raise HTTPException(
                status_code=404,
                detail="No Spotify accounts found. Please link Spotify to your speaker using the SoundTouch app first."
            )

        # Return the first Spotify account (or all of them)
        if len(spotify_sources) == 1:
            return {
                "spotify_user_id": spotify_sources[0].source_account,
                "count": 1
            }
        else:
            return {
                "spotify_user_id": spotify_sources[0].source_account,
                "count": len(spotify_sources),
                "all_accounts": [s.source_account for s in spotify_sources]
            }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get Spotify user ID: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to get Spotify user ID: {str(e)}"
        )


@app.post("/api/devices/{device_id}/spotify/play")
async def play_spotify(device_id: str, spotify_data: dict):
    """Play Spotify content on a device."""
    device = device_manager.get_device(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")

    spotify_uri = spotify_data.get("uri")
    spotify_user_id = spotify_data.get("user_id") or settings.SPOTIFY_USER_ID

    if not spotify_user_id:
        raise HTTPException(
            status_code=400,
            detail="Spotify user ID required. Please enter your Spotify user ID in settings."
        )

    if not spotify_uri:
        raise HTTPException(status_code=400, detail="Missing Spotify URI")

    success = await device_manager.play_spotify(device_id, spotify_uri, spotify_user_id)
    if not success:
        raise HTTPException(status_code=400, detail="Failed to play Spotify content")

    return {"status": "success", "uri": spotify_uri}


# ===== Multiroom Zone Endpoints =====

@app.get("/api/zones", response_model=list[ZoneInfo])
async def list_zones():
    """List all active zones."""
    return zone_manager.get_all_zones()


@app.post("/api/zones/create", response_model=ZoneInfo)
async def create_zone(zone_data: ZoneCreate):
    """Create zone with master and slaves."""
    zone_info = await zone_manager.create_zone(zone_data.master_id, zone_data.slave_ids)
    if not zone_info:
        raise HTTPException(status_code=400, detail="Failed to create zone")
    return zone_info


@app.post("/api/zones/{zone_id}/add")
async def add_to_zone(zone_id: str, modify_data: ZoneModify):
    """Add slave to zone."""
    success = await zone_manager.add_to_zone(zone_id, modify_data.device_id)
    if not success:
        raise HTTPException(status_code=400, detail="Failed to add device to zone")
    return {"status": "success", "zone_id": zone_id, "device_id": modify_data.device_id}


@app.post("/api/zones/{zone_id}/remove")
async def remove_from_zone(zone_id: str, modify_data: ZoneModify):
    """Remove slave from zone."""
    success = await zone_manager.remove_from_zone(zone_id, modify_data.device_id)
    if not success:
        raise HTTPException(status_code=400, detail="Failed to remove device from zone")
    return {"status": "success", "zone_id": zone_id, "device_id": modify_data.device_id}


@app.delete("/api/zones/{zone_id}")
async def dissolve_zone(zone_id: str):
    """Dissolve zone."""
    success = await zone_manager.dissolve_zone(zone_id)
    if not success:
        raise HTTPException(status_code=400, detail="Failed to dissolve zone")
    return {"status": "success", "zone_id": zone_id, "action": "dissolved"}


@app.get("/api/devices/{device_id}/zone", response_model=ZoneInfo | None)
async def get_device_zone(device_id: str):
    """Get the zone a device belongs to."""
    return await zone_manager.get_device_zone(device_id)


# ===== WebSocket Endpoint =====

@app.websocket("/ws/events")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time device status updates."""
    await connection_manager.connect(websocket)

    try:
        # Keep connection alive and handle incoming messages
        while True:
            # Wait for messages from client (like ping/pong)
            data = await websocket.receive_text()

            # Echo back or handle specific commands
            if data == "ping":
                await websocket.send_text("pong")

    except WebSocketDisconnect:
        await connection_manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        await connection_manager.disconnect(websocket)


# ===== Static Files and Frontend =====

# Mount frontend static files if they exist
frontend_build_path = os.path.join(os.path.dirname(__file__), "../frontend/build")
if os.path.exists(frontend_build_path):
    app.mount("/static", StaticFiles(directory=frontend_build_path + "/static"), name="static")

    @app.get("/")
    async def serve_frontend():
        """Serve React frontend."""
        return FileResponse(os.path.join(frontend_build_path, "index.html"))


# ===== Health Check =====

@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "devices": len(device_manager.get_all_devices()),
        "zones": len(zone_manager.get_all_zones()),
        "websocket_connections": len(connection_manager.active_connections)
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=True,
        log_level="info"
    )
