import api from './axios';

export async function getStats() {
  const { data } = await api.get('/dashboard/stats');
  return data.data;
}

export async function listContracts(params) {
  const { data } = await api.get('/contracts', { params });
  return data;
}

export async function getContract(id) {
  const { data } = await api.get(`/contracts/${id}`);
  return data.data;
}

export async function createContract(payload) {
  const { data } = await api.post('/contracts', payload);
  return data.data;
}

export async function updateContract(id, payload) {
  const { data } = await api.patch(`/contracts/${id}`, payload);
  return data.data;
}

export async function exportContracts(params) {
  const response = await api.get('/contracts/export', { params, responseType: 'blob' });
  return response.data;
}

export async function deleteContract(id) {
  const { data } = await api.delete(`/contracts/${id}`);
  return data;
}

export async function getActivity(id) {
  const { data } = await api.get(`/contracts/${id}/activity`);
  return data.data;
}

export async function getVersions(id) {
  const { data } = await api.get(`/contracts/${id}/versions`);
  return data.data;
}

export async function getVersion(id, version) {
  const { data } = await api.get(`/contracts/${id}/versions/${version}`);
  return data.data;
}

export async function compareVersions(id, from, to) {
  const { data } = await api.get(`/contracts/${id}/versions/compare`, { params: { from, to } });
  return data.data;
}
