// API Helper Functions

const API_BASE_URL = '/api';

function getPageRole() {
    const path = (window.location.pathname || '').toLowerCase();
    if (path.includes('student.html')) return 'student';
    if (path.includes('teacher.html')) return 'teacher';
    if (path.includes('admin.html')) return 'admin';
    return null;
}

/**
 * Gets the stored JWT token for the current portal role (falling back to shared token).
 * @returns {string|null} The token or null if not found.
 */
function getToken() {
    const role = getPageRole();
    if (role) {
        return localStorage.getItem(`token_${role}`) || localStorage.getItem('token');
    }
    return localStorage.getItem('token');
}

/**
 * Sets the JWT token in storage (scoped per role so multiple portals stay logged in across tabs).
 * @param {string} token - The token to store.
 * @param {string} [role] - Optional role name ('student', 'teacher', 'admin').
 */
function setToken(token, role) {
    if (role) {
        localStorage.setItem(`token_${role}`, token);
    }
    localStorage.setItem('token', token);
}

/**
 * Gets the stored user data for the current portal role.
 * @returns {Object|null} The user object or null.
 */
function getUser() {
    const role = getPageRole();
    const userStr = (role && localStorage.getItem(`user_${role}`)) || localStorage.getItem('user');
    if (!userStr) return null;
    try {
        return JSON.parse(userStr);
    } catch (e) {
        return null;
    }
}

/**
 * Sets the user data in storage.
 * @param {Object} user - The user object to store.
 * @param {string} [role] - Optional role name ('student', 'teacher', 'admin').
 */
function setUser(user, role) {
    if (role) {
        localStorage.setItem(`user_${role}`, JSON.stringify(user));
    }
    localStorage.setItem('user', JSON.stringify(user));
}

/**
 * Clears authentication data for the current portal and redirects to login.
 */
function logout() {
    const role = getPageRole();
    if (role) {
        localStorage.removeItem(`token_${role}`);
        localStorage.removeItem(`user_${role}`);
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
}

/**
 * Wrapper for the native fetch API that automatically adds the Authorization header.
 * @param {string} endpoint - The API endpoint relative to API_BASE_URL (e.g., '/auth/login').
 * @param {Object} options - Standard fetch options (method, headers, body, etc.).
 * @returns {Promise<Response>} The fetch response.
 */
async function apiFetch(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = getToken();

    const headers = {
        ...options.headers,
    };
    
    // Only set Content-Type to application/json if not explicitly provided and body is not FormData
    if (!headers['Content-Type'] && !(options.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
    }

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        const response = await fetch(url, {
            ...options,
            headers,
        });

        // Handle token expiration/unauthorized globally if needed
        if (response.status === 401 && endpoint !== '/auth/login') {
            logout();
        }

        return response;
    } catch (error) {
        console.error('API Fetch Error:', error);
        throw error;
    }
}

/**
 * Subscribes to real-time attendance updates via Server-Sent Events (SSE).
 * Automatically reconnects on transient network drops.
 * @param {Function} onAttendanceUpdate - Callback receiving parsed attendance payload.
 * @returns {EventSource|null}
 */
function subscribeAttendanceStream(onAttendanceUpdate) {
    const token = getToken();
    if (!token || typeof EventSource === 'undefined') return null;

    const url = `${API_BASE_URL}/attendance/stream?token=${encodeURIComponent(token)}`;
    const es = new EventSource(url);
    es.addEventListener('attendance', (event) => {
        try {
            const payload = JSON.parse(event.data);
            if (typeof onAttendanceUpdate === 'function') {
                onAttendanceUpdate(payload);
            }
        } catch (err) {
            console.error('Failed to parse SSE attendance payload:', err);
        }
    });
    return es;
}
