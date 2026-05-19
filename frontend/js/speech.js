// speech.js - Web Speech API implementation (Speech to Text & Text to Speech)

class SpeechService {
    constructor() {
        this.recognition = null;
        this.synthesis = window.speechSynthesis;
        this.isListening = false;
        this.voices = [];
        this.jarvisVoice = null;

        this.init();
    }

    init() {
        // Load Voices
        this.synthesis.onvoiceschanged = () => {
            this.voices = this.synthesis.getVoices();
            // Try to find a good English voice (preferably UK/Google UK for Jarvis feel)
            this.jarvisVoice = this.voices.find(v => v.name.includes('Google UK English Male')) || 
                               this.voices.find(v => v.lang === 'en-GB' || v.lang === 'en-US');
        };

        // Initialize Speech Recognition
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            this.recognition = new SpeechRecognition();
            this.recognition.continuous = false; // We use false and auto-restart for better control
            this.recognition.interimResults = false;
            // Supports Hindi + English mixed language effectively
            this.recognition.lang = 'en-IN';

            this.recognition.onstart = () => {
                this.isListening = true;
                if(window.UI) window.UI.toggleListening(true);
            };

            this.recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript.toLowerCase();
                console.log("Recognized:", transcript);
                this.handleCommand(transcript);
            };

            this.recognition.onerror = (event) => {
                console.error("Speech Recognition Error:", event.error);
                this.isListening = false;
                if(window.UI) window.UI.toggleListening(false);
            };

