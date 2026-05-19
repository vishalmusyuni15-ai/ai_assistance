// face.js - Professional real-time face analytics using face-api.js

class FaceVision {
    constructor() {
        this.video = document.getElementById('webcam');
        this.canvas = document.getElementById('overlay-canvas');
        this.btn = document.getElementById('start-vision-btn');
        this.scanBtn = document.getElementById('scan-face-btn');
        this.statusEl = document.getElementById('vision-status');
        this.permissionHint = document.getElementById('camera-permission');
        this.loadingIndicator = document.getElementById('camera-loading');
        this.scanOverlay = document.getElementById('scan-overlay');
        this.summaryElements = {
            name: document.getElementById('display-name-card'),
            age: document.getElementById('display-age'),
            gender: document.getElementById('display-gender'),
            emotion: document.getElementById('display-emotion'),
            confidence: document.getElementById('display-confidence'),
            smile: document.getElementById('display-smile'),
            eyeContact: document.getElementById('display-eyecontact'),
            direction: document.getElementById('display-direction')
        };

        this.isInitialized = false;
        this.stream = null;
        this.interval = null;
        this.latestDetection = null;
        this.userName = this.extractUserName();

        if (this.btn) {
            this.btn.addEventListener('click', () => this.toggleVision());
        }
        if (this.scanBtn) {
            this.scanBtn.addEventListener('click', () => this.scanFace());
        }
    }

    extractUserName() {
        const userString = localStorage.getItem('jarvis_user');
        if (!userString) return 'User';
        try {
            const user = JSON.parse(userString);
            return user.name || 'User';
        } catch (err) {
            return 'User';
        }
    }

    async loadModels() {
        try {
            this.setLoading(true, 'Loading visual AI models...');
            this.btn.disabled = true;

            const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model/';

            await Promise.all([
                faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
                faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
                faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
                faceapi.nets.ageGenderNet.loadFromUri(MODEL_URL)
            ]);

            this.isInitialized = true;
            this.setStatus('Models ready. Starting camera...');
            this.startVideo();
        } catch (err) {
            console.error('Error loading models:', err);
            this.setStatus('Failed to load vision models.');
            this.setLoading(false);
            this.btn.disabled = false;
        }
    }

    toggleVision() {
        if (!this.isInitialized) {
            this.loadModels();
        } else if (this.stream) {
            this.stopVideo();
        } else {
            this.startVideo();
        }
    }

