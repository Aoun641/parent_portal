// =============================================================================
// 1. CREDENTIALS & PASSCODE
// =============================================================================
const PARENT_EMAIL   = "father@gmail.com";
const PARENT_PASS    = "Father2025!";
const PARENT_PIN     = "1234"; // 4-digit Passcode
const SHARED_ROOM_ID = "private_family_chat_channel_9988";

// =============================================================================
// 2. FIREBASE INITIALIZATION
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

try {
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }
} catch (e) {
    console.error("Firebase init:", e);
}
const db = firebase.database();

let roomRef = null;
let lastRenderedDate = null;
let audioContext = null;
let ringtoneInterval = null;
let enteredPin = "";
let isListening = false;

// WebRTC Engine Variables
let peerConnection = null;
let localStream = null;
let callTimerInterval = null;
let callSeconds = 0;
let currentCallType = "video";

const rtcConfig = {
    iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" }
    ]
};

// DOM Elements
const authScreen = document.getElementById("auth-screen");
const pinScreen = document.getElementById("pin-screen");
const mainApp = document.getElementById("main-app");
const emailInput = document.getElementById("auth-email");
const passInput = document.getElementById("auth-pass");
const authBtn = document.getElementById("auth-btn");
const authError = document.getElementById("auth-error");
const manualLockBtn = document.getElementById("manual-lock-btn");
const resetBtn = document.getElementById("reset-creds-btn");
const clearAllBtn = document.getElementById("clear-all-btn");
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

// Call Elements
const startAudioCallBtn = document.getElementById("start-audio-call");
const startVideoCallBtn = document.getElementById("start-video-call");
const callModal = document.getElementById("call-modal");
const incomingCallModal = document.getElementById("incoming-call-modal");
const incomingCallTypeLabel = document.getElementById("incoming-call-type");
const acceptCallBtn = document.getElementById("accept-call-btn");
const rejectCallBtn = document.getElementById("reject-call-btn");
const endCallBtn = document.getElementById("end-call-btn");
const toggleMicBtn = document.getElementById("toggle-mic-btn");
const toggleCamBtn = document.getElementById("toggle-cam-btn");
const localVideo = document.getElementById("local-video");
const remoteVideo = document.getElementById("remote-video");
const localVideoContainer = document.getElementById("local-video-container");
const audioCallPlaceholder = document.getElementById("audio-call-placeholder");
const callStatusLabel = document.getElementById("call-status-label");
const callTimer = document.getElementById("call-timer");

// =============================================================================
// 3. STARTUP & PASSCODE CONTROLLER
// =============================================================================
window.addEventListener("DOMContentLoaded", () => {
    const savedEmail = localStorage.getItem("parent_portal_email");
    const savedPass  = localStorage.getItem("parent_portal_pass");

    if (savedEmail === PARENT_EMAIL.toLowerCase() && savedPass === PARENT_PASS) {
        showPinScreen();
    } else {
        authScreen.classList.remove("hidden");
    }
});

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
        pinScreen.classList.add("hidden");
        mainApp.classList.remove("hidden");
        enteredPin = "";
        connectToRoom();
    } else {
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

document.addEventListener("visibilitychange", () => {
    if (document.hidden && !mainApp.classList.contains("hidden")) {
        showPinScreen();
    }
});

manualLockBtn.addEventListener("click", () => {
    showPinScreen();
});

resetBtn.addEventListener("click", () => {
    if (confirm("Sign out and reset all credentials on this phone?")) {
        localStorage.removeItem("parent_portal_email");
        localStorage.removeItem("parent_portal_pass");
        location.reload();
    }
});

// =============================================================================
// 4. WEBRTC ENGINE (AUDIO & VIDEO CALLS)
// =============================================================================
function connectToRoom() {
    if (isListening) return;
    isListening = true;

    roomRef = db.ref("rooms/" + SHARED_ROOM_ID);

    const presenceRef = roomRef.child("parent_online");
    presenceRef.set(true);
    presenceRef.onDisconnect().set(false);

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
    listenForCallSignaling();
}

startAudioCallBtn.addEventListener("click", () => initiateCall("audio"));
startVideoCallBtn.addEventListener("click", () => initiateCall("video"));

async function initiateCall(type) {
    currentCallType = type;
    setupCallUI(type);

    callStatusLabel.innerText = type === "video" ? "Calling Aoun (Video)..." : "Calling Aoun (Audio)...";
    callModal.classList.remove("hidden");

    try {
        localStream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: type === "video" ? { width: { ideal: 640 }, height: { ideal: 480 } } : false
        });
        localVideo.srcObject = localStream;

        peerConnection = new RTCPeerConnection(rtcConfig);
        localStream.getTracks().forEach(track => peerConnection.addTrack(track, localStream));

        peerConnection.ontrack = (event) => {
            remoteVideo.srcObject = event.streams[0];
            callStatusLabel.innerText = "Connected";
            startCallTimer();
        };

        const callRef = roomRef.child("call");
        peerConnection.onicecandidate = (event) => {
            if (event.candidate) {
                callRef.child("parent_candidates").push(event.candidate.toJSON());
            }
        };

        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);

        await callRef.set({
            status: "ringing",
            caller: "parent",
            type: type,
            offer: { type: offer.type, sdp: offer.sdp }
        });

        callRef.child("answer").on("value", async (snapshot) => {
            const answer = snapshot.val();
            if (answer && peerConnection && !peerConnection.currentRemoteDescription) {
                await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
            }
        });

        callRef.child("cadet_candidates").on("child_added", async (snapshot) => {
            const data = snapshot.val();
            if (data && peerConnection) {
                try {
                    await peerConnection.addIceCandidate(new RTCIceCandidate(data));
                } catch (err) {}
            }
        });

    } catch (err) {
        alert("Camera or Microphone permission is required to make a call.");
        endCall();
    }
}

