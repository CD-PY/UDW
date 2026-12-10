/**
 * HTTP Client & Realtime Mock Service
 * Dùng chung cho toàn dự án; sau này có thể thay thế bằng Axios/Fetch + Socket.IO thật.
 */

const CHANNEL_NAME = 'udw_qr_order_realtime';

class RealtimeMockService {
  constructor() {
    this.channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;
    this.listeners = new Set();

    if (this.channel) {
      this.channel.onmessage = (event) => {
        this.listeners.forEach((cb) => cb(event.data));
      };
    }
  }

  emit(type, payload) {
    const message = { type, payload, timestamp: Date.now() };
    this.listeners.forEach((cb) => cb(message));
    if (this.channel) {
      this.channel.postMessage(message);
    }
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }
}

export const realtimeService = new RealtimeMockService();

export const apiClient = {
  baseUrl: import.meta.env.VITE_API_URL || '',
  async get(endpoint) {
    const res = await fetch(`${this.baseUrl}${endpoint}`);
    if (!res.ok) throw new Error(`GET ${endpoint} failed: ${res.status}`);
    return res.json();
  },
  async post(endpoint, body) {
    const res = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`POST ${endpoint} failed: ${res.status}`);
    return res.json();
  },
};

