import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthPage } from '../pages/AuthPage';

describe('AuthPage', () => {
  const onLogin = vi.fn();
  const onRegister = vi.fn();

  beforeEach(() => {
    onLogin.mockReset();
    onRegister.mockReset();
    vi.unstubAllEnvs();
  });

  it('shows demo credential autofill controls outside production', () => {
    render(<AuthPage onLogin={onLogin} onRegister={onRegister} />);

    expect(screen.getByText('Quick Demo Credentials')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /fill attendee demo/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /fill admin demo/i })).toBeInTheDocument();
  });

  it('hides demo credential autofill controls in production', () => {
    vi.stubEnv('PROD', true);
    render(<AuthPage onLogin={onLogin} onRegister={onRegister} />);

    expect(screen.queryByText('Quick Demo Credentials')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /fill .* demo/i })).not.toBeInTheDocument();
  });

  it('submits login credentials when in sign-in mode', async () => {
    onLogin.mockResolvedValue(undefined);
    render(<AuthPage onLogin={onLogin} onRegister={onRegister} />);

    await userEvent.type(screen.getByLabelText(/email/i), 'alex@eventpass.dev');
    await userEvent.type(screen.getByLabelText(/password/i), 'User@1234');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(onLogin).toHaveBeenCalledWith('alex@eventpass.dev', 'User@1234');
  });

  it('switches to registration mode and submits name, email, and password', async () => {
    onRegister.mockResolvedValue(undefined);
    render(<AuthPage onLogin={onLogin} onRegister={onRegister} />);

    await userEvent.click(screen.getByRole('tab', { name: /create account/i }));
    await userEvent.type(screen.getByLabelText(/full name/i), 'Maya Lin');
    await userEvent.type(screen.getByLabelText(/email/i), 'maya@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'SecurePass123');
    await userEvent.click(screen.getByRole('button', { name: /register account/i }));

    expect(onRegister).toHaveBeenCalledWith('Maya Lin', 'maya@example.com', 'SecurePass123');
  });
});
