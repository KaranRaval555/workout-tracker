import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import { tokenStorage } from '../infra/tokenStorage'
import { futureClaims, makeJwt } from '../test/jwtFactory'
import { ProtectedRoute, RedirectIfAuthed } from './ProtectedRoute'

const Guarded = () => <p>guarded content</p>
const Public = () => <p>public content</p>
const LoginMarker = () => <p>login page</p>
const HomeMarker = () => <p>home page</p>

function renderWithGuards(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/protected" element={<Guarded />} />
          </Route>
          <Route element={<RedirectIfAuthed />}>
            <Route path="/public" element={<Public />} />
            <Route path="/login" element={<LoginMarker />} />
          </Route>
          <Route path="/" element={<HomeMarker />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('ProtectedRoute', () => {
  it('renders the outlet for an authenticated session', async () => {
    tokenStorage.write(makeJwt(futureClaims()))

    renderWithGuards('/protected')

    expect(await screen.findByText('guarded content')).toBeInTheDocument()
  })

  it('redirects anonymous visitors to /login', async () => {
    renderWithGuards('/protected')

    expect(await screen.findByText('login page')).toBeInTheDocument()
  })
})

describe('RedirectIfAuthed', () => {
  it('redirects authenticated visitors to /', async () => {
    tokenStorage.write(makeJwt(futureClaims()))

    renderWithGuards('/public')

    expect(await screen.findByText('home page')).toBeInTheDocument()
  })

  it('lets anonymous visitors in', async () => {
    renderWithGuards('/public')

    expect(await screen.findByText('public content')).toBeInTheDocument()
  })
})
