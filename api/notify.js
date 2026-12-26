const webpush = require('web-push');

// Public and Private VAPID Keys for your private family channel
const VAPID_PUBLIC_KEY = "BNvJq6QxR5pP2fW_zT0M7uL3kY4jH8wE1sA9vB2nC3dE4fG5hI6jK7lM8nO9pQ0rS1tU2vW3xY4z_A5bC6dE7fG=";
const VAPID_PRIVATE_KEY = "e2L0k_M3nO4pQ5rS6tU7vW8xY9z_A0bC1dE2fG3hI4j=";

webpush.setVapidDetails(
  'mailto:aounbanbhan151@gmail.com',
  VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY
);

module.exports = async (req, res) => {
  // Enable CORS so Cadet Portal can trigger this API
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { text, subscription } = req.body;

    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ error: 'No push subscription provided' });
    }

    const payload = JSON.stringify({
      title: '💬 Aoun',
      body: text || 'New message received',
      timestamp: Date.now()
    });

    await webpush.sendNotification(subscription, payload);
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Push error:', err);
    return res.status(500).json({ error: err.message });
  }
};