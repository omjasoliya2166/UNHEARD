# UNHEARD

**Your Voice. Your Thoughts. Your Privacy.**

UNHEARD is a real-time, anonymous, audio-only social conversation platform built with the MERN stack (MongoDB, Express.js, React.js, Node.js), Socket.IO, WebRTC, and the Web Audio API.

---

## Core Principles

- **Audio-only by design**: No video calls, no camera access (`video: false`).
- **No compulsory registration**: Guest users receive a temporary anonymous session and alias immediately.
- **No automatic recordings**: Conversations are peer-to-peer over WebRTC; no audio or transcripts are stored.
- **Subtle real-time voice modification**: AudioWorklet-based overlap-add pitch shifter + tone shaping processed before WebRTC transmission.
- **Both random matchmaking & private invite-code rooms**.

---

## Project Folder Structure

```text
podcast/
  client/
    public/
      worklets/
        pitch-shifter-processor.js
    src/
      components/
        AgeGateModal.jsx
        Footer.jsx
        LiveWaveform.jsx
        Navbar.jsx
        ReportModal.jsx
        VoiceModifierPanel.jsx
      context/
        AuthContext.jsx
      pages/
        AdminDashboardPage.jsx
        AudioRoomPage.jsx
        AuthPage.jsx
        InfoPages.jsx
        LandingPage.jsx
        MatchmakingSetupPage.jsx
        PrivateRoomsPage.jsx
        SettingsPage.jsx
      services/
        api.js
        socket.js
      styles/
        index.css
      utils/
        audioProcessor.js
      App.jsx
      main.jsx
    .env.example
    index.html
    package.json
    vite.config.js
  server/
    src/
      config/
        db.js
        env.js
        iceServers.js
      controllers/
        adminController.js
        authController.js
        configController.js
        reportController.js
        roomController.js
        sessionController.js
        userController.js
      middleware/
        auth.js
        errorHandler.js
        rateLimit.js
      models/
        AnonymousSession.js
        Block.js
        Guideline.js
        Report.js
        Room.js
        User.js
      routes/
        adminRoutes.js
        authRoutes.js
        configRoutes.js
        reportRoutes.js
        roomRoutes.js
        sessionRoutes.js
        userRoutes.js
      services/
        matchmakingService.js
        moderationService.js
        roomService.js
      socket/
        handlers.js
        index.js
      utils/
        anonymousNames.js
        crypto.js
        topics.js
      validators/
        authValidators.js
        reportValidators.js
        roomValidators.js
        sessionValidators.js
        userValidators.js
      app.js
      server.js
    .env.example
    package.json
  .gitignore
  README.md
```

---

## Installation & Setup

### 1. Prerequisites
- **Node.js** v20+ (tested on v22.14.0)
- **MongoDB** (local `mongod` v8.2+ or MongoDB Atlas connection string)

### 2. Install Dependencies
```bash
cd server
npm install

cd ../client
npm install
```

### 3. Environment Variables

Copy `.env.example` to `.env` in both `server/` and `client/`:

**`server/.env`**
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/unheard
JWT_SECRET=replace_with_a_long_random_secret_string
CLIENT_URL=http://localhost:5173
STUN_SERVERS=stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302
TURN_SERVERS=
TURN_USERNAME=
TURN_CREDENTIAL=
ADMIN_EMAIL=admin@unheard.local
ADMIN_PASSWORD=ChangeMeStrongAdminPass123!
```

**`client/.env`**
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

> On startup, the backend automatically connects to MongoDB, creates TTL indexes for anonymous sessions, seeds default community guidelines, and ensures the admin account (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) exists.

---

## Running the Application

**Start the Backend (`server/`):**
```bash
cd server
npm run dev
# or for production: npm start
```

**Start the Frontend (`client/`):**
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Two-Browser Audio Testing Instructions

1. Start both the backend (`http://localhost:5000`) and frontend (`http://localhost:5173`).
2. Open **Browser Window 1** (normal profile) at `http://localhost:5173`.
   - Click **Find Someone to Talk** -> Choose **Guest** -> Select a topic (e.g. *Philosophy*) -> Optionally enable **Subtle Voice Modification** and test the 4s preview -> Click **Find Someone** -> Allow microphone access.
3. Open **Browser Window 2** (Incognito/Private window or a second browser) at `http://localhost:5173`.
   - Click **Ask Someone a Question** -> Choose **Interviewer** -> Select *Philosophy* -> Click **Find Someone** -> Allow microphone access.
4. Both sessions will match in real time, establish a WebRTC audio connection, and display live waveforms.
   - Test **Mute / Unmute**, **Voice Modification** toggle & intensity slider, **Find Another Person**, and **End Call**.
5. To test **Private Rooms**:
   - In Window 1, go to `/rooms` and click **Create Private Room**, then copy the generated invite code (e.g. `ABCD-2345`).
   - In Window 2, go to `/rooms`, paste the invite code, and click **Join Private Room**.

---

## Production Deployment Notes

- **Backend**: Deploy `server/` to Render, Railway, Fly.io, or a VPS behind HTTPS/WSS. Set `NODE_ENV=production`, a strong `JWT_SECRET`, and `CLIENT_URL` pointing to your frontend origin.
- **Frontend**: Run `npm run build` in `client/` and deploy `client/dist/` to Vercel, Netlify, or Cloudflare Pages with `VITE_API_URL` and `VITE_SOCKET_URL` pointing to your HTTPS backend.
- **TURN Server (Recommended for Production)**: Configure a TURN server (e.g. `coturn` or metered TURN) in `TURN_SERVERS`, `TURN_USERNAME`, and `TURN_CREDENTIAL` so users behind symmetric NATs—and users enabling **TURN Relay-Only Mode** in Settings—can connect reliably without exposing direct peer IPs.
- **Email Delivery**: The forgot-password endpoint currently logs reset tokens in development mode; integrate an SMTP/transactional email provider in `authController.js` before public launch.
