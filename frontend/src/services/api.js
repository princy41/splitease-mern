import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('splitease_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const registerUser = (data) => API.post('/auth/register', data);
export const loginUser = (data) => API.post('/auth/login', data);

export const getGroups = () => API.get('/groups');
export const createGroup = (data) => API.post('/groups', data);
export const getGroupDetails = (groupId) => API.get(`/groups/${groupId}`);
export const deleteGroup = (groupId) => API.delete(`/groups/${groupId}`);

export const addExpense = (groupId, data) =>
  API.post(`/groups/${groupId}/expenses`, data);
export const updateExpense = (groupId, expenseId, data) =>
  API.put(`/groups/${groupId}/expenses/${expenseId}`, data);
export const deleteExpense = (groupId, expenseId) =>
  API.delete(`/groups/${groupId}/expenses/${expenseId}`);