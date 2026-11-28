import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { bytes, cores, mib } from '@/engines/units'
import i18n from '@/i18n'
import { useSnapshotStore } from '@/store/snapshotStore'
import type { Snapshot } from '@/types/snapshot'
import { StorageView } from './StorageView'

const snapshot = (): Snapshot =>
  ({
    id: 's1',
    filename: 's1.xlsx',
    fileSize: bytes(0),
    capturedAt: new Date('2026-01-01'),
    vCenterLabel: 'vc-a',
    parsedAt: new Date('2026-01-02'),
    source: 'proxmox',
    guests: [
      {
        vmName: 'vm-1',
        cluster: 'CL_1',
        host: 'esx-1',
        vcpu: cores(4),
        vramMib: mib(8192),
        cpuReadinessPercent: null,
        poweredOn: true,
        powerState: 'poweredOn',
        template: false,
        osConfig: 'RHEL 8',
        osTools: '',
        vmBiosUuid: 'b1',
        vmInstanceUuid: '',
        provisionedMib: mib(1000),
        inUseMib: mib(600),
        path: '[DS_A] vm-1/vm-1.vmx',
        guestType: 'qemu',
      },
    ],
    nodes: [],
    vmUsage: [],
    proxmoxSnapshots: [],
    proxmoxStorageContent: [],
    proxmoxHaResources: [],
    proxmoxHaStatus: [],
    proxmoxBackupJobs: [],
    storages: [
      {
        name: 'DS_A',
        capacityMib: mib(1000),
        freeMib: mib(50),
        provisionedMib: mib(800),
        naa: null,
        type: 'vSAN',
        role: 'vmdata',
        hosts: '2',
        clusterName: 'CL_1',
      },
    ],
    nodeInterfaces: [],

    vmNics: [],
    parseErrors: [],
  }) satisfies Snapshot

describe('StorageView (D-05..D-08)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
    useSnapshotStore.getState().clearAll()
  })

  it('renders the lens toggle, scope control and the factual threshold count line', () => {
    useSnapshotStore.getState().addSnapshot(snapshot())
    render(<StorageView />)
    expect(screen.getByText('Consumption')).not.toBeNull()
    expect(screen.getByText('Capacity')).not.toBeNull()
    expect(screen.getByText('Storage')).not.toBeNull()
    // factual alerts count line (no verdict / no colour) — default datastore 85 %
    expect(screen.getByText(/storages > 85% used/)).not.toBeNull()
  })

  it('switches the lens via the toggle (aria-pressed flips)', async () => {
    useSnapshotStore.getState().addSnapshot(snapshot())
    render(<StorageView />)
    const capacity = screen.getByText('Capacity')
    expect(capacity.getAttribute('aria-pressed')).toBe('false')
    await userEvent.click(capacity)
    expect(capacity.getAttribute('aria-pressed')).toBe('true')
  })

  it('editing a threshold updates the factual count line (no second useMemo)', async () => {
    useSnapshotStore.getState().addSnapshot(snapshot())
    render(<StorageView />)
    const fs = screen.getByLabelText('Storage used %')
    await userEvent.clear(fs)
    await userEvent.type(fs, '50')
    expect(screen.getByText(/storages > 50% used/)).not.toBeNull()
  })
})
