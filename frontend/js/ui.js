// ui.js - Handles DOM interactions and UI state

document.addEventListener('DOMContentLoaded', () => {
    // Navigation Logic
    const navBtns = document.querySelectorAll('.nav-btn');
    const sections = document.querySelectorAll('.view-section');

    navBtns.forEach(btn => {
        btn.addEventListener('click', async () => {
            // Remove active from all
            navBtns.forEach(b => b.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));

            // Add active to clicked
            btn.classList.add('active');
            const targetId = btn.getAttribute('data-target');
            document.getElementById(targetId).classList.add('active');
            
            // Fetch DB Logs if History tab is clicked
            if (targetId === 'history-view') {
                const historyList = document.getElementById('history-list');
                const visionHistoryList = document.getElementById('vision-history-list');
                historyList.innerHTML = '<li>Loading AI logs...</li>';
                visionHistoryList.innerHTML = '<li>Loading face detection history...</li>';

                if (window.API && window.API.getHistory) {
                    const logs = await window.API.getHistory();
                    historyList.innerHTML = '';
                    if (logs.length === 0) {
                        historyList.innerHTML = '<li>No system logs found in Database.</li>';
                    }
                    logs.forEach(log => {
                        const li = document.createElement('li');
                        li.textContent = `[${new Date(log.timestamp).toLocaleString()}] ${log.role.toUpperCase()}: ${log.message}`;
                        historyList.appendChild(li);
                    });
                }

                if (window.API && window.API.getVisionHistory) {
                    const visionLogs = await window.API.getVisionHistory();
                    visionHistoryList.innerHTML = '';
                    if (visionLogs.length === 0) {
                        visionHistoryList.innerHTML = '<li>No face detection logs found.</li>';
                    }
                    visionLogs.forEach(log => {
                        const li = document.createElement('li');
                        li.innerHTML = `<strong>${new Date(log.timestamp).toLocaleString()}</strong> — Age: ${log.age || 'N/A'}, Emotion: ${log.emotion || 'N/A'}, Confidence: ${log.confidence || 0}%`;
                        visionHistoryList.appendChild(li);
                    });
                }
            }
        });
    });

    // Logout logic
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('jarvis_token');
            localStorage.removeItem('jarvis_user');
            window.location.href = 'index.html';
        });
    }

    // Load user profile
    const userStr = localStorage.getItem('jarvis_user');
    if (userStr) {
        try {
            const user = JSON.parse(userStr);
            if(document.getElementById('display-name')) {
                document.getElementById('display-name').textContent = user.name || 'Sir';
            }
        } catch (e) {
            console.error(e);
        }
    } else {
        // If not logged in and on app.html, redirect to index
        if(window.location.pathname.includes('app.html')) {
            window.location.href = 'index.html';
        }
    }
});

// UI Helper Functions
window.UI = {
    addMessage: (text, sender = 'user') => {
        const chatBox = document.getElementById('chat-box');
        if (!chatBox) return;

        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${sender}`;
        
        let avatarHTML = '';
        if (sender === 'ai') {
            avatarHTML = `<div class="avatar"><div class="jarvis-core micro"></div></div>`;
        } else {
            avatarHTML = `<div class="avatar"><i class="fas fa-user-circle fa-2x"></i></div>`;
        }

        msgDiv.innerHTML = `
            ${avatarHTML}
            <div class="bubble"></div>
        `;

        chatBox.appendChild(msgDiv);
        
        // Typing effect
        const bubble = msgDiv.querySelector('.bubble');
        if (sender === 'ai') {
            window.UI.typeWriter(bubble, text);
        } else {
            bubble.textContent = text;
        }

        chatBox.scrollTop = chatBox.scrollHeight;
    },

    typeWriter: (element, text, speed = 20) => {
        let i = 0;
        element.innerHTML = '';
        function type() {
            if (i < text.length) {
                element.innerHTML += text.charAt(i);
                i++;
                setTimeout(type, speed);
                // Auto scroll while typing
                const chatBox = document.getElementById('chat-box');
                chatBox.scrollTop = chatBox.scrollHeight;
            }
        }
        type();
    },

    toggleSoundWave: (isActive) => {
        const wave = document.getElementById('ai-sound-wave');
        if (wave) {
            if (isActive) {
                wave.classList.add('active');
            } else {
                wave.classList.remove('active');
            }
        }
    },

    toggleListening: (isListening) => {
        const indicator = document.getElementById('listening-indicator');
        const micBtn = document.getElementById('mic-btn');
        if (indicator && micBtn) {
            if (isListening) {
                indicator.classList.remove('hidden');
                micBtn.style.color = 'var(--error)'; // Red when listening
            } else {
                indicator.classList.add('hidden');
                micBtn.style.color = '#fff';
            }
        }
    }
};
