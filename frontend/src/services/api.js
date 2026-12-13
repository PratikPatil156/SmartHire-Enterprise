import axios from 'axios';

// Normalize Python FastAPI backend URL (works whether VITE_API_URL ends with /api or not)
const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api').replace(/\/+$/, '');
const API_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Lightweight in-flight request deduplication + short TTL response cache
// Scoped by current JWT suffix so user switches never leak cached data.
const _responseCache = new Map();
const _inFlightRequests = new Map();

export const invalidateApiCache = (prefix = '') => {
  if (!prefix) {
    _responseCache.clear();
    return;
  }
  for (const key of _responseCache.keys()) {
    if (key.includes(prefix)) {
      _responseCache.delete(key);
    }
  }
};

const _cachedGet = (key, fetcher, ttlMs = 8000) => {
  const tokenScope = (localStorage.getItem('token') || '').slice(-12);
  const scopedKey = `${tokenScope}:${key}`;
  const now = Date.now();
  const cached = _responseCache.get(scopedKey);
  if (cached && cached.expiresAt > now) {
    return Promise.resolve(cached.data);
  }
  if (_inFlightRequests.has(scopedKey)) {
    return _inFlightRequests.get(scopedKey);
  }
  const req = fetcher()
    .then((data) => {
      _responseCache.set(scopedKey, { data, expiresAt: Date.now() + ttlMs });
      _inFlightRequests.delete(scopedKey);
      return data;
    })
    .catch((err) => {
      _inFlightRequests.delete(scopedKey);
      throw err;
    });
  _inFlightRequests.set(scopedKey, req);
  return req;
};

