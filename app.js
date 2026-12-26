// YOUR OFFICIAL FIREBASE KEYS
const firebaseConfig = {
    apiKey: "AIzaSyC0OH-tUZUo-rmIcAeqgvHCfe_Tci3-Vrc",
    authDomain: "aounhide.firebaseapp.com",
    databaseURL: "https://aounhide-default-rtdb.firebaseio.com",
    projectId: "aounhide",
    storageBucket: "aounhide.firebasestorage.app",
    messagingSenderId: "287108297596",
    appId: "1:287108297596:web:5a12b7cce6f190c636eaf9"
};

// Initialize Firebase Cloud
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

let roomRef = null;
let lastRenderedDate = null;

function playMessageChime() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.25);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.25);
    } catch (e) {}
}

function getFormattedTime(date = new Date()) {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function getFormattedDayDate(date = new Date()) {
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
        return "Today";
    }
    return date.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short' });
}

function checkAndInjectDateSeparator(container, date = new Date()) {
    const dateStr = date.toDateString();
    if (lastRenderedDate !== dateStr) {
        lastRenderedDate = dateStr;
        const separator = document.createElement('div');
        separator.className = 'text-center my-3';
        separator.innerHTML = `
            <span class="bg-slate-800/80 text-slate-400 text-[11px] font-semibold px-3 py-1 rounded-full shadow-sm border border-slate-700/50">
                ${getFormattedDayDate(date)}
            </span>
        `;
        container.appendChild(separator);
    }
}

// Auto-Login logic (Persists forever on phone)
window.addEventListener('DOMContentLoaded', () => {
    const savedEmail = localStorage.getItem('cadetlink_parent_email');
    const savedPass = localStorage.getItem('cadetlink_parent_pass');

    if (savedEmail && savedPass) {
        document.getElementById('login-screen').classList.add('hidden');
        connectToCloudRoom(savedEmail, savedPass);
    }

    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch(err => console.log(err));
    }
});

function saveAndLogin() {
    const email = document.getElementById('parent-email').value.trim().toLowerCase();
    const pass = document.getElementById('parent-pass').value.trim();

    if (!email || !pass) {
        alert("Please enter both the Family Email and Secret Passkey.");
        return;
    }

    localStorage.setItem('cadetlink_parent_email', email);
    localStorage.setItem('cadetlink_parent_pass', pass);
    document.getElementById('login-screen').classList.add('hidden');
    connectToCloudRoom(email, pass);
}

function connectToCloudRoom(email, pass) {
    const cleanRoomKey = btoa(email + ":::" + pass).replace(/[/+=]/g, "_");
    roomRef = db.ref("rooms/" + cleanRoomKey);

    // 1. Live Status: Did Cadet enter or leave the computer lab?
    roomRef.child("cadet_online").on("value", (snapshot) => {
        const isOnline = snapshot.val() === true;
        updateCadetStatus(isOnline);
    });

    // 2. Real-Time Messages from Cadet
    const stream = document.getElementById('chat-stream');
    roomRef.child("messages").on("child_added", (snapshot) => {
        const msg = snapshot.val();
        checkAndInjectDateSeparator(stream, new Date(msg.timestamp || Date.now()));
        if (msg.sender === "cadet") {
            appendMessage(msg.text, 'cadet', msg.time);
        }
    });
}

function updateCadetStatus(isOnline) {
    const dot = document.getElementById('cadet-status-dot');
    const text = document.getElementById('cadet-status-text');

    if (isOnline) {
        dot.className = "absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 border-2 border-slate-900 rounded-full animate-pulse";
        text.innerHTML = `<span>●</span> <span>In Computer Lab (Active Now)</span>`;
        text.className = "text-[11px] text-emerald-400 font-medium flex items-center space-x-1";
    } else {
        dot.className = "absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-slate-500 border-2 border-slate-900 rounded-full";
        text.innerHTML = `<span>○</span> <span>Offline (In Parade / Barracks)</span>`;
        text.className = "text-[11px] text-slate-400 font-medium flex items-center space-x-1";
    }
}

function sendParentMessage(e) {
    if (e) e.preventDefault();
    const input = document.getElementById('parent-input');
    const text = input.value.trim();
    if (!text || !roomRef) return;

    const now = new Date();
    const timeStr = getFormattedTime(now);

    roomRef.child("messages").push({
        sender: "parent",
        text: text,
        time: timeStr,
        timestamp: Date.now()
    });

    appendMessage(text, 'parent', timeStr);
    input.value = '';
}

function quickReply(text) {
    if (!roomRef) return;
    const now = new Date();
    const timeStr = getFormattedTime(now);

    roomRef.child("messages").push({
        sender: "parent",
        text: text,
        time: timeStr,
        timestamp: Date.now()
    });

    appendMessage(text, 'parent', timeStr);
}

function appendMessage(text, sender, timeStr) {
    const stream = document.getElementById('chat-stream');
    checkAndInjectDateSeparator(stream);

    const div = document.createElement('div');

    if (sender === 'parent') {
        div.className = "flex flex-col items-end self-end max-w-[85%]";
        div.innerHTML = `
            <div class="bg-blue-600 rounded-2xl rounded-tr-xs px-4 py-2.5 text-sm text-white shadow-md shadow-blue-900/20 leading-relaxed">
                ${escapeHTML(text)}
            </div>
            <div class="flex items-center space-x-1 mt-1 mr-1">
                <span class="text-[10px] text-slate-400">${timeStr}</span>
                <span class="text-blue-400 font-bold text-xs">✓✓</span>
            </div>
        `;
    } else {
        div.className = "flex flex-col items-start max-w-[85%]";
        div.innerHTML = `
            <div class="bg-slate-800 border border-slate-700/60 rounded-2xl rounded-tl-xs px-4 py-2.5 text-sm text-slate-100 shadow-sm leading-relaxed">
                ${escapeHTML(text)}
            </div>
            <span class="text-[10px] text-slate-500 mt-1 ml-1">${timeStr}</span>
        `;
        playMessageChime();
    }

    stream.appendChild(div);
    stream.scrollTop = stream.scrollHeight;
}

function logoutPrompt() {
    if (confirm("Do you want to reset the connection on this phone?")) {
        localStorage.clear();
        location.reload();
    }
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag));
}