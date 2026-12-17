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
vi.mock('../lib/auth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/auth')>()),
  useAuth: () => ({ user: { id: 'u1' } }),
}))
const listStops = vi.fn()
const addStop = vi.fn()
const updateStop = vi.fn()
const deleteStop = vi.fn()
const updateDay = vi.fn()
vi.mock('../lib/stops', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/stops')>()),
  listStops: (...a: unknown[]) => listStops(...a),
  addStop: (...a: unknown[]) => addStop(...a),
  updateStop: (...a: unknown[]) => updateStop(...a),
  deleteStop: (...a: unknown[]) => deleteStop(...a),
  updateDay: (...a: unknown[]) => updateDay(...a),
}))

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
  listStops.mockReset().mockResolvedValue([])
  addStop.mockReset()
  updateStop.mockReset().mockResolvedValue(undefined)
  deleteStop.mockReset().mockResolvedValue(undefined)
  updateDay.mockReset().mockResolvedValue(undefined)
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
    for (const label of ['Trip name', 'Destination', 'First day', 'Last day']) {
      expect(within(dialog).getByLabelText(label)).toBeInTheDocument()
    }
    expect(within(dialog).getByPlaceholderText('city/area')).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Start at')).toHaveAttribute('placeholder', 'starting point')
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

  it('picks the dates from a pop-up calendar', async () => {
    renderDialog()
    await userEvent.type(screen.getByLabelText('First day'), '011225')
    const first = screen.getByRole('dialog', { name: 'First day calendar' })
    expect(within(first).getByText('December 2025')).toBeInTheDocument()
    await userEvent.click(within(first).getByRole('button', { name: 'Tuesday, 23 December 2025' }))
    expect(screen.getByLabelText('First day')).toHaveValue('23/12/25')
    // The Last day calendar opens next; days before the first, or more than
    // 30 days after it, can't be picked.
    const last = screen.getByRole('dialog', { name: 'Last day calendar' })
    expect(screen.getByLabelText('Last day')).toHaveFocus()
    expect(within(last).getByRole('button', { name: 'Monday, 22 December 2025' })).toBeDisabled()
    await userEvent.click(within(last).getByRole('button', { name: 'Next month' }))
    expect(within(last).getByRole('button', { name: 'Wednesday, 21 January 2026' })).toBeEnabled()
    expect(within(last).getByRole('button', { name: 'Thursday, 22 January 2026' })).toBeDisabled()
    await userEvent.click(within(last).getByRole('button', { name: 'Previous month' }))
    await userEvent.click(within(last).getByRole('button', { name: 'Wednesday, 24 December 2025' }))
    expect(screen.getByLabelText('Last day')).toHaveValue('24/12/25')
    expect(screen.queryByRole('dialog', { name: 'Last day calendar' })).not.toBeInTheDocument()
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

describe('Planning sheet', () => {
  function s(id: string, position: number, destination: string, travel: number | null, stay: number | null, extra: object = {}) {
    return {
      id,
      trip_id: trip.id,
      day_number: 1,
      position,
      destination,
      travel_mode: 'car',
      travel_minutes: travel,
      stay_minutes: stay,
      start_time_override: null,
      note: '',
      ...extra,
    }
  }
  const sample = () => [
    s('a', 1, 'mrt ladprao', 55, 15),
    s('b', 2, 'mrt QSNCC', 35, 5, { travel_mode: 'mrt_bts', note: 'parking fee 15 bahts/hour' }),
    s('c', 3, 'home', 40, null),
  ]

  function withStart() {
    const d = details('owner')
    d.days[0].start_time = '08:30:00'
    return d
  }

  it('shows the stops with times worked out, and the day totals', async () => {
    fetchTripDetails.mockResolvedValue(withStart())
    listStops.mockResolvedValue(sample())
    renderPlanning()
    expect(await screen.findByDisplayValue('mrt ladprao')).toBeInTheDocument()
    for (const h of ['Start at', 'Destination', 'Travel by', 'Time', 'Travel (min)', 'Stay (min)', 'Note']) {
      expect(screen.getByRole('columnheader', { name: h })).toBeInTheDocument()
    }
    const rows = screen.getAllByRole('row')
    expect(within(rows[1]).getByRole('textbox', { name: 'Start at' })).toHaveValue('Home')
    expect(within(rows[1]).getByText('08:30–09:25')).toBeInTheDocument()
    expect(within(rows[2]).getByText('mrt ladprao')).toBeInTheDocument()
    expect(within(rows[2]).getByText('09:40–10:15')).toBeInTheDocument()
    expect(within(rows[2]).getByText('MRT/BTS')).toBeInTheDocument()
    expect(within(rows[3]).getByText('10:20–11:00')).toBeInTheDocument()
    expect(screen.getByText('Day 1 · ends 11:00')).toBeInTheDocument()
    expect(screen.getByText('travel 2h 10m · stay 20m')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /starts at 08:30/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Find places from a link' })).toHaveAttribute('href', '/find-places')
  })

  it('saves edits and recalculates the times', async () => {
    fetchTripDetails.mockResolvedValue(withStart())
    listStops.mockResolvedValue(sample())
    renderPlanning()
    const travel = (await screen.findAllByRole('textbox', { name: 'Travel minutes' }))[0]
    await userEvent.clear(travel)
    await userEvent.type(travel, '45{Enter}')
    expect(updateStop).toHaveBeenCalledWith('a', { travel_minutes: 45 })
    expect(screen.getByText('08:30–09:15')).toBeInTheDocument()
    expect(screen.getByText('09:30–10:05')).toBeInTheDocument()
    expect(await screen.findByText('Saved')).toBeInTheDocument()

    await userEvent.click(screen.getAllByRole('button', { name: /^Travel by/ })[0])
    await userEvent.click(within(screen.getByRole('listbox', { name: 'Travel by' })).getByRole('option', { name: 'boat' }))
    expect(updateStop).toHaveBeenCalledWith('a', { travel_mode: 'boat' })
  })

  it('lets a row start later, and changes the day start time', async () => {
    fetchTripDetails.mockResolvedValue(withStart())
    listStops.mockResolvedValue(sample())
    renderPlanning()
    await userEvent.click(await screen.findByRole('button', { name: /^Time 09:40–10:15/ }))
    const leave = screen.getByLabelText('Leave at')
    await userEvent.clear(leave)
    await userEvent.type(leave, '10:00')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(updateStop).toHaveBeenCalledWith('b', { start_time_override: '10:00' })
    expect(screen.getByText('10:00–10:35')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /starts at 08:30/ }))
    const start = screen.getByLabelText('Day 1 starts at')
    await userEvent.clear(start)
    await userEvent.type(start, '07:00')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(updateDay).toHaveBeenCalledWith(trip.id, 1, { start_time: '07:00' })
    expect(screen.getByText('07:00–07:55')).toBeInTheDocument()
  })

  it('adds, moves and deletes stops', async () => {
    fetchTripDetails.mockResolvedValue(withStart())
    listStops.mockResolvedValue(sample())
    addStop.mockResolvedValue(s('d', 4, '', null, null, { travel_mode: null }))
    renderPlanning()
    await userEvent.click(await screen.findByRole('button', { name: /Add a stop/ }))
    expect(addStop).toHaveBeenCalledWith(trip.id, 1, 4)
    // The new stop's Destination is ready to type into.
    const destination = screen.getAllByRole('textbox', { name: 'Destination' })[3]
    expect(destination).toHaveFocus()
    await userEvent.type(destination, 'Wat Bang Nam Phueng{Enter}')
    expect(updateStop).toHaveBeenCalledWith('d', { destination: 'Wat Bang Nam Phueng' })

    await userEvent.click(screen.getByRole('button', { name: 'Stop 3 options' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move up' }))
    expect(updateStop).toHaveBeenCalledWith('c', { position: 1.5 })

    await userEvent.click(screen.getByRole('button', { name: 'Stop 1 options' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move to Day 2 - 24 Wed' }))
    expect(updateStop).toHaveBeenCalledWith('a', { day_number: 2, position: 1 })

    await userEvent.click(screen.getByRole('button', { name: 'Stop 1 options' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Delete' }))
    expect(deleteStop).toHaveBeenCalledWith('c')
  })

  it('shows "Couldn\'t save" with Try again when saving fails', async () => {
    fetchTripDetails.mockResolvedValue(withStart())
    listStops.mockResolvedValue(sample())
    updateStop.mockRejectedValueOnce(new TypeError('offline')).mockResolvedValue(undefined)
    renderPlanning()
    const note = (await screen.findAllByRole('textbox', { name: 'Note' }))[0]
    await userEvent.type(note, 'bring cash{Enter}')
    expect(await screen.findByText(/Couldn't save/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Saved')).toBeInTheDocument()
    expect(updateStop).toHaveBeenCalledTimes(2)
  })

  it('is read-only for viewers', async () => {
    fetchTripDetails.mockResolvedValue({ ...withStart(), role: 'viewer' })
    listStops.mockResolvedValue(sample())
    renderPlanning()
    expect(await screen.findAllByText('mrt QSNCC', { selector: 'td span' })).toHaveLength(2)
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Add a stop/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /options/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Find places from a link' })).not.toBeInTheDocument()
  })

  it('invites the first stop on an empty day', async () => {
    fetchTripDetails.mockResolvedValue(withStart())
    renderPlanning()
    expect(await screen.findByRole('button', { name: /Add your first stop/ })).toBeInTheDocument()
  })
})
