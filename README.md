# SoundTouch Controller

A modern web application for controlling Bose SoundTouch speakers with multiroom zone support.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Python](https://img.shields.io/badge/python-3.9+-blue.svg)
![React](https://img.shields.io/badge/react-19.2.0-blue.svg)

## Features

- 🔊 **Device Control** - Power, volume, playback controls
- 🎵 **Now Playing** - View current track information and album art
- 🎚️ **Presets** - Quick access to your saved presets
- 🏠 **Multiroom Zones** - Create and manage synchronized speaker groups
- 📱 **PWA Support** - Install as an app on iOS and Android
- 🌐 **Local Network** - No cloud required, works entirely on your LAN
- 🎨 **Clean UI** - Spotify-inspired dark theme interface

## Screenshots

[Add screenshots here]

## Technology Stack

### Backend
- **FastAPI** - Modern Python web framework
- **bosesoundtouchapi** - Bose SoundTouch API client
- **WebSockets** - Real-time device updates
- **uvicorn** - ASGI server

### Frontend
- **React 19** - Modern UI library
- **Progressive Web App** - Installable on mobile devices
- **Service Workers** - Offline capability
- **Inline Styles** - No CSS framework dependencies

## Quick Start

### Prerequisites
- Python 3.9 or higher
- Node.js 16 or higher
- Bose SoundTouch speakers on your network

### Development Setup

1. **Clone the repository:**
```bash
git clone https://github.com/YOUR_USERNAME/SoundTouchApp.git
cd SoundTouchApp
```

2. **Start the backend:**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r ../requirements.txt
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

3. **Start the frontend:**
```bash
cd frontend
npm install
npm start
```

4. **Access the app:**
Open `http://localhost:3000` in your browser

## Production Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for complete instructions on:
- Deploying backend to Raspberry Pi
- Setting up auto-start service
- Installing PWA on mobile devices
- nginx configuration

## Project Structure

```
soundtouch-controller/
├── backend/
│   ├── main.py                 # FastAPI application
│   ├── device_manager.py       # Device discovery and control
│   ├── zone_manager.py         # Multiroom zone management
│   ├── websocket_handler.py    # Real-time updates
│   ├── models.py               # Data models
│   └── soundtouch-controller.service  # systemd service file
├── frontend/
│   ├── public/                 # Static assets
│   ├── src/
│   │   ├── components/         # React components
│   │   ├── hooks/              # Custom React hooks
│   │   ├── services/           # API services
│   │   └── App.js              # Main app component
│   └── package.json
├── requirements.txt            # Python dependencies
├── DEPLOYMENT.md              # Deployment guide
└── README.md                  # This file
```

## API Documentation

Once the backend is running, visit `http://localhost:8000/docs` for interactive API documentation.

### Key Endpoints

- `GET /api/devices` - List all devices
- `POST /api/devices/add` - Add device by IP
- `POST /api/zones/create` - Create multiroom zone
- `GET /api/devices/{id}/now-playing` - Get now playing info
- `POST /api/devices/{id}/volume` - Set volume

## Features in Detail

### Device Management
- Auto-saves devices to config file
- Persistent device list across restarts
- Add devices by IP address
- Remove devices

### Playback Control
- Play/Pause/Stop
- Next/Previous track
- Volume control with slider
- Mute toggle

### Multiroom Zones
- Create zones with master and slave speakers
- Add/remove speakers from zones
- Dissolve zones
- Synchronized playback across all zone members

### PWA Capabilities
- Install on home screen (iOS/Android)
- Offline capability with service workers
- App-like experience
- Automatic updates

## Known Limitations

- **Speaker Discovery**: Automatic network scanning currently disabled
  - Use manual IP address entry instead
  - See `speaker-discovery-prompt.txt` for future enhancement
- **Network**: Works only on local network
- **Authentication**: No built-in authentication (use VPN for remote access)

## Future Enhancements

See the prompts folder for planned features:
- `mobile-app-prompt.txt` - React Native mobile app conversion
- `speaker-discovery-prompt.txt` - Automatic speaker discovery

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Troubleshooting

### Speakers not found
- Ensure speakers and server are on same network
- Check speaker IP addresses are correct
- Verify speakers are powered on and connected to network

### WebSocket errors
- Check firewall settings
- Ensure port 8000 is accessible
- Try refreshing the page

### PWA not installing
- Must access via HTTPS or localhost
- Clear browser cache
- Check browser console for errors

For more help, see [DEPLOYMENT.md](DEPLOYMENT.md#troubleshooting)

## License

MIT License - see LICENSE file for details

## Acknowledgments

- [bosesoundtouchapi](https://github.com/thlucas1/bosesoundtouchapi) - Bose SoundTouch Python API
- Inspired by Spotify's clean UI design
- Built with ❤️ for SoundTouch users

## Support

For issues and questions:
- Open an issue on GitHub
- Check existing issues for solutions

---

**Note**: This project is not affiliated with or endorsed by Bose Corporation.
