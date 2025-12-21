#!/bin/bash
# Deployment script for Raspberry Pi
set -e
echo "🚀 Deploying SoundTouch Controller..."
CURRENT_USER=$(whoami)
HOME_DIR=$(eval echo ~$CURRENT_USER)
DEPLOY_DIR="$HOME_DIR/soundtouch-controller"
echo "📍 Deploying to: $DEPLOY_DIR"
echo "👤 User: $CURRENT_USER"
mkdir -p $DEPLOY_DIR
echo "📁 Copying files..."
cp -r backend $DEPLOY_DIR/
cp -r frontend $DEPLOY_DIR/
echo "🐍 Setting up Python backend..."
cd $DEPLOY_DIR/backend
if [ ! -d "venv" ]; then
    python3 -m venv venv
fi
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo "⚠️  Please edit $DEPLOY_DIR/backend/.env with your configuration"
fi
echo "⚙️  Creating systemd service for backend..."
sudo tee /etc/systemd/system/soundtouch-backend.service > /dev/null <<EOFF
[Unit]
Description=SoundTouch Controller Backend
After=network.target

[Service]
Type=simple
User=$CURRENT_USER
WorkingDirectory=$DEPLOY_DIR/backend
Environment="PATH=$DEPLOY_DIR/backend/venv/bin"
ExecStart=$DEPLOY_DIR/backend/venv/bin/python main.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOFF

if ! command -v nginx &> /dev/null; then
    echo "📦 Installing nginx..."
    sudo apt-get update
    sudo apt-get install -y nginx
fi

echo "🌐 Configuring nginx..."
sudo tee /etc/nginx/sites-available/soundtouch > /dev/null <<EOFF
server {
    listen 80;
    server_name _;

    location / {
        root $DEPLOY_DIR/frontend;
        try_files \$uri \$uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
    }

    location /ws {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_read_timeout 86400;
    }
}
EOFF

sudo ln -sf /etc/nginx/sites-available/soundtouch /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
echo "🔄 Starting services..."
sudo systemctl daemon-reload
sudo systemctl enable soundtouch-backend
sudo systemctl restart soundtouch-backend
sudo systemctl restart nginx
echo "✅ Deployment complete!"
echo ""
echo "🌐 Frontend available at: http://192.168.1.102"
