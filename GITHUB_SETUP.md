# GitHub Repository Setup

## Step 1: Create GitHub Repository

1. Go to [github.com](https://github.com) and log in
2. Click the "+" icon in the top right
3. Select "New repository"
4. Fill in the details:
   - **Repository name**: `SoundTouchApp`
   - **Description**: "A modern web application for controlling Bose SoundTouch speakers with multiroom zone support"
   - **Visibility**: Public (or Private if you prefer)
   - **DO NOT** initialize with README, .gitignore, or license (we already have these)
5. Click "Create repository"

## Step 2: Initialize Local Git Repository

Open a terminal in your project directory:

```bash
cd /mnt/c/soundtouch-controller
```

Initialize git (if not already done):

```bash
git init
```

## Step 3: Add All Files

```bash
git add .
```

## Step 4: Create Initial Commit

```bash
git commit -m "Initial commit: SoundTouch Controller with multiroom support

Features:
- FastAPI backend with bosesoundtouchapi
- React 19 PWA frontend with Spotify-inspired UI
- Multiroom zone management
- Device control (power, volume, playback)
- PWA support for mobile installation
- Raspberry Pi deployment ready
"
```

## Step 5: Connect to GitHub

Replace `YOUR_USERNAME` with your actual GitHub username:

```bash
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/SoundTouchApp.git
git push -u origin main
```

## Step 6: Verify Upload

1. Go to your repository on GitHub
2. Verify all files are present
3. Check that README.md displays correctly

## Step 7: Add Topics (Optional)

On your GitHub repository page:
1. Click the gear icon next to "About"
2. Add topics: `bose`, `soundtouch`, `fastapi`, `react`, `pwa`, `raspberry-pi`, `multiroom`, `home-automation`
3. Save changes

## Step 8: Create Release (Optional)

1. Go to "Releases" tab
2. Click "Create a new release"
3. Tag version: `v1.0.0`
4. Release title: `v1.0.0 - Initial Release`
5. Description:
```markdown
## Initial Release

First public release of SoundTouch Controller.

### Features
- 🔊 Device control (power, volume, playback)
- 🎵 Now playing display with album art
- 🎚️ Preset management (6 presets)
- 🏠 Multiroom zone creation and management
- 📱 PWA support for iOS/Android installation
- 🌐 Local network only, no cloud required
- 🎨 Clean Spotify-inspired UI

### Deployment
- Backend runs on Raspberry Pi
- Frontend as Progressive Web App
- See DEPLOYMENT.md for setup instructions

### Known Limitations
- Speaker discovery disabled (use manual IP entry)
- Local network only
- No authentication
```
6. Click "Publish release"

## Updating GitHub Repository

After making changes locally:

```bash
# Add changed files
git add .

# Commit with descriptive message
git commit -m "Description of changes"

# Push to GitHub
git push
```

## Creating Branches for Features

When working on new features:

```bash
# Create and switch to new branch
git checkout -b feature/speaker-discovery

# Make your changes...

# Commit changes
git add .
git commit -m "Add automatic speaker discovery"

# Push branch to GitHub
git push -u origin feature/speaker-discovery

# On GitHub, create a Pull Request to merge into main
```

## Common Git Commands

```bash
# Check status
git status

# View commit history
git log --oneline

# View changes
git diff

# Discard changes in file
git checkout -- filename

# Undo last commit (keep changes)
git reset HEAD~1

# View remote URL
git remote -v

# Pull latest changes
git pull
```

## .gitignore Notes

The `.gitignore` file is configured to exclude:
- Python virtual environments (`venv/`, `env/`)
- Node modules (`node_modules/`)
- Build artifacts (`frontend/build/`)
- Log files (`*.log`)
- IDE files (`.vscode/`, `.idea/`)
- **Device configuration** (`backend/devices_config.json`) - Contains your local speaker IPs

This means your local speaker configuration won't be uploaded to GitHub.

## Cloning Repository on Raspberry Pi

When deploying to Raspberry Pi:

```bash
# Clone repository
git clone https://github.com/YOUR_USERNAME/SoundTouchApp.git
cd SoundTouchApp

# Follow DEPLOYMENT.md instructions from here
```

## License

If you want to add a license file:

```bash
# Create LICENSE file
cat > LICENSE << 'EOF'
MIT License

Copyright (c) 2025 [Your Name]

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
EOF

# Add and commit
git add LICENSE
git commit -m "Add MIT license"
git push
```

## Collaborating

If others want to contribute:

1. They fork your repository
2. Clone their fork
3. Make changes
4. Push to their fork
5. Create Pull Request to your repository
6. You review and merge

---

Your repository is now set up and ready! 🎉