    async startVideo() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            this.setStatus('Camera API not supported in this browser.');
            return;
        }

        try {
            this.setLoading(true, 'Requesting camera permission...');
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
            this.stream = stream;
            this.video.srcObject = stream;
            this.video.onplaying = () => this.startDetection();
            this.btn.textContent = 'Stop Camera';
            this.btn.classList.add('active-vision');
            this.setStatus('Camera active. Scanning face...');
            this.permissionHint.textContent = 'Face camera ready. Keep your face centered.';
        } catch (err) {
            console.error('Camera access error:', err);
            this.setStatus('Camera permission denied or unavailable.');
            this.permissionHint.textContent = 'Please allow camera access in your browser settings.';
            this.setLoading(false);
            this.btn.disabled = false;
        }
    }

    stopVideo() {
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
            this.video.srcObject = null;
        }
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }

        const ctx = this.canvas.getContext('2d');
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        this.btn.textContent = 'Start Camera';
        this.btn.classList.remove('active-vision');
        this.setStatus('Camera offline.');
        this.setLoading(false);
        this.updateSummary(null);
    }

    startDetection() {
        if (this.interval) clearInterval(this.interval);
        const displaySize = { width: this.video.clientWidth, height: this.video.clientHeight };
        this.canvas.width = displaySize.width;
        this.canvas.height = displaySize.height;
        faceapi.matchDimensions(this.canvas, displaySize);

        this.interval = setInterval(async () => {
            if (!this.video || this.video.paused || this.video.ended) return;

            const detection = await faceapi.detectSingleFace(this.video, new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.35 }))
                .withFaceLandmarks()
                .withFaceExpressions()
                .withAgeAndGender();

            const context = this.canvas.getContext('2d');
            context.clearRect(0, 0, this.canvas.width, this.canvas.height);

            if (!detection) {
                this.setStatus('No face detected. Please center your face.');
                this.updateSummary(null);
                return;
            }

            const resized = faceapi.resizeResults(detection, displaySize);
            this.drawDetection(resized);
            this.latestDetection = this.formatDetection(resized);
            this.updateSummary(this.latestDetection);
            this.setStatus(`Face detected • ${this.latestDetection.confidence}%`);
            this.setLoading(false);
        }, 200);
    }

    formatDetection(detection) {
        const expressions = detection.expressions || {};
        const dominantEmotion = Object.keys(expressions).reduce((a, b) => expressions[a] > expressions[b] ? a : b, 'neutral');
        const score = detection.detection?.score || 0;
        const age = detection.age ? Math.round(detection.age) : 0;
        const gender = detection.gender ? detection.gender.charAt(0).toUpperCase() + detection.gender.slice(1) : 'Unknown';
        const direction = this.estimateDirection(detection);
        const eyeContact = this.estimateEyeContact(direction);
        const smile = expressions.happy >= 0.75 ? 'High' : expressions.happy >= 0.4 ? 'Medium' : 'Low';

        return {
            name: this.userName,
            age,
            gender,
            emotion: dominantEmotion.charAt(0).toUpperCase() + dominantEmotion.slice(1),
            confidence: Math.round(score * 100),
            smile,
            eyeContact,
            direction,
            rawData: {
                landmarks: detection.landmarks.positions.map(p => ({ x: p.x, y: p.y })),
                expressions,
                age: detection.age,
                gender: detection.gender,
                score
            }
        };
    }

    estimateDirection(detection) {
        const box = detection.detection.box;
        const nose = detection.landmarks.getNose()[3];
        const centerX = box.x + box.width / 2;
        const offset = nose.x - centerX;
        const threshold = box.width * 0.12;

        if (offset > threshold) return 'Right';
        if (offset < -threshold) return 'Left';
        return 'Front';
    }

    estimateEyeContact(direction) {
        if (direction === 'Front') return 'Yes';
        return 'No';
    }

    drawDetection(detection) {
        const drawBox = new faceapi.draw.DrawBox(detection.detection.box, {
            label: `${detection.gender || 'Unknown'} • ${Math.round(detection.age || 0)} yrs`,
            lineWidth: 3,
            boxColor: '#00f3ff'
        });
        drawBox.draw(this.canvas);

        const drawLandmarks = new faceapi.draw.DrawFaceLandmarks(detection.landmarks, { lineWidth: 2, drawLines: true, color: '#00ffd6' });
        drawLandmarks.draw(this.canvas);
    }

    updateSummary(data) {
        if (!data) {
            Object.keys(this.summaryElements).forEach(key => {
                if (this.summaryElements[key]) this.summaryElements[key].textContent = key === 'name' ? this.userName : '--';
            });
            this.scanOverlay?.classList.remove('active');
            return;
        }

        this.summaryElements.name.textContent = data.name || this.userName;
        this.summaryElements.age.textContent = data.age || '--';
        this.summaryElements.gender.textContent = data.gender || '--';
        this.summaryElements.emotion.textContent = data.emotion || '--';
        this.summaryElements.confidence.textContent = `${data.confidence || 0}%`;
        this.summaryElements.smile.textContent = data.smile || '--';
        this.summaryElements.eyeContact.textContent = data.eyeContact || '--';
        this.summaryElements.direction.textContent = data.direction || '--';
        this.scanOverlay?.classList.add('active');
    }

    setStatus(text) {
        if (this.statusEl) this.statusEl.textContent = text;
    }

    setLoading(isLoading, text = '') {
        if (!this.loadingIndicator) return;
        if (isLoading) {
            this.loadingIndicator.classList.remove('hidden');
            this.loadingIndicator.querySelector('p').textContent = text;
        } else {
            this.loadingIndicator.classList.add('hidden');
        }
    }

    speak(text) {
        if (!window.speechSynthesis) return;
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        utterance.pitch = 1.05;
        utterance.rate = 1;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
    }

    speakFaceSummary() {
        if (!this.latestDetection) {
            this.setStatus('No face data available to speak.');
            return;
        }

        const summary = `You look ${this.latestDetection.emotion.toLowerCase()} today. Estimated age is ${this.latestDetection.age}. Gender is ${this.latestDetection.gender}. Smile level is ${this.latestDetection.smile}. Eye contact is ${this.latestDetection.eyeContact}. Face direction is ${this.latestDetection.direction}.`;
        this.speak(summary);
    }

    async saveDetection(data) {
        if (!window.API || !window.API.saveVisionHistory) return;

        try {
            await window.API.saveVisionHistory({
                name: data.name,
                age: data.age,
                gender: data.gender,
                emotion: data.emotion,
                confidence: data.confidence,
                smile: data.smile,
                eyeContact: data.eyeContact,
                direction: data.direction,
                rawData: data.rawData
            });
        } catch (err) {
            console.error('Error saving vision history:', err);
        }
    }

    async scanFace() {
        if (!this.latestDetection) {
            this.setStatus('Please align your face in the frame and try again.');
            this.speak('I cannot scan yet. Please position your face in front of the camera.');
            return;
        }

        this.speakFaceSummary();
        this.setStatus('Scan complete. Saving detection record...');
        await this.saveDetection(this.latestDetection);
        this.setStatus('Face scan saved to history.');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.includes('app.html')) {
        window.faceVision = new FaceVision();
    }
});
