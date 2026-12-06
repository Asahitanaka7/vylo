import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { RouteLoading } from './components/layout/route-loading'
import { TooltipProvider } from './components/ui/tooltip'
import { DemoProvider } from './lib/demo-provider'
import { IdentityProvider } from './lib/identity/identity-provider'
import { useIdentity } from './lib/identity/use-identity'

const SocialProvider = lazy(() =>
  import('./lib/social/social-provider').then((module) => ({ default: module.SocialProvider })),
)
const AppShell = lazy(() =>
  import('./components/layout/app-shell').then((module) => ({ default: module.AppShell })),
)
const AccountManagementPage = lazy(() =>
  import('./features/identity/account-management-page').then((module) => ({ default: module.AccountManagementPage })),
)
const AuthPage = lazy(() =>
  import('./features/identity/auth-page').then((module) => ({ default: module.AuthPage })),
)
const PlayerProfilesPage = lazy(() =>
  import('./features/identity/player-profiles-page').then((module) => ({ default: module.PlayerProfilesPage })),
)
const VlyoAccountPage = lazy(() =>
  import('./features/identity/vlyo-account-page').then((module) => ({ default: module.VlyoAccountPage })),
)
const HomePage = lazy(() =>
  import('./features/home/home-page').then((module) => ({ default: module.HomePage })),
)
const InstallationsPage = lazy(() =>
  import('./features/launcher/installations-page').then((module) => ({ default: module.InstallationsPage })),
)
const RoadmapPage = lazy(() =>
  import('./features/roadmap/roadmap-page').then((module) => ({ default: module.RoadmapPage })),
)
const SettingsPage = lazy(() =>
  import('./features/settings/settings-page').then((module) => ({ default: module.SettingsPage })),
)
const ProfileEditorPage = lazy(() =>
  import('./features/social/profile-editor-page').then((module) => ({ default: module.ProfileEditorPage })),
)
const PlayerDirectoryPage = lazy(() =>
  import('./features/social/player-directory-page').then((module) => ({ default: module.PlayerDirectoryPage })),
)
const PlayerSocialProfilePage = lazy(() =>
  import('./features/social/player-social-profile-page').then((module) => ({ default: module.PlayerSocialProfilePage })),
)
const ProfilePrivacyPage = lazy(() =>
  import('./features/social/profile-privacy-page').then((module) => ({ default: module.ProfilePrivacyPage })),
)

function AuthenticatedShell() {
  const { isAuthenticated } = useIdentity()
  return isAuthenticated ? (
    <Suspense fallback={<RouteLoading inline />}>
      <SocialProvider><AppShell /></SocialProvider>
    </Suspense>
  ) : <Navigate replace to="/auth/welcome" />
}

export default function App() {
  return (
    <BrowserRouter>
      <DemoProvider>
        <IdentityProvider>
          <TooltipProvider>
            <Suspense fallback={<RouteLoading />}>
              <Routes>
                <Route element={<AuthPage />} path="/auth" />
                <Route element={<AuthPage />} path="/auth/:screen" />
                <Route element={<AuthenticatedShell />} path="/">
                  <Route element={<HomePage />} index />
                  <Route element={<InstallationsPage view="launcher" />} path="play" />
                  <Route element={<InstallationsPage />} path="installations" />
                  <Route element={<SettingsPage />} path="settings" />
                  <Route element={<RoadmapPage />} path="roadmap" />
                  <Route element={<VlyoAccountPage />} path="account" />
                  <Route element={<AccountManagementPage />} path="accounts" />
                  <Route element={<PlayerProfilesPage />} path="profiles" />
                  <Route element={<PlayerDirectoryPage />} path="players" />
                  <Route element={<PlayerSocialProfilePage />} path="player/:username" />
                  <Route element={<PlayerSocialProfilePage ownProfile />} path="my-profile" />
                  <Route element={<ProfileEditorPage />} path="profile/edit" />
                  <Route element={<ProfilePrivacyPage />} path="profile/privacy" />
                  <Route element={<Navigate replace to="/" />} path="*" />
                </Route>
              </Routes>
            </Suspense>
          </TooltipProvider>
        </IdentityProvider>
      </DemoProvider>
    </BrowserRouter>
  )
}
