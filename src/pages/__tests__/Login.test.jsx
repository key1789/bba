import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Login from '../Login';

const mockNavigate = jest.fn();
const mockLogin = jest.fn();

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

jest.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    login: mockLogin,
  }),
}));

describe('Login page', () => {
  beforeEach(() => {
    mockLogin.mockReset();
    mockNavigate.mockReset();
  });

  it('submits credentials and redirects on success', async () => {
    mockLogin.mockResolvedValue({ error: null });
    render(<Login />);

    fireEvent.change(screen.getByPlaceholderText('admin_bba'), {
      target: { value: 'qa_user' },
    });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), {
      target: { value: 'strong-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: /masuk dashboard/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('qa_user', 'strong-password');
      expect(mockNavigate).toHaveBeenCalledWith('/');
    });
  });
});
