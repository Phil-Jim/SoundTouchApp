# Quick Start Guide

Get your SoundTouch Controller up and running in minutes!

## For Raspberry Pi (Recommended)

### Prerequisites
- Fresh Raspberry Pi OS installation
- Network connection
- SoundTouch speakers on same network

### Installation Steps

1. **Clone or copy the project** to your Raspberry Pi:
```bash
# If using git:
git clone https://github.com/yourusername/soundtouch-controller.git
cd soundtouch-controller

# Or copy the entire folder to your Pi
```

2. **Run the installation script**:
```bash
chmod +x install.sh
./install.sh
```

The script will take 5-10 minutes and automatically:
- Install all dependencies
- Build the frontend
- Set up a systemd service
- Start the application

3. **Access the app**:
```bash
# The script will display your IP address
# Open http://[YOUR-PI-IP]:8000 in a browser
```

4. **Install on mobile** (Android/Fire Tablet):
   - Open the URL in Chrome or Firefox
   - Tap menu (⋮) → "Add to Home Screen"
   - Enjoy!

## For Docker Deployment

```bash
cd soundtouch-controller
docker-compose up -d
```

Access at `http://localhost:8000`

## For Development

### Backend
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python main.py
```

Backend runs at `http://localhost:8000`

### Frontend (Development Mode)
```bash
cd frontend
npm install --legacy-peer-deps
npm start
```

Frontend runs at `http://localhost:3000`

## Testing Without Hardware

You can run the backend and frontend even without SoundTouch speakers to see the UI:

```bash
# Terminal 1 - Backend
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python main.py

# Terminal 2 - Frontend
cd frontend
npm install --legacy-peer-deps
npm start
```

The app will show "No Speakers Found" but you can explore the interface.

## Troubleshooting Quick Fixes

### No speakers discovered?
```bash
# Check speakers are on same network and powered on
# Try manual scan from the app menu
```

### Service not starting?
```bash
sudo systemctl status soundtouch-controller
sudo journalctl -u soundtouch-controller -f
```

### Port already in use?
```bash
# Edit backend/.env and change PORT to 8080 or another port
sudo systemctl restart soundtouch-controller
```

### Frontend build fails?
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps
npm run build
```

## Next Steps

1. **Create multiroom zones**: Open menu → Zone Manager
2. **Set presets**: Use physical buttons on speakers
3. **Enable dark mode**: Toggle in top right
4. **Bookmark or install**: Add to home screen on mobile

## Getting Help

- Check [README.md](README.md) for full documentation
- Review logs: `sudo journalctl -u soundtouch-controller -f`
- Check API docs: `http://[your-ip]:8000/docs`

## Post-Installation Tips

### Set Static IP
To ensure the app is always accessible at the same address:

```bash
# Edit /etc/dhcpcd.conf
sudo nano /etc/dhcpcd.conf

# Add these lines:
interface eth0  # or wlan0 for WiFi
static ip_address=192.168.1.100/24
static routers=192.168.1.1
static domain_name_servers=192.168.1.1
```

### Auto-start on Boot
Already configured if you used the install script! The service will start automatically.

### Update the App
```bash
cd soundtouch-controller
git pull  # or copy new files
sudo systemctl restart soundtouch-controller
```

Enjoy your SoundTouch Controller! 🎵
