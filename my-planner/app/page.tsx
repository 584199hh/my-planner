import { AppShell } from '@/components/plan/app-shell'
import { PlanStoreProvider } from '@/components/plan/store'

export default function Page() {
  return (
    <PlanStoreProvider>
      <AppShell />
    </PlanStoreProvider>
  )
}
