// ==================== PARENT CONFIG & CREDENTIALS ====================
const FIREBASE_CONFIG = {
  databaseURL: "https://aounhide-default-rtdb.firebaseio.com"
};

const PARENT_EMAIL_MASTER = "alibanbhan2015@gmail.com";
const PARENT_PASS_MASTER = "Muhammadali";
const PARENT_PIN = "8382";
const SHARED_ROOM_ID = "private_family_chat_channel_9988";

// Register Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then((reg) => {
    console.log("SW registered:", reg.scope);
  }).catch(err => console.log("SW err:", err));
}

// Initialize Firebase
if (!firebase.apps.length) {
  firebase.initializeApp(FIREBASE_CONFIG);
}
const db = firebase.database();
const roomRef = db.ref("rooms/" + SHARED_ROOM_ID);
const presenceRef = db.ref("presence");
const typingRef = roomRef.child("typing");

// DOM Elements
const day1Card = document.getElementById("day1Card");
const day1Form = document.getElementById("day1Form");
const day1Email = document.getElementById("day1Email");
const day1Password = document.getElementById("day1Password");
const day1Error = document.getElementById("day1Error");

const pinLockCard = document.getElementById("pinLockCard");
const pinInput = document.getElementById("pinInput");
const pinError = document.getElementById("pinError");
const clearPinBtn = document.getElementById("clearPinBtn");
const backPinBtn = document.getElementById("backPinBtn");

const parentChat = document.getElementById("parentChat");
const messagesContainer = document.getElementById("messagesContainer");
const messageForm = document.getElementById("messageForm");
const messageInput = document.getElementById("messageInput");
const cadetStatus = document.getElementById("cadetStatus");
const clearChatBtn = document.getElementById("clearChatBtn");
const lockNowBtn = document.getElementById("lockNowBtn");
const testNotifBtn = document.getElementById("testNotifBtn");
const typingIndicator = document.getElementById("typingIndicator");

const notifBanner = document.getElementById("notifBanner");
const enableNotifBtn = document.getElementById("enableNotifBtn");
const dismissNotifBtn = document.getElementById("dismissNotifBtn");

let isTypingTimeout = null;

// ==================== WORKFLOW INITIALIZATION ====================
window.addEventListener("DOMContentLoaded", () => {
  initNotificationBanner();

  const day1Done = localStorage.getItem("parent_day1_authenticated");
  if (!day1Done) {
    day1Card.classList.remove("hidden");
  } else {
    showPinLock();
  }
});

// Auto-lock on app switch/minimize
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !parentChat.classList.contains("hidden")) {
    lockPortal();
  }
});

// Day 1 Master Login
day1Form.addEventListener("submit", (e) => {
  e.preventDefault();
  const email = day1Email.value.trim().toLowerCase();
  const pass = day1Password.value;

  if (email === PARENT_EMAIL_MASTER && pass === PARENT_PASS_MASTER) {
    localStorage.setItem("parent_day1_authenticated", "true");
    day1Card.classList.add("hidden");
    showPinLock();
  } else {
    day1Error.classList.remove("hidden");
  }
});

// PIN Logic
function showPinLock() {
  parentChat.classList.add("hidden");
  pinLockCard.classList.remove("hidden");
  pinInput.value = "";
  pinError.classList.add("hidden");
}

function lockPortal() {
  presenceRef.child("parent_online").set(false);
  showPinLock();
}

lockNowBtn.addEventListener("click", lockPortal);

document.querySelectorAll(".key-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    if (pinInput.value.length < 4) {
      pinInput.value += btn.innerText.trim();
      if (pinInput.value.length === 4) evaluatePin();
    }
  });
});

clearPinBtn.addEventListener("click", () => pinInput.value = "");
backPinBtn.addEventListener("click", () => pinInput.value = pinInput.value.slice(0, -1));
pinInput.addEventListener("input", () => {
  if (pinInput.value.length === 4) evaluatePin();
});

function evaluatePin() {
  if (pinInput.value === PARENT_PIN) {
    pinLockCard.classList.add("hidden");
    parentChat.classList.remove("hidden");
    initParentSession();
  } else {
    pinError.classList.remove("hidden");
    pinInput.value = "";
  }
}

// ==================== 100% RELIABLE NOTIFICATION ENGINE ====================
function initNotificationBanner() {
  const dismissed = localStorage.getItem("parent_notif_prompt_handled");
  if (!("Notification" in window)) return;

  // Show banner only if permission is not granted and not yet dismissed
  if (Notification.permission === "default" && !dismissed) {
    notifBanner.classList.remove("hidden");
  }
}

// Click ALLOW: Always dismiss banner, request permission, play confirmation
enableNotifBtn.addEventListener("click", async () => {
  notifBanner.classList.add("hidden");
  localStorage.setItem("parent_notif_prompt_handled", "true");

  if (!("Notification" in window)) {
    alert("Mobile notifications are not supported on this browser.");
    return;
  }

  try {
    const res = await Notification.requestPermission();
    if (res === "granted") {
      playWhatsAppTone();
      triggerMobileAlert({ text: "Alerts Activated! You will be notified when Aoun texts." });
    }
  } catch (err) {
    // Fallback for older WebKit callback
    Notification.requestPermission((p) => {
      if (p === "granted") {
        playWhatsAppTone();
        triggerMobileAlert({ text: "Alerts Activated! You will be notified when Aoun texts." });
      }
    });
  }
});

dismissNotifBtn.addEventListener("click", () => {
  notifBanner.classList.add("hidden");
  localStorage.setItem("parent_notif_prompt_handled", "true");
});

testNotifBtn.addEventListener("click", () => {
  playWhatsAppTone();
  triggerMobileAlert({ text: "Test Alert: Connection to Aoun is active." });
});