// Request Interceptor: Agar localstorage me token milega, 
// toh ye use har request ke header me automatic attach kar dega.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// AUTH SERVICES (Login, Register, OTP, Password Reset & Resume Upload)
export const authService = {
  sendSignupOtp: async (payload) => {
    try {
      const response = await api.post('/auth/send-signup-otp', payload);
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Failed to send verification OTP.";
    }
  },

  register: async (userData) => {
    try {
      const response = await api.post('/auth/register', userData);
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Registration failed. Server Error!";
    }
  },

  login: async (credentials) => {
    try {
      invalidateApiCache();
      const response = await api.post('/auth/login', credentials);
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Login failed. Invalid Credentials!";
    }
  },

  forgotPassword: async (email) => {
    try {
      const response = await api.post('/auth/forgot-password', { email });
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Failed to send password reset OTP.";
    }
  },

  resetPassword: async (payload) => {
    try {
      const response = await api.post('/auth/reset-password', payload);
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Failed to reset password.";
    }
  },

  // Resume Upload karne ka live Axios function
  uploadResume: async (userId, file) => {
    try {
      const formData = new FormData();
      formData.append("file", file); // Asli file ko Form Data me add kiya

      // Is request ke liye content-type ko multipart/form-data kiya hai
      const response = await api.post(`/auth/upload-resume/${userId}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      invalidateApiCache();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "File upload failed. Server Error!";
    }
  }
};

// JOBS SERVICES
export const jobsService = {
  getAll: async () => {
    try {
      return await _cachedGet('/jobs', async () => {
        const response = await api.get('/jobs');
        return response.data;
      });
    } catch (error) {
      throw error.response?.data?.detail || "Failed to fetch jobs.";
    }
  },

  getMy: async () => {
    try {
      return await _cachedGet('/jobs/my', async () => {
        const response = await api.get('/jobs/my');
        return response.data;
      });
    } catch (error) {
      throw error.response?.data?.detail || "Failed to fetch your jobs.";
    }
  },

  create: async (jobData) => {
    try {
      const response = await api.post('/jobs', jobData);
      invalidateApiCache();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Failed to create job.";
    }
  },

  delete: async (id) => {
    try {
      const response = await api.delete(`/jobs/${id}`);
      invalidateApiCache();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Failed to delete job.";
    }
  },

  update: async (id, jobData) => {
    try {
      const response = await api.put(`/jobs/${id}`, jobData);
      invalidateApiCache();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Failed to update job.";
    }
  }
};

// APPLICATIONS SERVICES
export const appsService = {
  apply: async (jobId) => {
    try {
      const response = await api.post(`/jobs/${jobId}/apply`);
      invalidateApiCache();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Failed to apply for job.";
    }
  },

  getAll: async () => {
    try {
      return await _cachedGet('/applications', async () => {
        const response = await api.get('/applications');
        return response.data;
      });
    } catch (error) {
      throw error.response?.data?.detail || "Failed to fetch applications.";
    }
  },

  updateStatus: async (appId, status) => {
    try {
      const payload = typeof status === 'object' ? status : { status };
      const response = await api.put(`/applications/${appId}/status`, payload);
      invalidateApiCache();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Failed to update status.";
    }
  },

  downloadResume: async (candidateId, fileName = 'resume.pdf') => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/resume/download/${candidateId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to download resume");
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      throw error.message || error;
    }
  }
};

// SAVED JOBS SERVICES
export const savedService = {
  toggle: async (jobId) => {
    try {
      const response = await api.post(`/jobs/${jobId}/save`);
      invalidateApiCache('/jobs/saved');
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Failed to save job.";
    }
  },

  getAll: async () => {
    try {
      return await _cachedGet('/jobs/saved', async () => {
        const response = await api.get('/jobs/saved');
        return response.data;
      });
    } catch (error) {
      throw error.response?.data?.detail || "Failed to fetch saved jobs.";
    }
  }
};

// HR DASHBOARD & INTERVIEWS SERVICES
export const hrService = {
  getDashboard: async () => {
    try {
      return await _cachedGet('/hr/dashboard', async () => {
        const response = await api.get('/hr/dashboard');
        return response.data;
      });
    } catch (error) {
      throw error.response?.data?.detail || "Failed to fetch HR dashboard statistics.";
    }
  },

  getInterviews: async () => {
    try {
      return await _cachedGet('/hr/interviews', async () => {
        const response = await api.get('/hr/interviews');
        return response.data;
      });
    } catch (error) {
      throw error.response?.data?.detail || "Failed to fetch HR interviews.";
    }
  }
};

// LOGS SERVICES
export const logsService = {
  getAll: async () => {
    try {
      return await _cachedGet('/activity-logs', async () => {
        const response = await api.get('/activity-logs');
        return response.data;
      });
    } catch (error) {
      throw error.response?.data?.detail || "Failed to fetch activity logs.";
    }
  },
  clear: async () => {
    try {
      const response = await api.delete('/activity-logs/clear');
      invalidateApiCache('/activity-logs');
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Failed to clear logs.";
    }
  }
};

// SKILLS & TAGS SERVICES
export const skillsTagsService = {
  getTags: async () => {
    try {
      return await _cachedGet('/skills-tags/tags', async () => {
        const response = await api.get('/skills-tags/tags');
        return response.data;
      });
    } catch (error) {
      throw error.response?.data?.detail || "Failed to fetch tags.";
    }
  },
  addTag: async (tagName) => {
    try {
      const response = await api.post('/skills-tags/tags', { name: tagName });
      invalidateApiCache('/skills-tags');
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Failed to add tag.";
    }
  },
  deleteTag: async (tagName) => {
    try {
      const response = await api.delete(`/skills-tags/tags/${tagName}`);
      invalidateApiCache('/skills-tags');
      invalidateApiCache('/applications');
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Failed to delete tag.";
    }
  },
  assignTag: async (appId, tagName) => {
    try {
      const response = await api.post(`/skills-tags/applications/${appId}/tags`, { tag_name: tagName });
      invalidateApiCache('/applications');
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Failed to assign tag.";
    }
  },
  removeTag: async (appId, tagName) => {
    try {
      const response = await api.delete(`/skills-tags/applications/${appId}/tags/${tagName}`);
      invalidateApiCache('/applications');
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Failed to remove tag.";
    }
  },
  getSkills: async () => {
    try {
      return await _cachedGet('/skills-tags/skills', async () => {
        const response = await api.get('/skills-tags/skills');
        return response.data;
      });
    } catch (error) {
      throw error.response?.data?.detail || "Failed to fetch dynamic skills.";
    }
  }
};

// PROFILE SERVICES
export const profileService = {
  getProfile: async (userId) => {
    try {
      return await _cachedGet(`/profile/${userId}`, async () => {
        const response = await api.get(`/profile/${userId}`);
        return response.data;
      });
    } catch (error) {
      throw error.response?.data?.detail || "Failed to fetch profile.";
    }
  },
  updateProfile: async (userId, profileData) => {
    try {
      const response = await api.put(`/profile/${userId}`, profileData);
      invalidateApiCache(`/profile/${userId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || "Failed to update profile.";
    }
  }
};

// RESUME SERVICES
export const resumeService = {
  getMyScore: async () => {
    try {
      return await _cachedGet('/resume/my-score', async () => {
        const response = await api.get('/resume/my-score');
        return response.data;
      });
    } catch (error) {
      throw error.response?.data?.detail || "Failed to fetch resume match index.";
    }
  },
  getAnalysis: async (jobId = null) => {
    try {
      const url = jobId ? `/resume/analysis?job_id=${jobId}` : '/resume/analysis';
      return await _cachedGet(url, async () => {
        const response = await api.get(url);
        return response.data;
      });
    } catch (error) {
      throw error.response?.data?.detail || "Failed to fetch resume analysis report.";
    }
  }
};

export default api;
