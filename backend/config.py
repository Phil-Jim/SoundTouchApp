"""Configuration settings for SoundTouch Controller backend."""
import os
from typing import Optional

try:
    from pydantic_settings import BaseSettings
except ImportError:
    from pydantic import BaseSettings


class Settings(BaseSettings):
    """Application settings."""

    # Server settings
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # CORS settings
    CORS_ORIGINS: list[str] = ["*"]

    # Device discovery settings
    DISCOVERY_TIMEOUT: int = 5  # seconds
    DEVICE_REFRESH_INTERVAL: int = 60  # seconds

    # WebSocket settings
    WS_HEARTBEAT_INTERVAL: int = 30  # seconds

    # Spotify settings
    SPOTIFY_CLIENT_ID: Optional[str] = None
    SPOTIFY_CLIENT_SECRET: Optional[str] = None
    SPOTIFY_USER_ID: Optional[str] = None

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
