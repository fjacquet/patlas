import { describe, expect, it } from 'vitest'
import { cores, mib } from '@/engines/units'
import { first } from '@/test/arrays'
import type { GuestRow } from '@/types/guest'
import { aggregateVmsPerCluster } from './vinfoMerge'

const vm = (over: Partial<GuestRow>): GuestRow => ({
  vmName: 'vm-1',
  cluster: 'C1',
  host: 'esx-1',
  vcpu: cores(4),
  vramMib: mib(8192),
  poweredOn: true,
  powerState: 'poweredOn',
  template: false,
  osConfig: 'Ubuntu Linux (64-bit)',
  osTools: '',
  vmInstanceUuid: '',
  guestType: 'qemu',
  provisionedMib: mib(40_960),
  inUseMib: mib(20_480),
  path: '',
  ...over,
})

describe('aggregateVmsPerCluster — accounting modes (Critical-6)', () => {
  const rows = [
    vm({ vmName: 'on', poweredOn: true, vcpu: cores(4), vramMib: mib(8192) }),
    vm({ vmName: 'off', poweredOn: false, vcpu: cores(2), vramMib: mib(4096) }),
  ]

  it('configured keeps powered-off VMs in vCPU/vRAM sums', () => {
    const c = first(aggregateVmsPerCluster(rows, 'configured'))
    expect(c.vmCount).toBe(2)
    expect(c.vcpuAllocated as number).toBe(6)
    expect(c.vramAllocatedMib as number).toBe(12_288)
  })

  it('active excludes powered-off VMs', () => {
    const c = first(aggregateVmsPerCluster(rows, 'active'))
    expect(c.vmCount).toBe(1)
    expect(c.vcpuAllocated as number).toBe(4)
  })
})
