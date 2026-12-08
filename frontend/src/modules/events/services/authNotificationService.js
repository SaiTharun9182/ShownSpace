const AUTH_BASE_URL = import.meta.env.VITE_MAIN_API_BASE_URL || 'http://localhost:8080';

export function getStoredToken() {
  try {
    return localStorage.getItem('ziniworld_jwt_token') || '';
  } catch {
    return '';
  }
}

export function authHeaders(extra = {}) {
  const token = getStoredToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra
  };
}

export const authNotificationService = {
  async login({ mobileNumber, password }) {
    const res = await fetch(`${AUTH_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobileNumber, password })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || 'Invalid mobile number or password');
    }
    return data;
  },

  async register({ fullName, mobileNumber, password }) {
    const res = await fetch(`${AUTH_BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName, mobileNumber, password })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || 'Registration failed');
    }
    return data;
  },

  async getNotifications() {
    const token = getStoredToken();
    if (!token) return [];
    const res = await fetch(`${AUTH_BASE_URL}/api/notifications`, {
      headers: authHeaders()
    });
    if (!res.ok) return [];
    return await res.json();
  },

  async getUnreadCount() {
    const token = getStoredToken();
    if (!token) return 0;
    const res = await fetch(`${AUTH_BASE_URL}/api/notifications/unread-count`, {
      headers: authHeaders()
    });
    if (!res.ok) return 0;
    const data = await res.json();
    return data.unreadCount || 0;
  },

  async markAsRead(notificationId) {
    const token = getStoredToken();
    if (!token) return null;
    const res = await fetch(`${AUTH_BASE_URL}/api/notifications/${notificationId}/read`, {
      method: 'PUT',
      headers: authHeaders()
    });
    if (!res.ok) return null;
    return await res.json();
  }
};

