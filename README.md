# SoundTouch Controller

A modern replacement for the discontinued Bose SoundTouch app, built with Python FastAPI backend and React PWA frontend. Control your Bose SoundTouch speakers locally with full multiroom support.

## Features

- **Device Discovery**: Automatic detection of SoundTouch speakers on your network
- **Playback Controls**: Play, pause, stop, skip tracks
- **Volume Management**: Individual volume control with mute
- **Presets**: Quick access to your 6 saved presets
- **Multiroom Zones**: Create and manage multiroom audio zones
- **Real-time Updates**: WebSocket connection for instant status updates
- **Progressive Web App**: Install on mobile devices for app-like experience
- **Dark Mode**: Easy on the eyes with dark theme support
- **Local Control**: Works entirely on your local network, no cloud required

## Screenshots

[Add screenshots here]

## Architecture

- **Backend**: Python FastAPI with `bosesoundtouchapi` library
- **Frontend**: React 19 PWA with Tailwind CSS
- **Deployment**: Raspberry Pi (recommended) or any Linux server
- **Communication**: REST API + WebSocket for real-time updates

## Requirements

### Hardware
- Raspberry Pi 3/4/5 (recommended) or any Linux server
- Bose SoundTouch speakers on the same network
- Android phone or Amazon Fire tablet for mobile access

### Software
- Python 3.9+
- Node.js 18+ (for building frontend)
- Modern web browser

## Installation

### Quick Install (Raspberry Pi)

1. Clone the repository:
```bash
git clone https://github.com/yourusername/soundtouch-controller.git
cd soundtouch-controller
```

2. Run the installation script:
```bash
chmod +x install.sh
./install.sh
```

The script will:
- Install all dependencies
- Build the frontend
- Create a systemd service
- Start the application

3. Access the app at `http://[raspberry-pi-ip]:8000`

### Manual Installation

#### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Create virtual environment:
```bash
python3 -m venv venv
source venv/bin/activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Configure environment:
```bash
cp .env.example .env
# Edit .env if needed
```

5. Run the backend:
```bash
python main.py
```

The API will be available at `http://localhost:8000`

#### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install --legacy-peer-deps
```

3. Build for production:
```bash
npm run build
```

The built files will be served by the FastAPI backend at `/`

### Docker Deployment

```bash
docker-compose up -d
```

## Usage

### Web Interface

1. Open `http://[server-ip]:8000` in your browser
2. The app will automatically discover SoundTouch speakers
3. Click on a speaker to view detailed controls
4. Use the Zone Manager to create multiroom groups

### Mobile Installation (PWA)

#### Android / Fire Tablet

1. Open the app in Chrome or Firefox
2. Tap the menu button (⋮)
3. Select "Add to Home Screen"
4. Tap "Add" to install

The app will now appear on your home screen like a native app.

## Configuration

### Backend Configuration

Edit `backend/.env`:

```env
# Server Configuration
HOST=0.0.0.0
PORT=8000

# CORS Configuration
CORS_ORIGINS=*

# Device Discovery
DISCOVERY_TIMEOUT=5
DEVICE_REFRESH_INTERVAL=60

# WebSocket
WS_HEARTBEAT_INTERVAL=30
```

### Frontend Configuration

Create `frontend/.env`:

```env
REACT_APP_API_URL=http://your-pi-ip:8000
REACT_APP_WS_URL=ws://your-pi-ip:8000/ws/events
```

## API Documentation

Once running, visit `http://[server-ip]:8000/docs` for interactive API documentation.

### Key Endpoints

- `GET /api/devices` - List all devices
- `POST /api/devices/{device_id}/play` - Play
- `POST /api/devices/{device_id}/volume` - Set volume
- `GET /api/devices/{device_id}/now-playing` - Get now playing
- `POST /api/zones/create` - Create multiroom zone
- `WS /ws/events` - WebSocket for real-time updates

## Troubleshooting

### Speakers Not Discovered

1. Ensure speakers and server are on the same network
2. Check firewall settings (ports 8090, 8080)
3. Verify speakers are powered on
4. Try manual discovery by IP in the app

### WebSocket Connection Issues

1. Check if port 8000 is accessible
2. Verify no proxy/VPN blocking WebSocket
3. Check browser console for errors

### Service Not Starting

```bash
# Check service status
sudo systemctl status soundtouch-controller

# View logs
sudo journalctl -u soundtouch-controller -f

# Restart service
sudo systemctl restart soundtouch-controller
```

## Post-EOL Considerations

After the official Bose app is discontinued (February 2026):

- **Still Works**: Local control, Bluetooth, AUX, AirPlay, Spotify Connect, multiroom
- **May Not Work**: Cloud-dependent services (TuneIn via Bose cloud, custom radio URLs)
- **Workaround**: Use local media servers (Gerbera, Plex) for streaming

## Development

### Running in Development Mode

#### Backend
```bash
cd backend
source venv/bin/activate
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

#### Frontend
```bash
cd frontend
npm start
```

The React dev server will proxy API requests to the backend.

### Project Structure

```
soundtouch-controller/
├── backend/
│   ├── main.py              # FastAPI app
│   ├── config.py            # Configuration
│   ├── models.py            # Pydantic models
│   ├── device_manager.py    # Device discovery & control
│   ├── zone_manager.py      # Multiroom zones
│   ├── websocket_handler.py # Real-time updates
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── hooks/           # Custom hooks
│   │   ├── services/        # API service
│   │   └── App.js           # Main app
│   ├── public/
│   │   └── manifest.json    # PWA manifest
│   └── package.json
├── install.sh               # Installation script
├── docker-compose.yml       # Docker deployment
└── README.md
```

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Acknowledgments

- Built with [bosesoundtouchapi](https://pypi.org/project/bosesoundtouchapi/) by Matias Bonet
- Inspired by the need for a local-first, privacy-respecting music controller
- Thanks to the Bose SoundTouch community for reverse engineering the API

## Support

- GitHub Issues: [Report bugs or request features](https://github.com/yourusername/soundtouch-controller/issues)
- Documentation: See [docs/](docs/) folder for detailed guides

## Roadmap

- [ ] Music library browsing (NAS/DLNA)
- [ ] Alarm/sleep timer functionality
- [ ] Speaker grouping presets
- [ ] Bass/treble adjustment
- [ ] Firmware update notifications
- [ ] TTS announcements
- [ ] Spotify integration
- [ ] Home Assistant integration

---

**Note**: This is an independent project and is not affiliated with or endorsed by Bose Corporation.
