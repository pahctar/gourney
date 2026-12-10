import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { TripDetails } from '../lib/trips'

const createTrip = vi.fn()
const fetchTripDetails = vi.fn()
const updateTrip = vi.fn()
vi.mock('../lib/trips', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/trips')>()),
  createTrip: (...a: unknown[]) => createTrip(...a),
  fetchTripDetails: (...a: unknown[]) => fetchTripDetails(...a),
  updateTrip: (...a: unknown[]) => updateTrip(...a),
}))
// Place search is a convenience; keep tests offline.
vi.mock('../lib/places', () => ({ searchPlaces: vi.fn().mockResolvedValue([]) }))

const { default: Planning } = await import('./Planning')
const { CreateTripDialog } = await import('../components/trips/CreateTripDialog')

const trip = {
  id: '6a3c2f0e-1111-4c4c-8888-000000000001',
  owner_id: 'u1',
  name: 'Bang kachao trip',
  destination: 'Samut Prakarn, Thailand',
  start_date: '2025-12-23',
  end_date: '2025-12-24',
  cover_url: null,
}

function details(role: 'owner' | 'editor' | 'viewer'): TripDetails {
  return {
    trip,
    role,
    days: [
      { trip_id: trip.id, day_number: 1, start_time: '09:00:00', start_place: 'Home' },
      { trip_id: trip.id, day_number: 2, start_time: '09:00:00', start_place: null },
    ],
    travelers: [
      { user_id: 'u1', username: 'mild', display_name: 'Mild', avatar_url: null, role: 'owner' },
      { user_id: 'u2', username: 'pop', display_name: 'Pop', avatar_url: null, role },
    ],
  }
}