function listenForCallSignaling() {
    roomRef.child("call").on("value", (snapshot) => {
        const callData = snapshot.val();
        if (!callData) {
            stopRingtone();
            incomingCallModal.classList.add("hidden");
            if (!callModal.classList.contains("hidden")) {
                cleanUpCallState();
            }
            return;
        }

        if (callData.caller === "cadet" && callData.status === "ringing") {
            currentCallType = callData.type || "video";
            incomingCallTypeLabel.innerText = currentCallType === "video" ? "Incoming Video Call" : "Incoming Audio Call";
            incomingCallModal.classList.remove("hidden");
            startRingtone();
        }
    });
}

acceptCallBtn.addEventListener("click", async () => {
    stopRingtone();
    incomingCallModal.classList.add("hidden");
    setupCallUI(currentCallType);
    callStatusLabel.innerText = "Connecting...";
    callModal.classList.remove("hidden");

    try {
        localStream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: currentCallType === "video" ? { width: { ideal: 640 }, height: { ideal: 480 } } : false
        });
        localVideo.srcObject = localStream;

        peerConnection = new RTCPeerConnection(rtcConfig);
        localStream.getTracks().forEach(track => peerConnection.addTrack(track, localStream));

        peerConnection.ontrack = (event) => {
            remoteVideo.srcObject = event.streams[0];
            callStatusLabel.innerText = "Connected";
            startCallTimer();
        };

        const callRef = roomRef.child("call");
        peerConnection.onicecandidate = (event) => {
            if (event.candidate) {
                callRef.child("parent_candidates").push(event.candidate.toJSON());
            }
        };

        const snapshot = await callRef.once("value");
        const callData = snapshot.val();

        if (callData && callData.offer) {
            await peerConnection.setRemoteDescription(new RTCSessionDescription(callData.offer));
            const answer = await peerConnection.createAnswer();
            await peerConnection.setLocalDescription(answer);

            await callRef.update({
                status: "connected",
                answer: { type: answer.type, sdp: answer.sdp }
            });
        }

        callRef.child("cadet_candidates").on("child_added", async (snap) => {
            const data = snap.val();
            if (data && peerConnection) {
                try {
                    await peerConnection.addIceCandidate(new RTCIceCandidate(data));
                } catch (e) {}
            }
        });

    } catch (e) {
        alert("Camera or Microphone permission is required on your phone.");
        endCall();
    }
});

rejectCallBtn.addEventListener("click", () => {
    stopRingtone();
    incomingCallModal.classList.add("hidden");
    if (roomRef) roomRef.child("call").remove();
});

endCallBtn.addEventListener("click", endCall);

function endCall() {
    stopRingtone();
    if (roomRef) {
        roomRef.child("call").remove();
    }
    cleanUpCallState();
}

function cleanUpCallState() {
    if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
        localStream = null;
    }
    if (peerConnection) {
        peerConnection.close();
        peerConnection = null;
    }
    if (callTimerInterval) {
        clearInterval(callTimerInterval);
        callTimerInterval = null;
    }
    callSeconds = 0;
    callTimer.innerText = "00:00";
    callModal.classList.add("hidden");
    localVideo.srcObject = null;
    remoteVideo.srcObject = null;
}

function setupCallUI(type) {
    if (type === "audio") {
        localVideoContainer.classList.add("hidden");
        remoteVideo.classList.add("hidden");
        audioCallPlaceholder.classList.remove("hidden");
        toggleCamBtn.classList.add("hidden");
    } else {
        localVideoContainer.classList.remove("hidden");
        remoteVideo.classList.remove("hidden");
        audioCallPlaceholder.classList.add("hidden");
        toggleCamBtn.classList.remove("hidden");
    }
}

function startCallTimer() {
    if (callTimerInterval) clearInterval(callTimerInterval);
    callSeconds = 0;
    callTimerInterval = setInterval(() => {
        callSeconds++;
        const m = Math.floor(callSeconds / 60).toString().padStart(2, "0");
        const s = (callSeconds % 60).toString().padStart(2, "0");
        callTimer.innerText = `${m}:${s}`;
    }, 1000);
}

