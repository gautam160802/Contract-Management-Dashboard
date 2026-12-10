import api from './axios';

export async function signup(payload) {
  const { data } = await api.post('/auth/signup', payload);
  return data.data;
}

export async function login(payload) {
  const { data } = await api.post('/auth/login', payload);
  return data.data;
}

export async function me() {
  const { data } = await api.get('/auth/me');
  return data.data;
}
