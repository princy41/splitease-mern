import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api/groups',
});

export const getGroups = () => API.get('/');
export const createGroup = (data) => API.post('/', data);
export const deleteGroup = (id) => API.delete(`/${id}`);
export const getGroupDetails = (id) => API.get(`/${id}`);
export const addExpense = (groupId, data) => API.post(`/${groupId}/expenses`, data);
export const deleteExpense = (groupId, expenseId) =>
  API.delete(`/${groupId}/expenses/${expenseId}`);
export const updateExpense = (groupId, expenseId, data) =>
  API.put(`/${groupId}/expenses/${expenseId}`, data);