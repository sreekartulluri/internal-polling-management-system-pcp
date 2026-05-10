import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const user = JSON.parse(localStorage.getItem('user'));
  if (user && user.token) {
    config.headers.Authorization = `Bearer ${user.token}`;
  }
  return config;
});

// Handle 401 responses (expired/invalid token)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const registerUser = (data) => api.post('/auth/register', data);
export const loginUser = (data) => api.post('/auth/login', data);
export const getProfile = () => api.get('/auth/me');

// Poll APIs
export const getPolls = () => api.get('/polls');
export const getPollById = (id) => api.get(`/polls/${id}`);
export const createPoll = (data) => api.post('/polls', data);
export const togglePoll = (id) => api.put(`/polls/${id}/toggle`);
export const deletePoll = (id) => api.delete(`/polls/${id}`);
export const getPollResults = (id) => api.get(`/polls/${id}/results`);

// Vote APIs
export const castVote = (pollId, optionId) => api.post(`/votes/${pollId}`, { optionId });
export const getMyVotes = () => api.get('/votes/my-votes');
export const checkVote = (pollId) => api.get(`/votes/check/${pollId}`);

export default api;
