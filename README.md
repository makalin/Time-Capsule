# Time Capsule: Retro Pro Edition

![Time Capsule Retro Pro Interface](screen.png)

> A Cyberpunk Terminal interface for exploring Turkish history, powered by Native Web Standards and AI.

## 🚀 Features

### 🖥️ Retro Pro Terminal UI
- **Cyberpunk Aesthetic**: Dark mode, neon accents (Cyan, Green, Amber, Red, White), and CRT scanline effects.
- **Authentic Typography**: Uses `VT323` and `Share Tech Mono` for that 80s/90s terminal feel.
- **Responsive Grid**: Adapts to any screen size.

### 🗺️ Geo-Tactical Map
- **Interactive Map View**: Switch between Data Grid and Tactical Map modes.
- **Visual Plotting**: Historical events are plotted on a stylized map of Anatolia.

### 🤖 AI Integration (Gemini Pro)
- **Immersive Narratives**: Generates "mission logs" and historical stories on demand.
- **Visual Prompts**: Creates detailed text prompts for image generators (Midjourney/DALL-E).
- **Audio Synthesis**: Native Text-to-Speech (TTS) reads the mission briefing to you.

### 🛠️ Pro Tools
- **Mission Export**: Download generated stories and prompts as `.txt` files.
- **Theme Switcher**: Customize your terminal color in Settings.
- **Dynamic Data**: Loads historical data directly from CSV.

## �️ Technology Stack

- **Core**: HTML5, CSS3 (Variables & Flexbox/Grid), Vanilla JavaScript (ES Modules).
- **No Dependencies**: No React, No Vite, No Build Tools. Just pure web standards.
- **Icons**: Lucide Icons (via CDN).
- **AI**: Google Gemini API (Direct Fetch).

## 📦 How to Run

Because this app fetches a local CSV file (`Turkish Historical Moments.csv`), it requires a local server to avoid CORS errors.

### Option 1: Python (Recommended)
Run this command in the project folder:
```bash
python3 -m http.server 8080
```
Then open **[http://localhost:8080](http://localhost:8080)** in your browser.

### Option 2: VS Code Live Server
If you use VS Code, install the "Live Server" extension and click "Go Live".

## 🔑 Setup
1. Click the **Gear Icon** (Settings) in the top-right.
2. Enter your **Google Gemini API Key**.
3. (Optional) Choose your preferred visual theme.

---
*System Status: ONLINE // Access Level: USER*
