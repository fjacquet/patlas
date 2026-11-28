import { cores as coresOf, mib } from '@/engines/units'
import type { AccountingMode, ClusterVmStats } from '@/types/estate'
import type { GuestRow } from '@/types/guest'

/**
 * VM-side rollup for one cluster — ported from vsizer `vinfoMerge.ts`.
 * Deviations vs the port:
 * - The ONE genuine logic change (Critical-6): the powered-off filter is
 *   now mode-driven — `if (mode !== 'configured' && !row.poweredOn)`.
 *   `configured` keeps powered-off VMs in the vCPU/vRAM sums.
 * - `v.vramMb` → `v.vramMib: MiB`; `v.vcpu` is branded `Cores`.
 * - vsizer's active-memory sum chain is DROPPED — vatlas' Phase-1
 *   `GuestRow` does not parse active memory, so it would be dead code.
 */

const groupByCluster = (rows: GuestRow[], mode: AccountingMode): Map<string, GuestRow[]> => {
  const out = new Map<string, GuestRow[]>()
  for (const row of rows) {
    // Configured = all VMs; Active / Storage-realistic exclude powered-off
    // from the vCPU/vRAM sums (Critical-6, RESEARCH §Three Accounting Modes).
    if (mode !== 'configured' && !row.poweredOn) continue
    if (row.cluster.length === 0) continue
    const list = out.get(row.cluster) ?? []
    list.push(row)
    out.set(row.cluster, list)
  }
  return out
}

/**
 * Group VMs by cluster (accounting-mode aware) and sum allocations.
 */
export const aggregateVmsPerCluster = (
  vinfo: GuestRow[],
  mode: AccountingMode,
): ClusterVmStats[] => {
  const grouped = groupByCluster(vinfo, mode)
  const out: ClusterVmStats[] = []
  for (const [cluster, vms] of grouped) {
    out.push({
      cluster,
      vmCount: vms.length,
      vcpuAllocated: coresOf(vms.reduce((acc, v) => acc + (v.vcpu as number), 0)),
      vramAllocatedMib: mib(vms.reduce((acc, v) => acc + (v.vramMib as number), 0)),
    })
  }
  return out
}
