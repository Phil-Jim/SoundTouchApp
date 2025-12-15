#!/bin/bash
# Installation script for SoundTouch Controller on Raspberry Pi

set -e

echo "======================================"
echo "SoundTouch Controller Installation"
echo "======================================"
echo ""

# Check if running as root
if [ "$EUID" -eq 0 ]; then
    echo "Please do not run this script as root"
    exit 1
fi

# Update system
echo "Updating system packages..."
sudo apt update
sudo apt upgrade -y

# Install Python 3 and pip
echo "Installing Python 3 and dependencies..."
sudo apt install -y python3 python3-pip python3-venv

# Install Node.js and npm (for frontend build)
echo "Installing Node.js..."
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Create project directory
PROJECT_DIR="$HOME/soundtouch-controller"
echo "Setting up project in $PROJECT_DIR..."

# Backend setup
echo "Setting up backend..."
cd "$PROJECT_DIR/backend"

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install Python dependencies
pip install --upgrade pip
pip install -r requirements.txt

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "Creating .env file..."
    cp .env.example .env
fi

deactivate

# Frontend setup
echo "Setting up frontend..."
cd "$PROJECT_DIR/frontend"

# Install npm dependencies
npm install --legacy-peer-deps

# Build frontend
echo "Building frontend..."
npm run build

# Create systemd service
echo "Creating systemd service..."
sudo tee /etc/systemd/system/soundtouch-controller.service > /dev/null <<EOF
[Unit]
Description=SoundTouch Controller API
After=network.target

[Service]
Type=simple
User=$USER
WorkingDirectory=$PROJECT_DIR/backend
Environment="PATH=$PROJECT_DIR/backend/venv/bin"
ExecStart=$PROJECT_DIR/backend/venv/bin/python main.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# Enable and start service
echo "Enabling and starting service..."
sudo systemctl daemon-reload
sudo systemctl enable soundtouch-controller
sudo systemctl start soundtouch-controller

# Get IP address
IP_ADDRESS=$(hostname -I | awk '{print $1}')

echo ""
echo "======================================"
echo "Installation Complete!"
echo "======================================"
echo ""
echo "The SoundTouch Controller is now running."
echo ""
echo "Access it at: http://$IP_ADDRESS:8000"
echo ""
echo "On your mobile device:"
echo "1. Open the URL in your browser"
echo "2. Add to Home Screen for app-like experience"
echo ""
echo "Useful commands:"
echo "  sudo systemctl status soundtouch-controller   - Check service status"
echo "  sudo systemctl restart soundtouch-controller  - Restart service"
echo "  sudo systemctl stop soundtouch-controller     - Stop service"
echo "  sudo journalctl -u soundtouch-controller -f   - View logs"
echo ""