// Pure Web Audio WhatsApp Tone Synthesizer
function playWhatsAppTone() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1250, ctx.currentTime + 0.12);

    gain.gain.setValueAtTime(0.35, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch (e) {}
}

function triggerMobileAlert(msg) {
  playWhatsAppTone();

  if ("vibrate" in navigator) {
    navigator.vibrate([200, 100, 200]);
  }

  if ("Notification" in window && Notification.permission === "granted") {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready.then(reg => {
        reg.showNotification("💬 Aoun", {
          body: msg.text || "New message from Aoun",
          icon: "https://cdn-icons-png.flaticon.com/512/1041/1041916.png",
          badge: "https://cdn-icons-png.flaticon.com/512/1041/1041916.png",
          tag: "aoun-chat",
          renotify: true,
          vibrate: [200, 100, 200]
        });
      });
    } else {
      new Notification("💬 Aoun", {
        body: msg.text || "New message from Aoun",
        icon: "https://cdn-icons-png.flaticon.com/512/1041/1041916.png"
      });
    }
  }
}

// ==================== PARENT MESSAGING ====================
function initParentSession() {
  setupPresence();
  setupMessaging();
  setupTyping();
  messageInput.focus();
}

function setupPresence() {
  const pRef = presenceRef.child("parent_online");
  pRef.set(true);
  pRef.onDisconnect().set(false);

  presenceRef.child("cadet_online").on("value", (snap) => {
    const online = snap.val() === true;
    cadetStatus.innerHTML = online 
      ? `<span class="w-2 h-2 rounded-full bg-emerald-400"></span> Online in Lab`
      : `<span class="w-2 h-2 rounded-full bg-slate-500"></span> Lab Offline`;
  });
}

function setupMessaging() {
  const messagesRef = roomRef.child("messages");

  // On Message Added
  messagesRef.on("child_added", (snapshot) => {
    const key = snapshot.key;
    const msg = snapshot.val();
    renderMessage(key, msg);

    if (msg.sender === "cadet") {
      triggerMobileAlert(msg);
      if (!msg.read) {
        messagesRef.child(key).update({ read: true });
      }
    }
  });

  // On Message Removed
  messagesRef.on("child_removed", (snapshot) => {
    const el = document.getElementById(`msg-${snapshot.key}`);
    if (el) {
      el.classList.add("scale-95", "opacity-0", "transition-all", "duration-200");
      setTimeout(() => el.remove(), 200);
    }
  });

  // On Message Read Status Change
  messagesRef.on("child_changed", (snapshot) => {
    const key = snapshot.key;
    const val = snapshot.val();
    const tickEl = document.getElementById(`tick-${key}`);
    if (tickEl && val.read) {
      tickEl.innerHTML = "✓✓";
      tickEl.className = "text-[11px] font-bold text-sky-400";
    }
  });

  messageForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = messageInput.value.trim();
    if (!text) return;

    messagesRef.push({
      sender: "parent",
      text: text,
      timestamp: Date.now(),
      read: false
    });

    messageInput.value = "";
    stopTyping();
  });
}

function renderMessage(key, msg) {
  if (document.getElementById(`msg-${key}`)) return;

  const isParent = msg.sender === "parent";
  const div = document.createElement("div");
  div.id = `msg-${key}`;
  div.className = `flex flex-col ${isParent ? "items-end" : "items-start"} transition-all duration-200`;

  const timeStr = new Date(msg.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const tickIcon = msg.read ? `<span id="tick-${key}" class="text-[11px] font-bold text-sky-400">✓✓</span>` : `<span id="tick-${key}" class="text-[11px] font-bold text-slate-400">✓</span>`;

  div.innerHTML = `
    <div class="group relative max-w-[82%]">
      <div class="${isParent ? 'bg-blue-600 text-white rounded-2xl rounded-tr-none' : 'bg-slate-800 text-slate-100 rounded-2xl rounded-tl-none'} px-4 py-2.5 shadow-sm">
        <p class="text-sm leading-relaxed whitespace-pre-wrap select-text break-words">${escapeHtml(msg.text)}</p>
        <div class="flex items-center justify-end gap-1.5 mt-1 text-[10px] ${isParent ? 'text-blue-200' : 'text-slate-400'}">
          <span>${timeStr}</span>
          ${isParent ? tickIcon : ''}
        </div>
      </div>
      <button 
        onclick="deleteMessage('${key}')" 
        title="Delete message"
        class="absolute top-1/2 -translate-y-1/2 ${isParent ? '-left-7' : '-right-7'} opacity-0 group-hover:opacity-100 transition p-1 text-xs text-red-400">
        🗑️
      </button>
    </div>
  `;

  messagesContainer.appendChild(div);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

window.deleteMessage = function(key) {
  roomRef.child("messages").child(key).remove();
};

clearChatBtn.addEventListener("click", () => {
  if (confirm("Delete full chat history for both sides?")) {
    roomRef.child("messages").remove();
  }
});

// Typing Radar
messageInput.addEventListener("input", () => {
  typingRef.child("parent").set(true);
  clearTimeout(isTypingTimeout);
  isTypingTimeout = setTimeout(stopTyping, 2000);
});

function stopTyping() {
  typingRef.child("parent").set(false);
}

function setupTyping() {
  typingRef.child("cadet").on("value", (snap) => {
    if (snap.val() === true) {
      typingIndicator.classList.remove("hidden");
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    } else {
      typingIndicator.classList.add("hidden");
    }
  });
}

function escapeHtml(str) {
  const d = document.createElement("div");
  d.innerText = str;
  return d.innerHTML;
}