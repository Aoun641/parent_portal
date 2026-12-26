// =============================================================================
// 1. SET YOUR FATHER'S CREDENTIALS & 4-DIGIT PASSCODE HERE
// =============================================================================
const PARENT_EMAIL   = "alibanbhan2015@gmail.com";     // <--- Father's Login Email
const PARENT_PASS    = "alibanbhan786";         // <--- Father's Login Password
const PARENT_PIN     = "8382";                 // <--- SET 4-DIGIT PASSCODE HERE (e.g. 1234, 7860, etc.)

// SHARED CHANNEL (Matches Cadet Portal exactly)
const SHARED_ROOM_ID = "private_family_chat_channel_9988";

// =============================================================================
// 2. FIREBASE CONFIGURATION
// =============================================================================
const firebaseConfig = {
    apiKey: "AIzaSyC0OH-tUZUo-rmIcAeqgvHCfe_Tci3-Vrc",
    authDomain: "aounhide.firebaseapp.com",
    databaseURL: "https://aounhide-default-rtdb.firebaseio.com",
    projectId: "aounhide",
    storageBucket: "aounhide.firebasestorage.app",
    messagingSenderId: "287108297596",
    appId: "1:287108297596:web:5a12b7cce6f190c636eaf9"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();

let roomRef = null;
let lastRenderedDate = null;
let audioContext = null;
let enteredPin = "";
let isListening = false;

// DOM Elements
const authScreen = document.getElementById("auth-screen");
const pinScreen = document.getElementById("pin-screen");
const mainApp = document.getElementById("main-app");
const emailInput = document.getElementById("auth-email");
const passInput = document.getElementById("auth-pass");
const authBtn = document.getElementById("auth-btn");
const authError = document.getElementById("auth-error");
const resetBtn = document.getElementById("reset-creds-btn");
const manualLockBtn = document.getElementById("manual-lock-btn");
const cadetStatus = document.getElementById("cadet-status");
const statusDot = document.getElementById("status-dot");
const msgContainer = document.getElementById("message-container");
const msgInput = document.getElementById("message-input");
const sendBtn = document.getElementById("send-btn");

// Pin Elements
const pinDotsContainer = document.getElementById("pin-dots");
const pinError = document.getElementById("pin-error");
const pinKeys = document.querySelectorAll(".pin-key");
const pinDeleteBtn = document.getElementById("pin-delete");

// =============================================================================
// 3. STARTUP & PASSCODE CONTROLLER
// =============================================================================
window.addEventListener("DOMContentLoaded", () => {
    const savedEmail = localStorage.getItem("parent_portal_email");
    const savedPass  = localStorage.getItem("parent_portal_pass");

    // If day 1 credentials exist, show Passcode Lock directly
    if (savedEmail === PARENT_EMAIL.toLowerCase() && savedPass === PARENT_PASS) {
        showPinScreen();
    } else {
        // First-time setup screen
        authScreen.classList.remove("hidden");
    }
});

// Day 1 Activation Button
authBtn.addEventListener("click", () => {
    const enteredEmail = emailInput.value.trim().toLowerCase();
    const enteredPass = passInput.value.trim();

    if (enteredEmail !== PARENT_EMAIL.toLowerCase() || enteredPass !== PARENT_PASS) {
        authError.innerText = "Incorrect credentials. Please verify.";
        authError.classList.remove("hidden");
        return;
    }

    authError.classList.add("hidden");
    localStorage.setItem("parent_portal_email", enteredEmail);
    localStorage.setItem("parent_portal_pass", enteredPass);

    authScreen.classList.add("hidden");
    showPinScreen();
});

// =============================================================================
// 4. REAL 4-DIGIT PIN KEYPAD LOGIC
// =============================================================================
function showPinScreen() {
    enteredPin = "";
    updatePinDots();
    authScreen.classList.add("hidden");
    mainApp.classList.add("hidden");
    pinScreen.classList.remove("hidden");
    pinError.classList.add("opacity-0");
}

pinKeys.forEach(btn => {
    btn.addEventListener("click", () => {
        if (enteredPin.length < 4) {
            enteredPin += btn.getAttribute("data-val");
            updatePinDots();

            if (enteredPin.length === 4) {
                verifyPin();
            }
        }
    });
});

pinDeleteBtn.addEventListener("click", () => {
    if (enteredPin.length > 0) {
        enteredPin = enteredPin.slice(0, -1);
        updatePinDots();
        pinError.classList.add("opacity-0");
    }
});

function updatePinDots() {
    for (let i = 0; i < 4; i++) {
        const dot = document.getElementById(`dot-${i}`);
        if (i < enteredPin.length) {
            dot.className = "w-3.5 h-3.5 rounded-full bg-[#007AFF] border-2 border-[#007AFF] scale-110 transition-all duration-150";
        } else {
            dot.className = "w-3.5 h-3.5 rounded-full border-2 border-slate-300 transition-all duration-150";
        }
    }
}

function verifyPin() {
    if (enteredPin === PARENT_PIN) {
        // Correct Passcode -> Unlock app!
        pinScreen.classList.add("hidden");
        mainApp.classList.remove("hidden");
        enteredPin = "";
        connectToRoom();
    } else {
        // Wrong Passcode -> Shake & Flash Red
        pinDotsContainer.classList.add("shake-animation");
        pinError.classList.remove("opacity-0");

        for (let i = 0; i < 4; i++) {
            const dot = document.getElementById(`dot-${i}`);
            dot.className = "w-3.5 h-3.5 rounded-full bg-rose-500 border-2 border-rose-500";
        }

        setTimeout(() => {
            enteredPin = "";
            pinDotsContainer.classList.remove("shake-animation");
            updatePinDots();
        }, 600);
    }
}

// Auto-Lock when switching apps or locking phone screen
document.addEventListener("visibilitychange", () => {
    if (document.hidden && !mainApp.classList.contains("hidden")) {
        showPinScreen();
    }
});

// Manual Lock (Lock icon in header)
manualLockBtn.addEventListener("click", () => {
    showPinScreen();
});

// Reset Account (Gear icon in header)
resetBtn.addEventListener("click", () => {
    if (confirm("Sign out and reset all credentials on this phone?")) {
        localStorage.removeItem("parent_portal_email");
        localStorage.removeItem("parent_portal_pass");
        location.reload();
    }
});

// =============================================================================
// 5. CHAT CONNECTION & MESSAGING
// =============================================================================
function connectToRoom() {
    if (isListening) return;
    isListening = true;

    roomRef = db.ref("rooms/" + SHARED_ROOM_ID);

    // Track Cadet lab status
    roomRef.child("cadet_online").on("value", (snapshot) => {
        const isOnline = snapshot.val() === true;
        if (isOnline) {
            cadetStatus.innerText = "In Computer Lab (Active Now)";
            cadetStatus.className = "text-[11px] font-semibold text-emerald-500";
            statusDot.className = "w-2 h-2 rounded-full bg-emerald-500 animate-pulse";
        } else {
            cadetStatus.innerText = "Offline (Class / Dorm)";
            cadetStatus.className = "text-[11px] font-medium text-slate-400";
            statusDot.className = "w-2 h-2 rounded-full bg-slate-400";
        }
    });

    listenForMessages();
}

sendBtn.addEventListener("click", sendMessage);
msgInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

function sendMessage() {
    const text = msgInput.value.trim();
    if (!text || !roomRef) return;

    roomRef.child("messages").push({
        sender: "parent",
        text: text,
        timestamp: Date.now()
    });

    msgInput.value = "";
    msgInput.focus();
}

function listenForMessages() {
    let isInitialLoad = true;

    roomRef.child("messages").once("value", () => {
        isInitialLoad = false;
    });

    roomRef.child("messages").on("child_added", (snapshot) => {
        renderMessage(snapshot.val());

        if (!isInitialLoad && snapshot.val().sender === "cadet") {
            playChime();
        }
    });
}

function renderMessage(data) {
    const isParent = data.sender === "parent";
    const dateObj = new Date(data.timestamp);
    const dateStr = dateObj.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
    const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

    // iOS Date Header
    if (lastRenderedDate !== dateStr) {
        lastRenderedDate = dateStr;
        const dateBadge = document.createElement("div");
        dateBadge.className = "flex justify-center my-3";
        dateBadge.innerHTML = `<span class="bg-slate-200/80 text-slate-600 text-[11px] font-medium px-3 py-0.5 rounded-full shadow-sm">${dateStr}</span>`;
        msgContainer.appendChild(dateBadge);
    }

    const msgDiv = document.createElement("div");
    msgDiv.className = `flex flex-col ${isParent ? "items-end" : "items-start"} mb-2.5`;

    msgDiv.innerHTML = `
        <div class="max-w-[78%] px-4 py-2.5 rounded-2xl text-[13.5px] leading-relaxed shadow-sm ${
            isParent 
                ? "bg-[#007AFF] text-white rounded-br-sm" 
                : "bg-white text-slate-800 rounded-bl-sm border border-slate-200/80"
        }">
            <div class="whitespace-pre-wrap break-words">${escapeHTML(data.text)}</div>
            <div class="flex items-center justify-end gap-1 text-[10px] ${isParent ? "text-blue-100" : "text-slate-400"} mt-1">
                <span>${timeStr}</span>
                ${isParent ? '<span class="font-bold text-white">✓✓</span>' : ''}
            </div>
        </div>
    `;

    msgContainer.appendChild(msgDiv);
    msgContainer.scrollTop = msgContainer.scrollHeight;
}

function playChime() {
    try {
        if (!audioContext) {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioContext.state === "suspended") {
            audioContext.resume();
        }
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.connect(gain);
        gain.connect(audioContext.destination);

        osc.type = "sine";
        osc.frequency.setValueAtTime(587.33, audioContext.currentTime);
        osc.frequency.setValueAtTime(880, audioContext.currentTime + 0.1);
        gain.gain.setValueAtTime(0.2, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.4);

        osc.start();
        osc.stop(audioContext.currentTime + 0.4);
    } catch (e) {}
}

function escapeHTML(str) {
    const p = document.createElement("p");
    p.textContent = str;
    return p.innerHTML;
}