function renderPlanning() {
  return render(
    <MemoryRouter initialEntries={[`/trips/${trip.id}`]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/trips/:tripId" element={<Planning />} />
        <Route path="/home" element={<p>Home page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  createTrip.mockReset()
  fetchTripDetails.mockReset()
  updateTrip.mockReset()
})

describe('Create trip', () => {
  function renderDialog() {
    const onClose = vi.fn()
    render(
      <MemoryRouter initialEntries={['/trips/new']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/trips/new" element={<CreateTripDialog onClose={onClose} />} />
          <Route path="/trips/:tripId" element={<p>Planning page</p>} />
        </Routes>
      </MemoryRouter>,
    )
    return { onClose }
  }

  it('shows the Figma fields and button', () => {
    renderDialog()
    const dialog = screen.getByRole('dialog', { name: 'Start a new trip' })
    expect(within(dialog).getByText('Enter your destination and dates')).toBeInTheDocument()
    for (const label of ['Trip name', 'Destination', 'Start at', 'First day', 'Last day']) {
      expect(within(dialog).getByLabelText(label)).toBeInTheDocument()
    }
    expect(within(dialog).getByPlaceholderText('city/area')).toBeInTheDocument()
    expect(within(dialog).getByPlaceholderText('starting point')).toBeInTheDocument()
    expect(within(dialog).getAllByPlaceholderText('DD/MM/YY')).toHaveLength(2)
    expect(within(dialog).getByRole('button', { name: 'Create a trip!' })).toBeInTheDocument()
  })

  it('explains what is missing', async () => {
    renderDialog()
    await userEvent.click(screen.getByRole('button', { name: 'Create a trip!' }))
    expect(screen.getByText('Trip name is required.')).toBeInTheDocument()
    expect(screen.getByText('Destination is required.')).toBeInTheDocument()
    expect(screen.getAllByText('Enter a full date.')).toHaveLength(2)
    expect(createTrip).not.toHaveBeenCalled()
  })

  it('rejects a last day before the first', async () => {
    renderDialog()
    await userEvent.type(screen.getByLabelText('Trip name'), 'Trip')
    await userEvent.type(screen.getByLabelText('Destination'), 'Bangkok')
    await userEvent.type(screen.getByLabelText('First day'), '241225')
    await userEvent.type(screen.getByLabelText('Last day'), '231225')
    await userEvent.click(screen.getByRole('button', { name: 'Create a trip!' }))
    expect(screen.getByText("The last day can't be before the first day.")).toBeInTheDocument()
    expect(createTrip).not.toHaveBeenCalled()
  })

  it('creates the trip and opens its Planning page', async () => {
    createTrip.mockResolvedValue('new-id')
    renderDialog()
    await userEvent.type(screen.getByLabelText('Trip name'), 'Bang kachao trip')
    await userEvent.type(screen.getByLabelText('Destination'), 'Samut Prakarn, Thailand')
    await userEvent.type(screen.getByLabelText('Start at'), 'Home')
    await userEvent.type(screen.getByLabelText('First day'), '231225')
    expect(screen.getByLabelText('First day')).toHaveValue('23/12/25')
    await userEvent.type(screen.getByLabelText('Last day'), '241225')
    await userEvent.click(screen.getByRole('button', { name: 'Create a trip!' }))
    expect(createTrip).toHaveBeenCalledWith({
      name: 'Bang kachao trip',
      destination: 'Samut Prakarn, Thailand',
      startPlace: 'Home',
      startDate: '2025-12-23',
      endDate: '2025-12-24',
    })
    expect(await screen.findByText('Planning page')).toBeInTheDocument()
  })

  it('resets the button and shows the error when saving fails', async () => {
    createTrip.mockRejectedValue({ code: 'PGRST202', message: 'missing' })
    renderDialog()
    await userEvent.type(screen.getByLabelText('Trip name'), 'Trip')
    await userEvent.type(screen.getByLabelText('Destination'), 'Bangkok')
    await userEvent.type(screen.getByLabelText('First day'), '231225')
    await userEvent.type(screen.getByLabelText('Last day'), '231225')
    await userEvent.click(screen.getByRole('button', { name: 'Create a trip!' }))
    expect(await screen.findByRole('alert')).toHaveTextContent("The database isn't set up yet.")
    expect(screen.getByRole('button', { name: 'Create a trip!' })).toBeEnabled()
  })

  it('closes with the ✕ button', async () => {
    const { onClose } = renderDialog()
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalled()
  })
})

describe('Planning header', () => {
  it('shows the trip as in the Figma frame', async () => {
    fetchTripDetails.mockResolvedValue(details('owner'))
    renderPlanning()
    expect(await screen.findByRole('heading', { level: 1, name: /Bang kachao trip/ })).toBeInTheDocument()
    expect(screen.getByText('Samut Prakarn, Thailand')).toBeInTheDocument()
    expect(screen.getByText('December 23-24, 2025')).toBeInTheDocument()
    expect(screen.getByText('2 Travelers')).toBeInTheDocument()
    expect(screen.getByText('+1')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Invite' })).toHaveAttribute('href', '/invite')
    expect(screen.getByRole('tab', { name: 'Day 1 - 23 Tue' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Day 2 - 24 Wed' })).toHaveAttribute('aria-selected', 'false')
  })

  it('switches days', async () => {
    fetchTripDetails.mockResolvedValue(details('owner'))
    renderPlanning()
    await userEvent.click(await screen.findByRole('tab', { name: /Day 2/ }))
    expect(screen.getByRole('tab', { name: /Day 2/ })).toHaveAttribute('aria-selected', 'true')
  })

  it('hides editing and inviting from viewers', async () => {
    fetchTripDetails.mockResolvedValue(details('viewer'))
    renderPlanning()
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('button', { name: 'Edit trip name and cover' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Invite' })).not.toBeInTheDocument()
  })

  it('lets editors rename the trip, but only the owner invites', async () => {
    fetchTripDetails.mockResolvedValue(details('editor'))
    updateTrip.mockResolvedValue({ ...trip, name: 'Bang Kachao day trip' })
    renderPlanning()
    await userEvent.click(await screen.findByRole('button', { name: 'Edit trip name and cover' }))
    expect(screen.queryByRole('link', { name: 'Invite' })).not.toBeInTheDocument()
    const dialog = screen.getByRole('dialog', { name: 'Edit trip' })
    const name = within(dialog).getByLabelText('Trip name')
    await userEvent.clear(name)
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(within(dialog).getByText('Trip name is required.')).toBeInTheDocument()
    await userEvent.type(name, 'Bang Kachao day trip')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(updateTrip).toHaveBeenCalledWith(trip.id, { name: 'Bang Kachao day trip' })
    expect(await screen.findByRole('heading', { level: 1, name: /Bang Kachao day trip/ })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('rejects unsupported cover photos', async () => {
    fetchTripDetails.mockResolvedValue(details('owner'))
    renderPlanning()
    await userEvent.click(await screen.findByRole('button', { name: 'Edit trip name and cover' }))
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    await userEvent.upload(input, new File(['x'], 'cover.gif', { type: 'image/gif' }), { applyAccept: false })
    expect(screen.getByText('Photos must be JPG, PNG or WebP, up to 5 MB.')).toBeInTheDocument()
  })

  it('"Finish planning" goes back to Home', async () => {
    fetchTripDetails.mockResolvedValue(details('owner'))
    renderPlanning()
    await userEvent.click(await screen.findByRole('button', { name: 'Finish planning' }))
    expect(await screen.findByText('Home page')).toBeInTheDocument()
  })

  it('says so when the trip is missing or not shared with you', async () => {
    fetchTripDetails.mockResolvedValue(null)
    renderPlanning()
    expect(await screen.findByText("We couldn't find this trip.")).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/home')
  })

  it('offers Try again when loading fails', async () => {
    fetchTripDetails.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue(details('owner'))
    renderPlanning()
    expect(await screen.findByText("Couldn't load this trip.")).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { level: 1, name: /Bang kachao trip/ })).toBeInTheDocument()
  })
})
