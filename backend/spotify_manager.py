"""Spotify API integration for SoundTouch Controller."""
import logging
from typing import List, Dict, Optional
import spotipy
from spotipy.oauth2 import SpotifyClientCredentials

logger = logging.getLogger(__name__)


class SpotifyManager:
    """Manages Spotify API interactions."""

    def __init__(self, client_id: Optional[str] = None, client_secret: Optional[str] = None):
        """Initialize Spotify manager.

        Args:
            client_id: Spotify API client ID
            client_secret: Spotify API client secret
        """
        self.client_id = client_id
        self.client_secret = client_secret
        self.spotify = None

        if client_id and client_secret:
            try:
                auth_manager = SpotifyClientCredentials(
                    client_id=client_id,
                    client_secret=client_secret
                )
                self.spotify = spotipy.Spotify(auth_manager=auth_manager)
                logger.info("Spotify API client initialized successfully")
            except Exception as e:
                logger.error(f"Failed to initialize Spotify API: {e}")

    def is_configured(self) -> bool:
        """Check if Spotify is properly configured."""
        return self.spotify is not None

    async def search_tracks(self, query: str, limit: int = 20) -> List[Dict]:
        """Search for tracks on Spotify.

        Args:
            query: Search query
            limit: Maximum number of results

        Returns:
            List of track results
        """
        if not self.spotify:
            logger.error("Spotify API not configured")
            return []

        try:
            results = self.spotify.search(q=query, type='track', limit=limit)
            tracks = []

            for item in results['tracks']['items']:
                tracks.append({
                    'id': item['id'],
                    'uri': item['uri'],
                    'name': item['name'],
                    'artist': ', '.join([artist['name'] for artist in item['artists']]),
                    'album': item['album']['name'],
                    'image': item['album']['images'][0]['url'] if item['album']['images'] else None,
                    'duration_ms': item['duration_ms'],
                })

            logger.info(f"Found {len(tracks)} tracks for query: {query}")
            return tracks

        except Exception as e:
            logger.error(f"Failed to search Spotify: {e}", exc_info=True)
            return []

    async def search_albums(self, query: str, limit: int = 20) -> List[Dict]:
        """Search for albums on Spotify.

        Args:
            query: Search query
            limit: Maximum number of results

        Returns:
            List of album results
        """
        if not self.spotify:
            logger.error("Spotify API not configured")
            return []

        try:
            results = self.spotify.search(q=query, type='album', limit=limit)
            albums = []

            for item in results['albums']['items']:
                albums.append({
                    'id': item['id'],
                    'uri': item['uri'],
                    'name': item['name'],
                    'artist': ', '.join([artist['name'] for artist in item['artists']]),
                    'image': item['images'][0]['url'] if item['images'] else None,
                    'release_date': item['release_date'],
                    'total_tracks': item['total_tracks'],
                })

            logger.info(f"Found {len(albums)} albums for query: {query}")
            return albums

        except Exception as e:
            logger.error(f"Failed to search Spotify albums: {e}", exc_info=True)
            return []

    async def search_playlists(self, query: str, limit: int = 20) -> List[Dict]:
        """Search for playlists on Spotify.

        Args:
            query: Search query
            limit: Maximum number of results

        Returns:
            List of playlist results
        """
        if not self.spotify:
            logger.error("Spotify API not configured")
            return []

        try:
            results = self.spotify.search(q=query, type='playlist', limit=limit)
            playlists = []

            for item in results['playlists']['items']:
                playlists.append({
                    'id': item['id'],
                    'uri': item['uri'],
                    'name': item['name'],
                    'owner': item['owner']['display_name'],
                    'image': item['images'][0]['url'] if item['images'] else None,
                    'total_tracks': item['tracks']['total'],
                    'description': item.get('description', ''),
                })

            logger.info(f"Found {len(playlists)} playlists for query: {query}")
            return playlists

        except Exception as e:
            logger.error(f"Failed to search Spotify playlists: {e}", exc_info=True)
            return []


# Global Spotify manager instance
spotify_manager: Optional[SpotifyManager] = None


def initialize_spotify(client_id: Optional[str], client_secret: Optional[str]):
    """Initialize the global Spotify manager.

    Args:
        client_id: Spotify API client ID
        client_secret: Spotify API client secret
    """
    global spotify_manager
    spotify_manager = SpotifyManager(client_id, client_secret)
