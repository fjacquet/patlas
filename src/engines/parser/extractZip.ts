import { unzipSync } from 'fflate'

/** Extract the Proxmox report bundle. The `.zip` contains `report.xlsx` and
 *  (optionally) `network-diagram.svg`. Runs in the worker only.
 *
 *  Returns `{ xlsx: null, networkSvg: null }` when the zip contains no inner
 *  `.xlsx` entry — this signals a bare `.xlsx` file (which is itself a ZIP)
 *  rather than a Proxmox bundle. */
// Real cv4pve bundles are a few MB; this stops a crafted zip from exhausting
// the tab's memory when unpacked.
const MAX_ENTRY_BYTES = 256 * 1024 * 1024

export const extractProxmoxBundle = (
  buffer: Uint8Array,
): { xlsx: Uint8Array | null; networkSvg: string | null } => {
  const entries = Object.entries(
    unzipSync(buffer, { filter: (f) => f.originalSize <= MAX_ENTRY_BYTES }),
  )
  const xlsxEntry = entries.find(([n]) => n.toLowerCase().endsWith('.xlsx'))
  if (!xlsxEntry) {
    return { xlsx: null, networkSvg: null }
  }
  const svgEntry = entries.find(([n]) => n.toLowerCase().endsWith('.svg'))
  return {
    xlsx: xlsxEntry[1],
    networkSvg: svgEntry ? new TextDecoder().decode(svgEntry[1]) : null,
  }
}
