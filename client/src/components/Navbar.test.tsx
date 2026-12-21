import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import { tokenStorage } from '../infra/tokenStorage'
import { futureClaims, makeJwt } from '../test/jwtFactory'
import { Navbar } from './Navbar'

function renderNavbar(username = 'karan') {
  tokenStorage.write(makeJwt(futureClaims({ username })))

  return render(
    <MemoryRouter>
      <AuthProvider>
        <Navbar />
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('Navbar', () => {
  it('renders the brand and all main navigation links', async () => {
    renderNavbar()

    expect(await screen.findByText('Workout Tracker')).toBeInTheDocument()
    // Desktop and mobile nav rows both exist in the DOM; CSS hides one per breakpoint.
    expect(
      screen.getAllByRole('navigation', { name: 'Main navigation' }),
    ).toHaveLength(2)
    for (const label of ['Dashboard', 'Workouts', 'Exercises']) {
      expect(
        screen.getAllByRole('link', { name: label }).length,
      ).toBeGreaterThan(0)
    }
  })

  it('shows the signed-in username', async () => {
    renderNavbar('karan')

    expect(await screen.findByText('karan')).toBeInTheDocument()
  })

  it('clears the session on logout', async () => {
    const user = userEvent.setup()
    renderNavbar()

    await user.click(await screen.findByRole('button', { name: /log out/i }))

    await waitFor(() => expect(tokenStorage.read()).toBeNull())
  })
})
