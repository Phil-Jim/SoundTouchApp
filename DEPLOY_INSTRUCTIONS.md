# SoundTouch Controller - Deployment Instructions

## Complete Fresh Deployment to Raspberry Pi

### Step 1: Copy the deployment package to the Pi

From WSL:
```bash
cd /home/phil/soundtouch-controller
scp soundtouch-complete-deploy.tar.gz phil@192.168.1.102:~/
```

### Step 2: On the Raspberry Pi - Remove old installation

SSH to the Pi:
```bash
ssh phil@192.168.1.102
```

Then run:
```bash
# Stop the backend service
sudo systemctl stop soundtouch-backend

# Kill any remaining processes on port 8000
sudo lsof -ti :8000 | xargs -r sudo kill -9

# Remove old installation
rm -rf ~/soundtouch-controller

# Create fresh directory
mkdir ~/soundtouch-controller
cd ~/soundtouch-controller

# Extract the deployment package
tar -xzf ~/soundtouch-complete-deploy.tar.gz
```

### Step 3: Set up the backend

```bash
cd ~/soundtouch-controller/backend

# Create Python virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install --upgrade pip
pip install -r requirements.txt

# Create .env file
cat > .env << 'EOF'
HOST=0.0.0.0
PORT=8000
CORS_ORIGINS=["*"]
EOF
```

### Step 4: Set up the frontend

```bash
cd ~/soundtouch-controller
# Frontend is already built, just move it to the correct location
mv frontend/build/* frontend/
rm -rf frontend/build
```

### Step 5: Configure and start services

```bash
# Create systemd service
sudo tee /etc/systemd/system/soundtouch-backend.service > /dev/null <<'EOFF'
[Unit]
Description=SoundTouch Controller Backend
After=network.target

[Service]
Type=simple
User=phil
WorkingDirectory=/home/phil/soundtouch-controller/backend
Environment="PATH=/home/phil/soundtouch-controller/backend/venv/bin"
ExecStart=/home/phil/soundtouch-controller/backend/venv/bin/python main.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOFF

# Reload systemd
sudo systemctl daemon-reload

# Enable and start the service
sudo systemctl enable soundtouch-backend
sudo systemctl start soundtouch-backend

# Check status
sudo systemctl status soundtouch-backend
```

### Step 6: Restart nginx

```bash
sudo systemctl restart nginx
```

### Step 7: Verify deployment

1. Check backend is running:
```bash
curl http://localhost:8000/api/health
```

2. Check nginx is serving frontend:
```bash
curl http://localhost/
```

3. Access from browser:
   - Open http://192.168.1.102
   - You should see the SoundTouch Controller interface

4. Try adding your speaker at 192.168.1.116

### Troubleshooting

If the backend fails to start:
```bash
sudo journalctl -u soundtouch-backend -n 50 --no-pager
```

If you need to see real-time logs:
```bash
sudo journalctl -u soundtouch-backend -f
```

To manually test the backend:
```bash
sudo systemctl stop soundtouch-backend
cd ~/soundtouch-controller/backend
source venv/bin/activate
python main.py
```
(Press Ctrl+C to stop, then restart the service)
