import { type ComponentType, lazy, Suspense, useState } from 'react'
import { ErrorBoundary } from 'react-error-boundary'
import { Toaster } from 'sonner'
import { GlobalDashboard } from './components/dashboard/GlobalDashboard'
import { ExportButtons } from './components/ExportButtons'
import { FallbackError } from './components/FallbackError'
import { LanguageToggle } from './components/LanguageToggle'
import { PrivacyBadge } from './components/PrivacyBadge'
import { SnapshotListSidebar } from './components/SnapshotListSidebar'
import { ThemeToggle } from './components/ThemeToggle'
import { UploadZone } from './components/UploadZone'
import { type AppView, ViewToggle } from './components/ViewToggle'
import { useSnapshotUpload } from './hooks/useSnapshotUpload'
import { useTheme } from './hooks/useTheme'
import { selectHasSnapshots, useSnapshotStore } from './store/snapshotStore'

// Every view except the landing dashboard loads on first visit, keeping the initial
// chunk under the bundle-size budget (scripts/check-bundle-size.mjs).
const view = <T extends Record<string, ComponentType>>(
  load: () => Promise<T>,
  name: keyof T & string,
) => lazy(() => load().then((m) => ({ default: m[name] as ComponentType })))

const ClusterHealthView = view(
  () => import('./components/clusterhealth/ClusterHealthView'),
  'ClusterHealthView',
)
const EosView = view(() => import('./components/eos/EosView'), 'EosView')
const GovernanceView = view(
  () => import('./components/governance/GovernanceView'),
  'GovernanceView',
)
const HostsView = view(() => import('./components/hosts/HostsView'), 'HostsView')
const InventoryView = view(() => import('./components/inventory/InventoryView'), 'InventoryView')
const MonsterVmView = view(() => import('./components/monstervm/MonsterVmView'), 'MonsterVmView')
const NetworkView = view(() => import('./components/network/NetworkView'), 'NetworkView')
const PlanningView = view(() => import('./components/planning/PlanningView'), 'PlanningView')
const ProtectionView = view(
  () => import('./components/protection/ProtectionView'),
  'ProtectionView',
)
const RightSizingView = view(
  () => import('./components/rightsizing/RightSizingView'),
  'RightSizingView',
)
const RrdHeadroomView = view(() => import('./components/rrd/RrdHeadroomView'), 'RrdHeadroomView')
const StorageGrowthView = view(
  () => import('./components/rrd/StorageGrowthView'),
  'StorageGrowthView',
)
const SnapshotSprawlView = view(
  () => import('./components/snapshots/SnapshotSprawlView'),
  'SnapshotSprawlView',
)
const StorageView = view(() => import('./components/storage/StorageView'), 'StorageView')
const StorageContentView = view(
  () => import('./components/storagecontent/StorageContentView'),
  'StorageContentView',
)
const TrendsView = view(() => import('./components/trends/TrendsView'), 'TrendsView')

function App() {
  const { resolved } = useTheme()
  const hasSnapshots = useSnapshotStore(selectHasSnapshots)
  const { upload, isUploading } = useSnapshotUpload()
  const [activeView, setActiveView] = useState<AppView>('dashboard')

  return (
    <ErrorBoundary FallbackComponent={FallbackError}>
      <div className="flex min-h-screen flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-3 dark:border-surface-700">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold text-slate-700 dark:text-slate-200">pAtlas</h1>
            <PrivacyBadge />
          </div>
          <div className="flex items-center gap-2">
            {hasSnapshots ? <ExportButtons /> : null}
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </header>
        {hasSnapshots ? (
          <div className="flex flex-1 overflow-hidden">
            {/* ONE left column: the primary nav (vertical) sits at the top of
                the snapshot sidebar, above the drop zone + snapshot list — no
                more two separate left rails. Keyboard/ARIA unchanged. */}
            <SnapshotListSidebar
              header={
                <ViewToggle value={activeView} onChange={setActiveView} orientation="vertical" />
              }
            />
            <Suspense fallback={<main className="flex-1" />}>
              {activeView === 'inventory' ? (
                <InventoryView />
              ) : activeView === 'hosts' ? (
                <HostsView />
              ) : activeView === 'rrdheadroom' ? (
                <RrdHeadroomView />
              ) : activeView === 'storagegrowth' ? (
                <StorageGrowthView />
              ) : activeView === 'planning' ? (
                <PlanningView />
              ) : activeView === 'eos' ? (
                <EosView />
              ) : activeView === 'trends' ? (
                <TrendsView />
              ) : activeView === 'storage' ? (
                <StorageView />
              ) : activeView === 'network' ? (
                <NetworkView />
              ) : activeView === 'rightsizing' ? (
                <RightSizingView />
              ) : activeView === 'monstervm' ? (
                <MonsterVmView />
              ) : activeView === 'snapshots' ? (
                <SnapshotSprawlView />
              ) : activeView === 'storagecontent' ? (
                <StorageContentView />
              ) : activeView === 'clusterhealth' ? (
                <ClusterHealthView />
              ) : activeView === 'protection' ? (
                <ProtectionView />
              ) : activeView === 'governance' ? (
                <GovernanceView />
              ) : (
                <GlobalDashboard />
              )}
            </Suspense>
          </div>
        ) : (
          <main className="flex flex-1 items-center justify-center p-8">
            <UploadZone onFiles={upload} disabled={isUploading} variant="hero" />
          </main>
        )}
      </div>
      <Toaster theme={resolved} position="bottom-right" />
    </ErrorBoundary>
  )
}

export default App
