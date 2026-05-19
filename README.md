# Jarvis AI Virtual Assistant

A Pro Level AI Virtual Assistant web application featuring a futuristic Jarvis-like UI, voice recognition, face/emotion detection, and a Node.js/MongoDB backend integrated with the Gemini API.

## Features
- Futuristic UI with glassmorphism and neon effects.
- User Authentication (JWT + MongoDB).
- Voice Recognition and Text-to-Speech (Web Speech API).
- AI Chatbot Integration via Google Gemini API.
- Face and Emotion Detection using face-api.js.
- Local system commands (YouTube, Weather, etc).

## Requirements
- Node.js (v16+)
- MongoDB (Local or Atlas)
- Google Gemini API Key

## Installation Steps

1. **Clone the repository:**
   \`\`\`bash
   git clone <repository_url>
   cd jarvis-ai
   \`\`\`

2. **Backend Setup:**
   Navigate to the backend directory and install dependencies:
   \`\`\`bash
   cd backend
   npm install
   \`\`\`

3. **Environment Variables:**
   Copy the `.env.example` file to `.env` in the root directory:
   \`\`\`bash
   cp .env.example .env
   \`\`\`
   Edit `.env` and add your `MONGO_URI`, `JWT_SECRET`, and `GEMINI_API_KEY`.

4. **Start the Backend:**
   From the `backend` directory, run:
   \`\`\`bash
   npm run dev
   \`\`\`
   The API will run on \`http://localhost:5000\`.

5. **Frontend Setup:**
   Simply serve the `frontend` folder using a static web server. You can use VS Code Live Server or python:
   \`\`\`bash
   cd ../frontend
   python -m http.server 8000
   \`\`\`
   Visit \`http://localhost:8000\` in your browser (preferably Chrome for Web Speech API support).

## Notes
- To use the webcam for face detection and voice commands consistently, you should access the frontend via \`localhost\` or \`127.0.0.1\` to bypass strict browser security requirements for microphone/camera access.
- Ensure the backend is running before attempting to authenticate or use the AI features.
