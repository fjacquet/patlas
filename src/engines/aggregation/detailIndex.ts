import type { DatastoreAggregate, DatastoreDetailEntry, VmDetailEntry } from '@/types/estate'
import type { GuestRow } from '@/types/guest'
import type { StorageRow, VmNicRow } from '@/types/snapshot'
import type { ThresholdInput } from './thresholdFlags'
import type { VsanRelinkResult } from './vsanRelink'

/**
 * P9 LC-4 per-datastore + per-VM drill projections. Pure; composed in the
 * single `buildEstateView` pass (the `clusterDetail` precedent — a keyed
 * Map on `EstateView`, no second `useMemo`). Every value is calculated
 * from already-parsed columns; not-derivable values are `null`/empty so
 * the presenter renders the em-dash sentinel (never fabricated).
 *
 * Pure: no React/Zustand/Zod/DOM.
 */

/** Anchored, linear, non-backtracking — applied via `String.prototype.match`
 *  (same `[full, group]` shape for a non-global regex; avoids the
 *  security-hook token gotcha). The `[datastore]` token of `vInfo.Path`. */
const PATH_BRACKET = /^\[([^\]]+)\]/

const parsePathDatastore = (path: string): string | null => {
  const m = path.match(PATH_BRACKET)
  return m?.[1] ? m[1].trim() : null
}

/** Parse the RVTools `vDatastore.Hosts` COUNT (binding memory: it is a
 *  count, never a name list). Non-numeric/empty ⇒ `null` (em-dash). */
const hostCountOf = (raw: string): number | null => {
  const t = raw.trim()
  if (t === '') return null
  const n = Number(t)
  return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : null
}

const dedupeKey = (row: StorageRow): string => row.naa ?? row.name

export const buildDatastoreDetail = (
  datastores: DatastoreAggregate[],
  vdatastore: StorageRow[],
  vsan: VsanRelinkResult,
  thresholds: ThresholdInput,
): Map<string, DatastoreDetailEntry> => {
  // First raw row per dedupe key (the `Hosts` count is identical across a
  // shared LUN's rows — first-row rule, like perDatastore capacity).
  const rawByKey = new Map<string, StorageRow>()
  for (const row of vdatastore) {
    const k = dedupeKey(row)
    if (!rawByKey.has(k)) rawByKey.set(k, row)
  }
  const out = new Map<string, DatastoreDetailEntry>()
  for (const d of datastores) {
    const raw = rawByKey.get(d.key)
    const usedPct = d.usedRatio * 100
    out.set(d.key, {
      key: d.key,
      name: d.name,
      type: d.type,
      capacityMib: d.capacityMib,
      freeMib: d.freeMib,
      usedMib: d.usedMib,
      provisionedMib: d.provisionedMib,
      usedRatio: d.usedRatio,
      sharedDuplicateCount: d.sharedDuplicateCount,
      hostCount: raw ? hostCountOf(raw.hosts) : null,
      vms: vsan.datastoreVms.get(d.name) ?? [],
      dsFlagged: usedPct > thresholds.dsUsedPct,
      luFlagged: usedPct > thresholds.luUsedPct,
    })
  }
  return out
}

export const buildVmDetail = (merged: {
  guests: GuestRow[]
  vmNics?: VmNicRow[]
}): Map<string, VmDetailEntry> => {
  // NIC attachments: map Proxmox VmNicRow → { bridge, tag } shape for the
  // per-VM detail view (bridge = Linux bridge name, e.g. vmbr0; tag = VLAN
  // tag as string or empty string when untagged). Deduped per VM.
  const bridgesByVm = new Map<string, { bridge: string; tag: string }[]>()
  const bridgesSeen = new Map<string, Set<string>>()
  for (const n of merged.vmNics ?? []) {
    const seen = bridgesSeen.get(n.vmName) ?? new Set<string>()
    const tag = n.tag !== null ? String(n.tag) : ''
    const sig = `${n.bridge}:${tag}`
    if (seen.has(sig)) continue
    seen.add(sig)
    bridgesSeen.set(n.vmName, seen)
    const list = bridgesByVm.get(n.vmName) ?? []
    list.push({ bridge: n.bridge, tag })
    bridgesByVm.set(n.vmName, list)
  }

  const out = new Map<string, VmDetailEntry>()
  for (const vm of merged.guests) {
    if (out.has(vm.vmName)) continue // first-occurrence wins (merge dedupe parity)
    const ds = parsePathDatastore(vm.path ?? '')
    out.set(vm.vmName, {
      vmName: vm.vmName,
      cluster: vm.cluster,
      host: vm.host,
      os: vm.osTools || vm.osConfig,
      vcpu: vm.vcpu,
      vramMib: vm.vramMib,
      provisionedMib: vm.provisionedMib,
      inUseMib: vm.inUseMib,
      poweredOn: vm.poweredOn,
      bridges: bridgesByVm.get(vm.vmName) ?? [],
      datastores: ds ? [ds] : [],
    })
  }
  return out
}
