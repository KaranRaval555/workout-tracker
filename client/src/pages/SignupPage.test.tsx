import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { AuthProvider } from '../context/AuthContext'
import { futureClaims, makeJwt } from '../test/jwtFactory'
import SignupPage from './SignupPage'

vi.mock('../api/auth', () => ({
  login: vi.fn(),
  signup: vi.fn(),
}))

import { login as loginApi, signup as signupApi } from '../api/auth'

const loginMock = vi.mocked(loginApi)
const signupMock = vi.mocked(signupApi)

const STRONG = 'Abcdefg1!x'

function renderSignup() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <SignupPage />
      </AuthProvider>
    </MemoryRouter>,
  )
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Username'), 'newbie')
  await user.type(screen.getByLabelText('Email'), 'newbie@example.com')
  await user.type(screen.getByLabelText('Password'), STRONG)
  await user.type(screen.getByLabelText('Confirm password'), STRONG)
}

beforeEach(() => {
  loginMock.mockReset()
  signupMock.mockReset()
  localStorage.clear()
})

describe('SignupPage', () => {
  it('shows field errors without calling the API when empty', async () => {
    const user = userEvent.setup()
    renderSignup()

    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(
      await screen.findByText('Username must be at least 5 characters'),
    ).toBeInTheDocument()
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument()
    expect(loginMock).not.toHaveBeenCalled()
    expect(signupMock).not.toHaveBeenCalled()
  })

  it('updates the password checklist live via data-pass', async () => {
    const user = userEvent.setup()
    renderSignup()

    expect(screen.getAllByRole('listitem')).toHaveLength(5)
    expect(
      screen.getAllByRole('listitem').every((item) => item.dataset.pass === 'false'),
    ).toBe(true)

    await user.type(screen.getByLabelText('Password'), STRONG)

    await waitFor(() =>
      expect(
        screen
          .getAllByRole('listitem')
          .every((item) => item.dataset.pass === 'true'),
      ).toBe(true),
    )
  })

  it('flags a password confirmation mismatch', async () => {
    const user = userEvent.setup()
    renderSignup()

    await user.type(screen.getByLabelText('Username'), 'newbie')
    await user.type(screen.getByLabelText('Email'), 'newbie@example.com')
    await user.type(screen.getByLabelText('Password'), STRONG)
    await user.type(screen.getByLabelText('Confirm password'), 'different!')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument()
    expect(signupMock).not.toHaveBeenCalled()
  })

  it('signs up with trimmed values, then logs in', async () => {
    const user = userEvent.setup()
    signupMock.mockResolvedValue({ message: 'ok' })
    loginMock.mockResolvedValue({ access_token: makeJwt(futureClaims()) })
    renderSignup()

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    await waitFor(() =>
      expect(signupMock).toHaveBeenCalledWith({
        username: 'newbie',
        email: 'newbie@example.com',
        password: STRONG,
      }),
    )
    await waitFor(() =>
      expect(loginMock).toHaveBeenCalledWith({
        key: 'newbie',
        password: STRONG,
      }),
    )
  })

  it('shows the duplicate-account hint when signup hits a server error', async () => {
    const user = userEvent.setup()
    signupMock.mockRejectedValue(new ApiError(500, 'Internal server error'))
    renderSignup()

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong. If you already have an account, try logging in instead.',
    )
    expect(loginMock).not.toHaveBeenCalled()
  })

  it('shows validation messages from the API on 400', async () => {
    const user = userEvent.setup()
    signupMock.mockRejectedValue(new ApiError(400, 'Password is too weak'))
    renderSignup()

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Password is too weak',
    )
  })

  it('links to the login page', () => {
    renderSignup()

    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/login',
    )
  })
})
