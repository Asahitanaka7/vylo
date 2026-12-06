import { createRootRoute, Outlet } from '@tanstack/react-router'
import { AppShell } from '@/components/layout/AppShell'
import { VlyoIdentityProvider } from '@/lib/vlyo-identity'

export const Route = createRootRoute({
  component: () => (
    <VlyoIdentityProvider>
      <AppShell>
        <Outlet />
      </AppShell>
    </VlyoIdentityProvider>
  ),
})