            this.recognition.onend = () => {
                this.isListening = false;
                if(window.UI) window.UI.toggleListening(false);
                
                // Keep continuous listening active - Prevent speech recognition from stopping early
                if (!this.manualStop) {
                    this.startListening();
                }
            };
        } else {
            console.warn("Speech Recognition API not supported in this browser.");
        }

        this.setupUI();
    }

    setupUI() {
        const micBtn = document.getElementById('mic-btn');
        const chatInput = document.getElementById('chat-input');
        const sendBtn = document.getElementById('send-btn');

        if (micBtn) {
            micBtn.addEventListener('click', () => {
                if (this.isListening) {
                    this.stopListening();
                } else {
                    this.startListening();
                }
            });
        }

        const handleSend = () => {
            if (chatInput.value.trim() !== '') {
                this.handleCommand(chatInput.value);
                chatInput.value = '';
            }
        };

        const randomSearchBtn = document.getElementById('random-search-btn');
        if (randomSearchBtn) {
            randomSearchBtn.addEventListener('click', () => {
                if (chatInput.value.trim() !== '') {
                    this.handleCommand(`random search ${chatInput.value.trim()}`);
                    chatInput.value = '';
                } else {
                    this.handleCommand('random search');
                }
            });
        }

        if (sendBtn) sendBtn.addEventListener('click', handleSend);
        if (chatInput) {
            chatInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') handleSend();
            });
        }
    }

    startListening() {
        this.manualStop = false;
        if (this.recognition && !this.isListening) {
            try {
                this.recognition.start();
            } catch(e) { console.error(e); }
        }
    }

    stopListening() {
        this.manualStop = true;
        if (this.recognition && this.isListening) {
            this.recognition.stop();
        }
    }

    speak(text) {
        if (!this.synthesis) return;
        
        // Stop current speech
        this.synthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        if (this.jarvisVoice) utterance.voice = this.jarvisVoice;
        utterance.pitch = 1;
        utterance.rate = 1.0;

        utterance.onstart = () => { if(window.UI) window.UI.toggleSoundWave(true); };
        utterance.onend = () => { if(window.UI) window.UI.toggleSoundWave(false); };
        utterance.onerror = () => { if(window.UI) window.UI.toggleSoundWave(false); };

        this.synthesis.speak(utterance);
    }

    async handleCommand(text) {
        if(window.UI) window.UI.addMessage(text, 'user');
        
        // Local Command Handling (Browser specific actions)
        if (this.processLocalCommand(text)) {
            return;
        }

        // If not a local command, send to Backend API (Gemini)
        if (window.API) {
            try {
                const data = await window.API.askGemini(text);
                
                // Fallback to web search if the Gemini API is missing or fails
                const responseText = data.response || '';
                const fallbackUrl = data.fallbackSearchUrl || `https://www.google.com/search?q=${encodeURIComponent(text)}`;
                if (!responseText || responseText.includes("Error from AI Server") || responseText.includes("API Key not initialized") || responseText.includes("Server error") || responseText.includes("AIError") || responseText.includes("FetchError") || responseText.includes("cognitive processors are currently offline") || responseText.includes("offline")) {
                    const fallbackText = "My AI cognitive processors are offline due to API issues. Searching the web for you, Sir.";
                    this.executeLocal(fallbackText, fallbackUrl);
                } else {
                    if(window.UI) window.UI.addMessage(responseText, 'ai');
                    this.speak(responseText);
                }
            } catch(e) {
                const fallbackText = "Server se connection nahi ho raha. Main Google par search kar rahi hoon, Sir.";
                this.executeLocal(fallbackText, `https://www.google.com/search?q=${encodeURIComponent(text)}`);
            }
        } else {
            const fallbackText = "Backend API is not available. Searching the web directly, Sir.";
            this.executeLocal(fallbackText, `https://www.google.com/search?q=${encodeURIComponent(text)}`);
        }
    }

    processLocalCommand(text) {
        const lower = text.toLowerCase();
        
        // Open commands
        const openMap = {
            'open youtube': ['Opening YouTube, Sir.', 'https://www.youtube.com'],
            'open google': ['Opening Google, Sir.', 'https://www.google.com'],
            'open instagram': ['Opening Instagram, Sir.', 'https://www.instagram.com'],
            'open whatsapp': ['Opening WhatsApp, Sir.', 'https://web.whatsapp.com'],
            'open twitter': ['Opening Twitter, Sir.', 'https://twitter.com'],
            'open x': ['Opening X, Sir.', 'https://twitter.com'],
            'open facebook': ['Opening Facebook, Sir.', 'https://www.facebook.com'],
            'open github': ['Opening GitHub, Sir.', 'https://github.com'],
            'open linkedin': ['Opening LinkedIn, Sir.', 'https://www.linkedin.com'],
            'open gmail': ['Opening Gmail, Sir.', 'https://mail.google.com'],
            'open netflix': ['Opening Netflix, Sir.', 'https://www.netflix.com'],
            'open reddit': ['Opening Reddit, Sir.', 'https://www.reddit.com'],
            'open amazon': ['Opening Amazon, Sir.', 'https://www.amazon.com'],
            'open stack overflow': ['Opening Stack Overflow, Sir.', 'https://stackoverflow.com'],
            'open stackoverflow': ['Opening Stack Overflow, Sir.', 'https://stackoverflow.com'],
            'open calculator': ['Opening Calculator, Sir.', 'calculator://'],
            'start calculator': ['Opening Calculator, Sir.', 'calculator://']
        };

        for (const phrase in openMap) {
            if (lower.includes(phrase)) {
                const [speech, url] = openMap[phrase];
                this.executeLocal(speech, url);
                return true;
            }
        }

        // Camera and face scan commands
        if (/start camera|start vision|start video|open camera|camera on/.test(lower)) {
            if (window.faceVision) {
                this.executeLocal('Starting camera, Sir.', '');
                if (!window.faceVision.isInitialized) {
                    window.faceVision.loadModels();
                } else {
                    window.faceVision.startVideo();
                }
            } else {
                this.executeLocal('Vision module is loading. Please wait, Sir.', '');
            }
            return true;
        }

        if (/stop camera|stop vision|stop video|camera off/.test(lower)) {
            if (window.faceVision) {
                window.faceVision.stopVideo();
                this.executeLocal('Stopping the camera, Sir.', '');
            } else {
                this.executeLocal('No camera module available to stop, Sir.', '');
            }
            return true;
        }

        if (/scan my face|scan face|detect face|face scan/.test(lower)) {
            if (window.faceVision) {
                this.executeLocal('Scanning your face now, Sir.', '');
                window.faceVision.scanFace();
            } else {
                this.executeLocal('Vision module is unavailable, Sir.', '');
            }
            return true;
        }

        // Random Search command
        const randomSearchMatch = lower.match(/^(random search|search random|search randomly)(?: for)?\s*(.*)$/);
        if (randomSearchMatch) {
            const query = randomSearchMatch[2].trim();
            const randomQueries = [
                'latest technology news',
                'top world headlines',
                'best AI tools 2026',
                'funny videos',
                'popular startup ideas',
                'today cricket score',
                'random science facts',
                'new music releases',
                'healthy recipes',
                'programming tutorials'
            ];
            const searchQuery = query.length === 0
                ? randomQueries[Math.floor(Math.random() * randomQueries.length)]
                : query;

            // If the user provided a direct question (e.g., "what is javascript"), prefer asking the AI first.
            if (query.length > 0 && /^(what is|who is|define|what are|explain)\b/.test(query)) {
                // Start async AI lookup but return true synchronously to stop further processing.
                this.handleRandomSearch(query);
                return true;
            }

            this.executeLocal(
                query.length === 0
                    ? `Performing a random search for ${searchQuery}, Sir.`
                    : `Searching the web for ${searchQuery}, Sir.`,
                `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`
            );
            return true;
        }

        // Web Search command
        if (/^(search|google|search for|find)\s+/.test(lower)) {
            const query = lower.replace(/^(search|google|search for|find)\s+/, '').trim();
            if (query.length === 0) {
                this.executeLocal('Please tell me what to search for, Sir.', 'https://www.google.com');
            } else {
                this.executeLocal(`Searching the web for ${query}, Sir.`, `https://www.google.com/search?q=${encodeURIComponent(query)}`);
            }
            return true;
        }

        // Utilities
        if (lower.includes('what is the time') || lower.includes('tell me the time') || lower.includes('time batao') || lower.includes('kya time') || lower.includes('current time')) {
            const now = new Date();
            const time = now.toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
            });
            const response = `The current time is ${time}`;
            if(window.UI) window.UI.addMessage(response, 'ai');
            this.speak(response);
            return true;
        }
        if (lower.includes('what is the date') || lower.includes('today\'s date') || lower.includes('aaj ki date') || lower.includes('date batao')) {
            const date = new Date().toLocaleDateString('en-IN', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
            const response = `Today's date is ${date}`;
            if(window.UI) window.UI.addMessage(response, 'ai');
            this.speak(response);
            return true;
        }

        // Play music (simple youtube search)
        if (lower.startsWith('play ')) {
            const song = lower.replace('play ', '');
            this.executeLocal(`Playing ${song} on YouTube.`, `https://www.youtube.com/results?search_query=${encodeURIComponent(song)}`);
            return true;
        }

        return false;
    }

    executeLocal(responseText, url) {
        if(window.UI) window.UI.addMessage(responseText, 'ai');
        this.speak(responseText);
        if (!url) return;
        setTimeout(() => {
            const newWindow = window.open(url, '_blank');
            if (!newWindow) {
                // Fallback if browser blocks popups
                window.location.href = url;
            }
        }, 1500);
    }

    // Async handler for random-search when the query looks like a direct question.
    async handleRandomSearch(query) {
        if (!window.API || !window.API.askGemini) {
            this.executeLocal(`Searching the web for ${query}, Sir.`, `https://www.google.com/search?q=${encodeURIComponent(query)}`);
            return;
        }

        try {
            if(window.UI) window.UI.addMessage(`Asking my AI for: ${query}`, 'user');
            const data = await window.API.askGemini(query);
            const responseText = data && (data.response || data.result || data.text) ? (data.response || data.result || data.text) : '';

            const fallbackUrl = data.fallbackSearchUrl || `https://www.google.com/search?q=${encodeURIComponent(query)}`;
            if (!responseText || data.aiError) {
                // Fallback to web search
                this.executeLocal(`I couldn't get a clear AI answer. Searching the web for ${query}, Sir.`, fallbackUrl);
            } else {
                if(window.UI) window.UI.addMessage(responseText, 'ai');
                this.speak(responseText);
            }
        } catch (err) {
            console.error('Random AI search error:', err);
            this.executeLocal(`Encountered an error. Searching the web for ${query}, Sir.`, `https://www.google.com/search?q=${encodeURIComponent(query)}`);
        }
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    if(window.location.pathname.includes('app.html')) {
        window.speechService = new SpeechService();
    }
});
