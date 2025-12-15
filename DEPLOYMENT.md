# SoundTouch Controller - Deployment Guide

## Backend Deployment on Raspberry Pi

### Prerequisites
- Raspberry Pi 3B+ or newer (4GB RAM recommended)
- Raspberry Pi OS Lite installed
- Network connection configured
- SSH access enabled

### Step 1: Prepare Raspberry Pi

1. **Update system:**
```bash
sudo apt update && sudo apt upgrade -y
```

2. **Install Python 3.9+ and dependencies:**
```bash
sudo apt install -y python3 python3-pip python3-venv git
```

3. **Set static IP address (optional but recommended):**
Edit `/etc/dhcpcd.conf`:
```bash
sudo nano /etc/dhcpcd.conf
```
Add at the end:
```
interface eth0
static ip_address=192.168.1.100/24
static routers=192.168.1.1
static domain_name_servers=192.168.1.1 8.8.8.8
```
Reboot: `sudo reboot`

### Step 2: Deploy Backend

1. **Create project directory:**
```bash
mkdir -p /home/pi/soundtouch-controller
cd /home/pi/soundtouch-controller
```

2. **Copy backend files to Pi:**
From your PC, use SCP or FileZilla to copy:
- `/backend` folder → `/home/pi/soundtouch-controller/backend`
- `requirements.txt` → `/home/pi/soundtouch-controller/requirements.txt`

Or clone from GitHub:
```bash
git clone https://github.com/YOUR_USERNAME/SoundTouchApp.git /home/pi/soundtouch-controller
```

3. **Create virtual environment and install dependencies:**
```bash
cd /home/pi/soundtouch-controller/backend
python3 -m venv venv
source venv/bin/activate
pip install -r ../requirements.txt
```

4. **Test the backend:**
```bash
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```
Access from your PC: `http://[PI-IP]:8000/docs`

### Step 3: Set Up Auto-Start Service

1. **Copy service file:**
```bash
sudo cp /home/pi/soundtouch-controller/backend/soundtouch-controller.service /etc/systemd/system/
```

2. **Enable and start service:**
```bash
sudo systemctl daemon-reload
sudo systemctl enable soundtouch-controller.service
sudo systemctl start soundtouch-controller.service
```

3. **Check status:**
```bash
sudo systemctl status soundtouch-controller.service
```

4. **View logs:**
```bash
sudo journalctl -u soundtouch-controller.service -f
```

### Step 4: Backend Maintenance

**Restart service:**
```bash
sudo systemctl restart soundtouch-controller.service
```

**Stop service:**
```bash
sudo systemctl stop soundtouch-controller.service
```

**Update code:**
```bash
cd /home/pi/soundtouch-controller
git pull
sudo systemctl restart soundtouch-controller.service
```

---

## Frontend Deployment (PWA)

### Option 1: Serve from Raspberry Pi (Recommended)

1. **Build production frontend on your PC:**
```bash
cd /home/phil/soundtouch-controller/frontend
npm run build
```

2. **Copy build folder to Pi:**
```bash
scp -r build pi@[PI-IP]:/home/pi/soundtouch-controller/frontend/
```

3. **Install nginx on Pi:**
```bash
sudo apt install -y nginx
```

4. **Configure nginx:**
Create `/etc/nginx/sites-available/soundtouch-controller`:
```nginx
server {
    listen 80;
    server_name _;

    # Frontend
    location / {
        root /home/pi/soundtouch-controller/frontend/build;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket
    location /ws {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

5. **Enable site:**
```bash
sudo ln -s /etc/nginx/sites-available/soundtouch-controller /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
```

6. **Access app:**
Open browser on phone/tablet: `http://[PI-IP]`

### Option 2: Serve from Your PC (Development)

Keep React dev server running on PC:
```bash
cd /home/phil/soundtouch-controller/frontend
npm start
```

