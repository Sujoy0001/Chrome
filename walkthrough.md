# Walkthrough: Cupertino Double-Column Extension & Split Admin Portal

We have completely upgraded your workspace suite to a **simple, hyper-premium Cupertino (Apple-inspired) aesthetic**. 

The portal has been split into **two dedicated frontends** (User Showcase vs. Admin Console), backed by a **persistent JSON database backend**, and the Chrome Extension New Tab page has been redesigned into an elegant, **double-column workspace hub**.

---

## 1. Upgraded Components & File Architecture

```
e:\Chrome\
  ├── extension\                  # Chrome Extension Override
  │   ├── manifest.json           # Manifest V3 setup
  │   ├── content.js              # Injected communication bridge
  │   ├── newtab.html             # Apple double-column HTML layout
  │   ├── newtab.css              # Apple dark-mode styles, blurs & tintings
  │   └── newtab.js               # Clock, Apple Date stack, Google search
  │
  ├── website\                    # Client Web Portals (Two Frontends)
  │   ├── index.html              # Frontend 1: User showcase & Google Auth
  │   ├── admin.html              # Frontend 2: Simple premium Admin Console
  │   ├── admin.js                # Admin Controller: Upload/Delete methods
  │   ├── app.js                  # User Controller: Firestore syncs & triggers
  │   └── style.css               # Cupertino design styles, forms & tables
  │
  ├── server\                     # Persistent FastAPI Backend Server
  │   ├── main.py                 # REST controllers, persistence & CORS
  │   ├── requirements.txt        # fastapi, uvicorn, pydantic
  │   └── wallpapers.json         # Persistent JSON database
  │
  └── aws-deploy.md               # AWS static S3, CDN & App Runner deployment
```

---

## 2. Dynamic Features & Apple Design Aesthetic

### 🍏 Ultra-Premium "Cupertino" Look & Feel
Every card, button, and slider features Apple-inspired design language:
- Generous grid proportions and hyper-clean thin border structures (`rgba(255,255,255,0.08)`).
- Precise glassmorphism textures (`backdrop-filter: blur(25px)`).
- Spring-physics animation curves on elements, hover scaling, and glowing custom indicators.

### 🕰️ Left Column: Large Digital Wallclock & Date Stack
- Displays time in a huge, elegant Outfit font block, backed by a subtle seconds tick.
- Large Date Number digit (e.g. `24`), day of week name (e.g. `Sunday`), and month name (e.g. `May`) stacked vertically on the left side of your wallpaper.

### 🧭 Right Column: Workspace Hub
- **Capsule Google Search**: Type query and press enter to search instantly in Google.
- **AI Workspace**: Horizontal quick links to ChatGPT, Claude, Gemini, DeepSeek, and Grok (rounded icons + white typography, opening their respective portals).
- **Social Bookmarks**: Fast links to Google, LinkedIn, GitHub, Facebook, Reddit, and X.

### 🛡️ Split Web Portals (User Showcase vs. Admin Console)
1. **User Showcase (`index.html`)**: Browse active backdrops, upload custom urls/files, sign in with Firebase Google Auth, and apply themes to your workspace instantly.
2. **Admin Console (`admin.html`)**: Upload brand-new wallpaper cards (unique ID, name, category, credit, URL, and premium limits) and view existing database entries with a one-click **"Delete Wallpaper"** button!

---

## 3. Persistent FastAPI JSON Backend
The backend now automatically saves and parses entries to a local JSON file (`server/wallpapers.json`). Uploading custom records in the Admin Portal or deleting active items **updates the JSON database instantly on disk**, maintaining state permanently across server restarts!

---

## 4. Local Execution & Demos
We have started both the Web Portal server and the FastAPI backend server in the background for you!

- **User Portal Showcase**: **[http://localhost:8080](http://localhost:8080)**
- **Admin Control Dashboard**: **[http://localhost:8080/admin.html](http://localhost:8080/admin.html)**
- **Interactive Swagger Docs**: **[http://localhost:8000/docs](http://localhost:8000/docs)**

### Verify the Workflow Live:
1. Open **[http://localhost:8080/admin.html](http://localhost:8080/admin.html)**. Verify that the server status says **"Backend Active"** (Green).
2. Register a new wallpaper (fill out the form and click **Upload & Sync**).
3. Open **[http://localhost:8080](http://localhost:8080)**. Scroll to the catalog: your newly uploaded wallpaper appears instantly!
4. Navigate to your Chrome New Tab page (after loading the unlocked extension). Click **"Apply Aura"** on the website, and see your background, theme tint, and credentials sync **instantly and seamlessly in real-time**!
5. In the Admin Portal, click **Delete Wallpaper**. Check the database: it disappears instantly from the user catalog and updates `wallpapers.json` on disk!