toggleMicBtn.addEventListener("click", () => {
    if (localStream) {
        const audioTrack = localStream.getAudioTracks()[0];
        if (audioTrack) {
            audioTrack.enabled = !audioTrack.enabled;
            toggleMicBtn.innerText = audioTrack.enabled ? "🎤" : "🔇";
            toggleMicBtn.classList.toggle("bg-rose-900", !audioTrack.enabled);
        }
    }
});

toggleCamBtn.addEventListener("click", () => {
    if (localStream) {
        const videoTrack = localStream.getVideoTracks()[0];
        if (videoTrack) {
            videoTrack.enabled = !videoTrack.enabled;
            toggleCamBtn.innerText = videoTrack.enabled ? "📹" : "🚫";
            toggleCamBtn.classList.toggle("bg-rose-900", !videoTrack.enabled);
        }
    }
});

function startRingtone() {
    stopRingtone();
    playBeep();
    ringtoneInterval = setInterval(playBeep, 2000);
}

function stopRingtone() {
    if (ringtoneInterval) {
        clearInterval(ringtoneInterval);
        ringtoneInterval = null;
    }
}

function playBeep() {
    try {
        if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
        if (audioContext.state === "suspended") audioContext.resume();
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, audioContext.currentTime);
        osc.frequency.setValueAtTime(480, audioContext.currentTime + 0.15);
        gain.gain.setValueAtTime(0.2, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.6);
        osc.start();
        osc.stop(audioContext.currentTime + 0.6);
    } catch (e) {}
}

// =============================================================================
// 5. MESSAGING & DELETE / CLEAR CHAT
// =============================================================================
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

window.deleteMsg = function(msgKey) {
    if (confirm("Delete this message for everyone?")) {
        if (roomRef) {
            roomRef.child("messages").child(msgKey).remove();
        }
    }
};

clearAllBtn.addEventListener("click", () => {
    if (confirm("Clear all chat messages? This cannot be undone.")) {
        if (roomRef) {
            roomRef.child("messages").remove();
            msgContainer.innerHTML = "";
            lastRenderedDate = null;
        }
    }
});

function listenForMessages() {
    let isInitialLoad = true;
    roomRef.child("messages").once("value", () => { isInitialLoad = false; });

    roomRef.child("messages").on("child_added", (snapshot) => {
        const data = snapshot.val();
        if (!data) return;
        renderMessage(snapshot.key, data);

        if (!isInitialLoad && data.sender === "cadet") {
            playChime();
        }
    });

    roomRef.child("messages").on("child_removed", (snapshot) => {
        const el = document.getElementById("msg-" + snapshot.key);
        if (el) {
            el.style.opacity = "0";
            el.style.transform = "scale(0.9)";
            el.style.transition = "all 0.25s ease";
            setTimeout(() => el.remove(), 250);
        }
    });
}

function renderMessage(key, data) {
    const isParent = data.sender === "parent";
    const ts = data.timestamp || Date.now();
    const dateObj = new Date(ts);
    const dateStr = dateObj.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
    const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

    if (lastRenderedDate !== dateStr) {
        lastRenderedDate = dateStr;
        const dateBadge = document.createElement("div");
        dateBadge.className = "flex justify-center my-3";
        dateBadge.innerHTML = `<span class="bg-slate-200/80 text-slate-600 text-[11px] font-medium px-3 py-0.5 rounded-full shadow-sm">${dateStr}</span>`;
        msgContainer.appendChild(dateBadge);
    }

    const msgDiv = document.createElement("div");
    msgDiv.id = "msg-" + key;
    msgDiv.className = `flex flex-col ${isParent ? "items-end" : "items-start"} mb-2.5 group`;

    msgDiv.innerHTML = `
        <div class="flex items-center gap-1.5 max-w-[85%] ${isParent ? "flex-row-reverse" : "flex-row"}">
            <div class="px-4 py-2.5 rounded-2xl text-[13.5px] leading-relaxed shadow-sm ${
                isParent 
                    ? "bg-[#007AFF] text-white rounded-br-sm" 
                    : "bg-white text-slate-800 rounded-bl-sm border border-slate-200/80"
            }">
                <div class="whitespace-pre-wrap break-words">${escapeHTML(data.text || "")}</div>
                <div class="flex items-center justify-end gap-1 text-[10px] ${isParent ? "text-blue-100" : "text-slate-400"} mt-1">
                    <span>${timeStr}</span>
                    ${isParent ? '<span class="font-bold text-white">✓✓</span>' : ''}
                </div>
            </div>

            <button onclick="window.deleteMsg('${key}')" title="Delete message"
                class="opacity-0 group-hover:opacity-100 hover:text-rose-500 text-slate-400 text-xs p-1.5 rounded-full transition active:scale-90 cursor-pointer">
                🗑️
            </button>
        </div>
    `;

    msgContainer.appendChild(msgDiv);
    msgContainer.scrollTop = msgContainer.scrollHeight;
}

function playChime() {
    try {
        if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
        if (audioContext.state === "suspended") audioContext.resume();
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