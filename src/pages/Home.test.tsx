import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { Profile } from '../lib/profile'

const signOut = vi.fn().mockResolvedValue(undefined)
const profile: Profile = { id: 'u1', username: 'mild', display_name: 'Mild', date_of_birth: null, avatar_url: null }

vi.mock('../lib/auth', () => ({ useAuth: () => ({ signOut, user: { id: 'u1' } }) }))
vi.mock('../lib/profile', () => ({
  useProfile: () => ({ profile, loading: false, error: null, reload: vi.fn(), setProfile: vi.fn() }),
}))

const listMyTrips = vi.fn()
vi.mock('../lib/trips', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/trips')>()),
  listMyTrips: () => listMyTrips(),
}))

const { AppLayout } = await import('../components/app/AppLayout')
const { default: Home } = await import('./Home')
const { default: ComingSoon } = await import('./ComingSoon')
const { COMING_SOON } = await import('../components/app/nav')

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/home" element={<Home />} />
          {COMING_SOON.map(({ path, name }) => (
            <Route key={path} path={path} element={<ComingSoon name={name} />} />
          ))}
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => listMyTrips.mockResolvedValue([]))
afterEach(() => vi.useRealTimers())

describe('Home', () => {
  it('greets the user by name for the time of day', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 8, 9, 30)) // Tuesday morning
    renderAt('/home')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Morning, Mild')
    expect(screen.getByText('Ready to plan your journey?')).toBeInTheDocument()
  })

  it('shows Evening after 18:00', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 8, 19, 0))
    renderAt('/home')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Evening, Mild')
  })

  it('shows empty states instead of sample trips and friends', async () => {
    renderAt('/home')
    expect(await screen.findByText('No trip yet')).toBeInTheDocument()
    expect(screen.getByText('Start planning your first one!')).toBeInTheDocument()
    expect(screen.getByText('No friends yet')).toBeInTheDocument()
    expect(screen.getByText('Add a friend to see when they’re free')).toBeInTheDocument()
    expect(screen.queryByText('Let’s go UK')).not.toBeInTheDocument()
    expect(screen.queryByText('Friend A')).not.toBeInTheDocument()
  })

  it('lists the user\'s trips with dates and other travellers', async () => {
    listMyTrips.mockResolvedValue([
      { id: 't1', owner_id: 'u1', name: 'Bang Kachao trip', destination: 'Samut Prakarn, Thailand', start_date: '2025-12-23', end_date: '2025-12-24', cover_url: null, travelers: 2 },
    ])
    renderAt('/home')
    const card = await screen.findByRole('link', { name: /Bang Kachao trip/ })
    expect(card).toHaveAttribute('href', '/trips/t1')
    expect(within(card).getByText('December 23-24, 2025')).toBeInTheDocument()
    expect(within(card).getByLabelText('2 travelers')).toHaveTextContent('+1')
    expect(screen.queryByText('No trip yet')).not.toBeInTheDocument()
  })

  it('shows seven days starting with today, every day not set', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 8, 12, 0)) // Tuesday 8 December
    renderAt('/home')
    const week = within(screen.getByRole('region', { name: 'This week' })).getAllByRole('listitem')
    expect(week).toHaveLength(7)
    expect(week.every((li) => li.getAttribute('aria-label')?.endsWith('not set'))).toBe(true)
    expect(week[0]).toHaveAttribute('aria-label', 'Tuesday 8 December, today: not set')
    expect(week[1]).toHaveAttribute('aria-label', 'Wednesday 9 December: not set')
  })

  it('links every unbuilt feature to a coming-soon page', () => {
    renderAt('/home')
    expect(screen.getByRole('link', { name: 'Start planning' })).toHaveAttribute('href', '/trips/new')
    expect(screen.getByRole('link', { name: 'See all' })).toHaveAttribute('href', '/trips')
    expect(screen.getByRole('link', { name: 'Add friend' })).toHaveAttribute('href', '/friends/add')
    expect(screen.getByRole('link', { name: 'Notifications' })).toHaveAttribute('href', '/notifications')
    for (const label of ['Home', 'Trips', 'Available', 'History']) {
      expect(screen.getAllByRole('link', { name: label }).length).toBeGreaterThan(0)
    }
    expect(screen.getAllByRole('link', { name: 'Message' })[0]).toHaveAttribute('href', '/messages')
    expect(screen.getAllByRole('link', { name: 'Setting' })[0]).toHaveAttribute('href', '/settings')
  })

  it('opens a coming-soon page with a way back', async () => {
    renderAt('/home')
    await userEvent.setup().click(screen.getByRole('link', { name: 'Add friend' }))
    expect(screen.getByRole('heading', { name: 'Adding friends is coming soon' })).toBeInTheDocument()
    expect(screen.getByText('We’re still building this part of Gourney.')).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('link', { name: 'Back to Home' }))
    expect(screen.getByText('Ready to plan your journey?')).toBeInTheDocument()
  })

  it('logs out from the avatar menu', async () => {
    renderAt('/home')
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Mild/ }))
    await user.click(screen.getByRole('menuitem', { name: 'Log out' }))
    expect(signOut).toHaveBeenCalled()
  })
})
