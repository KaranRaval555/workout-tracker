import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { AuthProvider } from '../context/AuthContext'
import { futureClaims, makeJwt } from '../test/jwtFactory'
import LoginPage from './LoginPage'

vi.mock('../api/auth', () => ({
  login: vi.fn(),
  signup: vi.fn(),
}))

import { login as loginApi } from '../api/auth'

const loginMock = vi.mocked(loginApi)

function renderLogin() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  loginMock.mockReset()
  localStorage.clear()
})

describe('LoginPage', () => {
  it('shows field errors without calling the API when empty', async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(
      await screen.findByText('Enter your username or email'),
    ).toBeInTheDocument()
    expect(screen.getByText('Enter your password')).toBeInTheDocument()
    expect(loginMock).not.toHaveBeenCalled()
  })

  it('submits the trimmed key to login', async () => {
    const user = userEvent.setup()
    loginMock.mockResolvedValue({ access_token: makeJwt(futureClaims()) })
    renderLogin()

    await user.type(screen.getByLabelText('Username or email'), '  karan  ')
    await user.type(screen.getByLabelText('Password'), 'secret-pass')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    await waitFor(() =>
      expect(loginMock).toHaveBeenCalledWith({
        key: 'karan',
        password: 'secret-pass',
      }),
    )
  })

  it('shows the server message when credentials are rejected', async () => {
    const user = userEvent.setup()
    loginMock.mockRejectedValue(new ApiError(401, 'Invalid credentials'))
    renderLogin()

    await user.type(screen.getByLabelText('Username or email'), 'karan')
    await user.type(screen.getByLabelText('Password'), 'wrong-pass')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid credentials',
    )
  })

  it('shows the network message when the server is unreachable', async () => {
    const user = userEvent.setup()
    loginMock.mockRejectedValue(
      new ApiError(0, 'Could not reach the server. Is it running?'),
    )
    renderLogin()

    await user.type(screen.getByLabelText('Username or email'), 'karan')
    await user.type(screen.getByLabelText('Password'), 'secret-pass')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not reach the server. Is it running?',
    )
  })

  it('falls back to a generic message for unknown errors', async () => {
    const user = userEvent.setup()
    loginMock.mockRejectedValue(new Error('boom'))
    renderLogin()

    await user.type(screen.getByLabelText('Username or email'), 'karan')
    await user.type(screen.getByLabelText('Password'), 'secret-pass')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong. Please try again.',
    )
  })

  it('disables the submit button while the request is pending', async () => {
    const user = userEvent.setup()
    let resolveLogin!: (value: { access_token: string }) => void
    loginMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve
        }),
    )
    renderLogin()

    await user.type(screen.getByLabelText('Username or email'), 'karan')
    await user.type(screen.getByLabelText('Password'), 'secret-pass')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    const pending = await screen.findByRole('button', {
      name: /signing in/i,
    })
    expect(pending).toBeDisabled()

    resolveLogin({ access_token: makeJwt(futureClaims()) })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled(),
    )
  })

  it('links to the signup page', () => {
    renderLogin()

    expect(screen.getByRole('link', { name: 'Sign up' })).toHaveAttribute(
      'href',
      '/signup',
    )
  })
})
