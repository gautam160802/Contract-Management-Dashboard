import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import LoginPage from '../pages/LoginPage';
import ContractFormPage from '../pages/ContractFormPage';
import AppRoutes from '../routes/AppRoutes';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';

vi.mock('../api/auth.api', () => ({
  me: vi.fn(),
  login: vi.fn(),
  signup: vi.fn(),
}));

vi.mock('../api/contract.api', () => ({
  listContracts: vi.fn(),
  getStats: vi.fn(),
  createContract: vi.fn(),
  getContract: vi.fn(),
  updateContract: vi.fn(),
  deleteContract: vi.fn(),
  exportContracts: vi.fn(),
  getActivity: vi.fn(),
  getVersions: vi.fn(),
  getVersion: vi.fn(),
  compareVersions: vi.fn(),
}));

import { me } from '../api/auth.api';
import { listContracts } from '../api/contract.api';

beforeEach(() => {
  vi.clearAllMocks();
});

function renderWithProviders(ui, path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <AuthProvider>{ui}</AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('login form', () => {
  test('requires email and password', async () => {
    renderWithProviders(<LoginPage />);
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/email and password are required/i)).toBeInTheDocument();
  });
});

describe('contract form', () => {
  test('requires a title', async () => {
    renderWithProviders(<ContractFormPage />);
    fireEvent.click(screen.getByRole('button', { name: /save contract/i }));
    expect(await screen.findByText(/title is required/i)).toBeInTheDocument();
  });
});

describe('protected routes', () => {
  test('sends anonymous visitors to login', async () => {
    renderWithProviders(<AppRoutes />, '/contracts');
    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  test('blocks a role that is not admin or user', async () => {
    localStorage.setItem('token', 'token');
    me.mockResolvedValue({ id: '1', name: 'Guest', email: 'guest@example.com', role: 'GUEST' });
    renderWithProviders(<AppRoutes />, '/contracts');
    expect(await screen.findByRole('heading', { name: /not allowed/i })).toBeInTheDocument();
  });
});

describe('contract list', () => {
  test('shows an admin scope, rows, search calls, loading, and errors', async () => {
    localStorage.setItem('token', 'token');
    me.mockResolvedValue({ id: 'admin-1', name: 'Ada', email: 'ada@example.com', role: 'ADMIN' });
    let resolveList;
    listContracts.mockImplementation(() => new Promise((resolve) => {
      resolveList = resolve;
    }));

    renderWithProviders(<AppRoutes />, '/contracts');
    expect(await screen.findByTestId('contracts-loading')).toBeInTheDocument();

    resolveList({
      data: [{
        id: 'c1',
        title: 'Software License',
        parties: [{ name: 'Orbit' }],
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        status: 'ACTIVE',
        version: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-02-01T00:00:00.000Z',
        createdBy: 'admin-1',
      }],
      pagination: { page: 1, limit: 8, total: 1, totalPages: 1 },
    });

    expect(await screen.findByText('Software License')).toBeInTheDocument();
    expect(screen.getByText(/all contracts in the organization/i)).toBeInTheDocument();

    listContracts.mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 8, total: 0, totalPages: 0 },
    });
    fireEvent.change(screen.getByPlaceholderText(/search contracts/i), { target: { value: 'orbit' } });
    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: 'ACTIVE' } });
    await waitFor(() => {
      expect(listContracts).toHaveBeenCalledWith(expect.objectContaining({
        search: 'orbit',
        status: 'ACTIVE',
      }));
    }, { timeout: 1500 });
  });

  test('shows an API error', async () => {
    localStorage.setItem('token', 'token');
    me.mockResolvedValue({ id: 'user-1', name: 'Uma', email: 'uma@example.com', role: 'USER' });
    listContracts.mockRejectedValue(new Error('Database unavailable'));
    renderWithProviders(<AppRoutes />, '/contracts');
    expect(await screen.findByText('Database unavailable')).toBeInTheDocument();
    expect(screen.getByText(/only contracts you created/i)).toBeInTheDocument();
  });
});
