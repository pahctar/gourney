import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './lib/auth'
import { ProfileProvider } from './lib/profile'
import { PublicOnly, RequireAuth, RequireProfile } from './routes/guards'
import { AppLayout } from './components/app/AppLayout'
import { COMING_SOON } from './components/app/nav'
import Login from './pages/Login'
import Signup from './pages/Signup'
import CreateProfile from './pages/CreateProfile'
import Home from './pages/Home'
import ComingSoon from './pages/ComingSoon'

/** Signed-in area: session required, profile loaded once for all pages inside. */
function SignedIn() {
  return (
    <RequireAuth>
      <ProfileProvider>
        <Outlet />
      </ProfileProvider>
    </RequireAuth>
  )
}

/** The app proper: profile finished, shared shell (Home BG, top bar, navigation). */
function AppShell() {
  return (
    <RequireProfile>
      <AppLayout />
    </RequireProfile>
  )
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
      <Route path="/signup" element={<PublicOnly><Signup /></PublicOnly>} />
      <Route element={<SignedIn />}>
        {/* New users must finish Create profile before anything else. */}
        <Route path="/create-profile" element={<RequireProfile mode="incomplete"><CreateProfile /></RequireProfile>} />
        <Route element={<AppShell />}>
          <Route path="/home" element={<Home />} />
          {COMING_SOON.map(({ path, name }) => (
            <Route key={path} path={path} element={<ComingSoon name={name} />} />
          ))}
        </Route>
      </Route>
      {/* Everything else requires sign-in; signed-in users land on Home. */}
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
