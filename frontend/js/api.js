// api.js - Handles backend communication and authentication

const API_BASE = 'http://localhost:5001/api';

// --- Authentication Logic ---
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');

if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        
        try {
            const res = await fetch(`${API_BASE}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            
            if (data.token) {
                localStorage.setItem('jarvis_token', data.token);
                localStorage.setItem('jarvis_user', JSON.stringify(data.user));
                window.location.href = 'app.html';
            } else {
                alert(data.message || 'Login failed');
            }
        } catch (err) {
            console.error('Login error:', err);
            alert('Server error. Please ensure backend is running.');
        }
    });
}

if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;
        
        try {
            const res = await fetch(`${API_BASE}/auth/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password })
            });
            const data = await res.json();
            
            if (data.token) {
                localStorage.setItem('jarvis_token', data.token);
                localStorage.setItem('jarvis_user', JSON.stringify(data.user));
                window.location.href = 'app.html';
            } else {
                alert(data.message || 'Signup failed');
            }
        } catch (err) {
            console.error('Signup error:', err);
            alert('Server error. Please ensure backend is running.');
        }
    });
}

// --- API Calls for App ---
window.API = {
    askGemini: async (question) => {
        const token = localStorage.getItem('jarvis_token');
        if (!token) return { response: 'Authentication error. Please login again.' };

        try {
            const res = await fetch(`${API_BASE}/ai/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ message: question })
            });
            const data = await res.json();
            return data;
        } catch (err) {
            console.error('Gemini API fetch error:', err);
            return { response: 'Network error. Cannot reach JARVIS core.' };
        }
    },
    saveVisionHistory: async (entry) => {
        const token = localStorage.getItem('jarvis_token');
        if (!token) return null;

        try {
            const res = await fetch(`${API_BASE}/vision`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(entry)
            });
            if (!res.ok) return null;
            return await res.json();
        } catch (err) {
            console.error('Vision history save error:', err);
            return null;
        }
    },
    getVisionHistory: async () => {
        const token = localStorage.getItem('jarvis_token');
        if (!token) return [];

        try {
            const res = await fetch(`${API_BASE}/vision/history`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) return [];
            return await res.json();
        } catch (err) {
            console.error('Vision history fetch error:', err);
            return [];
        }
    },
    getHistory: async () => {
        const token = localStorage.getItem('jarvis_token');
        if (!token) return [];
        try {
            const res = await fetch(`${API_BASE}/ai/history`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) return [];
            return await res.json();
        } catch(err) {
            return [];
        }
    }
};
