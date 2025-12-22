"""Pydantic models for SoundTouch Controller API."""
from typing import Optional, List
from pydantic import BaseModel, Field


class DeviceInfo(BaseModel):
    """Basic device information."""
    device_id: str
    name: str
    ip_address: str
    mac_address: Optional[str] = None
    device_type: Optional[str] = None
    is_online: bool = True


class VolumeInfo(BaseModel):
    """Volume information."""
    actual: int = Field(..., ge=0, le=100)
    muted: bool = False


class VolumeSet(BaseModel):
    """Volume setting request."""
    volume: int = Field(..., ge=0, le=100)


class NowPlayingInfo(BaseModel):
    """Current playback information."""
    source: Optional[str] = None
    track: Optional[str] = None
    artist: Optional[str] = None
    album: Optional[str] = None
    station_name: Optional[str] = None
    art_url: Optional[str] = None
    play_status: Optional[str] = None  # PLAY, PAUSE, STOP


class PresetInfo(BaseModel):
    """Preset information."""
    preset_id: int = Field(..., ge=1, le=6)
    name: Optional[str] = None
    source: Optional[str] = None
    is_available: bool = True


class SourceInfo(BaseModel):
    """Source information."""
    source: str
    source_account: Optional[str] = None
    status: Optional[str] = None
    is_local: bool = True


class SourceSelect(BaseModel):
    """Source selection request."""
    source: str
    source_account: Optional[str] = None


class ZoneInfo(BaseModel):
    """Zone information."""
    zone_id: str
    master_id: str
    slave_ids: List[str] = []


class ZoneCreate(BaseModel):
    """Zone creation request."""
    master_id: str
    slave_ids: List[str]


class ZoneModify(BaseModel):
    """Zone modification request."""
    device_id: str


class PowerState(BaseModel):
    """Power state."""
    powered_on: bool


class WebSocketMessage(BaseModel):
    """WebSocket message format."""
    event_type: str
    device_id: str
    data: dict


class RadioStationInfo(BaseModel):
    """Radio station information."""
    station_id: str
    name: str
    source: str  # e.g., "TUNEIN", "IHEART", "PANDORA"
    description: Optional[str] = None
    image_url: Optional[str] = None
    content_item: Optional[dict] = None  # Store raw ContentItem data for playback
