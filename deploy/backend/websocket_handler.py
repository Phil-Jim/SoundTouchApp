"""WebSocket handler for real-time device updates."""
import asyncio
import json
import logging
from typing import Set
from fastapi import WebSocket
from bosesoundtouchapi.ws.soundtouchwebsocket import SoundTouchWebSocket
from device_manager import device_manager

logger = logging.getLogger(__name__)


class ConnectionManager:
    """Manages WebSocket connections."""

    def __init__(self):
        """Initialize connection manager."""
        self.active_connections: Set[WebSocket] = set()
        self.device_listeners: dict = {}
        self._listener_lock = asyncio.Lock()

    async def connect(self, websocket: WebSocket):
        """
        Connect a new WebSocket client.

        Args:
            websocket: WebSocket connection
        """
        await websocket.accept()
        self.active_connections.add(websocket)
        logger.info(f"WebSocket client connected. Total: {len(self.active_connections)}")

        # Start device listeners if not already running
        await self._start_device_listeners()

    async def disconnect(self, websocket: WebSocket):
        """
        Disconnect a WebSocket client.

        Args:
            websocket: WebSocket connection
        """
        self.active_connections.discard(websocket)
        logger.info(f"WebSocket client disconnected. Total: {len(self.active_connections)}")

        # Stop listeners if no clients connected
        if not self.active_connections:
            await self._stop_device_listeners()

    async def broadcast(self, message: dict):
        """
        Broadcast message to all connected clients.

        Args:
            message: Message to broadcast
        """
        if not self.active_connections:
            return

        message_str = json.dumps(message)
        disconnected = set()

        for connection in self.active_connections:
            try:
                await connection.send_text(message_str)
            except Exception as e:
                logger.error(f"Failed to send to client: {e}")
                disconnected.add(connection)

        # Clean up disconnected clients
        for conn in disconnected:
            self.active_connections.discard(conn)

    async def _start_device_listeners(self):
        """Start WebSocket listeners for all devices."""
        async with self._listener_lock:
            devices = device_manager.get_all_devices()

            for device_info in devices:
                device_id = device_info.device_id

                # Skip if already listening
                if device_id in self.device_listeners:
                    continue

                device = device_manager.get_device(device_id)
                if not device:
                    continue

                try:
                    # Create WebSocket listener for device
                    ws_listener = SoundTouchWebSocket(
                        device,
                        self._create_update_handler(device_id)
                    )

                    # Start listener in thread pool
                    loop = asyncio.get_event_loop()
                    task = loop.run_in_executor(None, ws_listener.start_notification)

                    self.device_listeners[device_id] = {
                        'listener': ws_listener,
                        'task': task
                    }

                    logger.info(f"Started WebSocket listener for device {device_id}")

                except Exception as e:
                    logger.error(f"Failed to start listener for {device_id}: {e}")

    async def _stop_device_listeners(self):
        """Stop all device WebSocket listeners."""
        async with self._listener_lock:
            for device_id, listener_info in self.device_listeners.items():
                try:
                    ws_listener = listener_info['listener']
                    ws_listener.stop_notification()
                    logger.info(f"Stopped WebSocket listener for device {device_id}")
                except Exception as e:
                    logger.error(f"Failed to stop listener for {device_id}: {e}")

            self.device_listeners.clear()

    def _create_update_handler(self, device_id: str):
        """
        Create update handler for device.

        Args:
            device_id: Device ID

        Returns:
            Update handler function
        """
        def handle_update(update):
            """Handle device update."""
            try:
                # Parse update and broadcast to clients
                event_type = "unknown"
                data = {}

                # Determine event type based on update
                if hasattr(update, 'volume'):
                    event_type = "volume_update"
                    data = {
                        "actual": update.volume.actual,
                        "muted": getattr(update.volume, 'muted', False)
                    }
                elif hasattr(update, 'now_playing'):
                    event_type = "now_playing_update"
                    np = update.now_playing
                    data = {
                        "source": getattr(np, 'source', None),
                        "track": getattr(np, 'track', None),
                        "artist": getattr(np, 'artist', None),
                        "album": getattr(np, 'album', None),
                        "station_name": getattr(np, 'station_name', None),
                        "art_url": getattr(np, 'art_url', None),
                        "play_status": getattr(np, 'play_status', None)
                    }
                elif hasattr(update, 'presets'):
                    event_type = "presets_update"
                    data = {"presets": str(update.presets)}
                elif hasattr(update, 'zone'):
                    event_type = "zone_update"
                    data = {"zone": str(update.zone)}

                message = {
                    "event_type": event_type,
                    "device_id": device_id,
                    "data": data,
                    "timestamp": asyncio.get_event_loop().time()
                }

                # Schedule broadcast in event loop
                asyncio.create_task(self.broadcast(message))

            except Exception as e:
                logger.error(f"Error handling update for {device_id}: {e}")

        return handle_update


# Global connection manager
connection_manager = ConnectionManager()