Update `.env` file in frontend:
```
REACT_APP_API_URL=http://[PI-IP]:8000
```

Access: `http://[PC-IP]:3000`

---

## Installing PWA on Mobile Devices

### iOS (iPhone/iPad)

1. Open Safari browser
2. Navigate to `http://[PI-IP]` (or `http://[PC-IP]:3000`)
3. Tap the Share button (square with arrow)
4. Scroll down and tap "Add to Home Screen"
5. Name it "SoundTouch" and tap "Add"
6. The app icon will appear on your home screen

### Android

1. Open Chrome browser
2. Navigate to `http://[PI-IP]` (or `http://[PC-IP]:3000`)
3. Tap the menu (three dots)
4. Tap "Install app" or "Add to Home Screen"
5. Tap "Install"
6. The app will be installed like a native app

---

## Network Configuration

### Finding Your Raspberry Pi IP Address

On the Pi:
```bash
hostname -I
```

### Firewall Configuration

If you have a firewall, open these ports:
- **8000** - Backend API (if not using nginx)
- **80** - Frontend (if using nginx)

On Pi with ufw:
```bash
sudo ufw allow 80/tcp
sudo ufw allow 8000/tcp
```

### Accessing from External Network (Optional)

**Warning:** Only do this if you understand the security implications.

1. Set up port forwarding on your router:
   - External port 8080 → Pi IP port 80

2. Access from anywhere: `http://[YOUR-PUBLIC-IP]:8080`

3. **Security recommendations:**
   - Set up HTTPS with Let's Encrypt
   - Use VPN instead (WireGuard/Tailscale)
   - Enable authentication

---

## Troubleshooting

### Backend won't start
```bash
# Check logs
sudo journalctl -u soundtouch-controller.service -n 50

# Check if port 8000 is in use
sudo netstat -tulpn | grep 8000

# Test manually
cd /home/pi/soundtouch-controller/backend
source venv/bin/activate
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

### Frontend shows blank page
```bash
# Check nginx logs
sudo tail -f /var/log/nginx/error.log

# Verify build files exist
ls -la /home/pi/soundtouch-controller/frontend/build

# Check nginx config
sudo nginx -t
```

### Can't connect from mobile device
- Ensure Pi and mobile device are on same network
- Check Pi firewall settings
- Verify Pi IP address hasn't changed
- Try accessing from PC browser first

### Speakers not responding
- Check backend logs for errors
- Verify speakers and Pi are on same network
- Test speaker IP addresses manually: `http://[SPEAKER-IP]:8090`

---

## Backup and Restore

### Backup Configuration

```bash
# Backup device config
cp /home/pi/soundtouch-controller/backend/devices_config.json ~/backup/

# Backup entire project
tar -czf ~/soundtouch-backup.tar.gz /home/pi/soundtouch-controller
```

### Restore Configuration

```bash
# Restore device config
cp ~/backup/devices_config.json /home/pi/soundtouch-controller/backend/

# Restore entire project
tar -xzf ~/soundtouch-backup.tar.gz -C /
sudo systemctl restart soundtouch-controller.service
```

---

## Performance Optimization

### For Raspberry Pi 3B+ or older:

Edit service file to reduce workers:
```bash
sudo nano /etc/systemd/system/soundtouch-controller.service
```

Change ExecStart to:
```
ExecStart=/home/pi/soundtouch-controller/backend/venv/bin/python -m uvicorn main:app --host 0.0.0.0 --port 8000 --workers 1
```

Reload and restart:
```bash
sudo systemctl daemon-reload
sudo systemctl restart soundtouch-controller.service
```

---

## Next Steps

- ✅ Backend running 24/7 on Raspberry Pi
- ✅ PWA installed on mobile devices
- 📱 Future: Convert to React Native app (see `mobile-app-prompt.txt`)
- 🔍 Future: Enable speaker discovery (see `speaker-discovery-prompt.txt`)
