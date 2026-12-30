# Changelog

All notable changes to patlas are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning: [Semantic Versioning](https://semver.org/).

---

## [Unreleased]

## [3.4.0] - 2026-12-30

### Changed

- Lockfile refresh; the dev-only `minimatch` moves to 11.0.31 (GHSA-p9q2-3w37-w9wr).

## [3.3.0] - 2026-12-30

### Security

- Renewed the `xlsx` osv-scanner waivers (GHSA-4r6h-8v6p-xvw6, GHSA-5pgg-2g8v-p4x9) to 2027-02-11; SheetJS
  still ships 0.20.3 as newest, so no upgrade exists. ADR-0016 updated.

### Changed

- Dropped the `size-sensor` override: npm has unpublished the malicious versions (MAL-2026-4153).

## [3.2.4] - 2026-10-24

### Security

- `vite` 8.3.2 → 8.3.5 for GHSA-587h-7wmj-h5pm, GHSA-r825-w8mm-5pxw and GHSA-698v-4r3x-3vcv.
- `zod` 4.6.5 → 4.6.7 for GHSA-mrhx-c7xc-m3w5.

### Changed

- `@biomejs/biome` pinned to `~2.5.15`: 2.6 formats Markdown and YAML and cannot parse the Helm templates and fails CI on files
  this release never touched. Adopting 2.6 is its own change.
- Lockfile refresh within existing ranges, including react 19.3.1 and i18next 26.5.8.

---

## [3.2.3] - 2026-10-02

### Security

- Refreshed the lockfile for the `undici` advisory **GHSA-w293-vg96-wgc3** (lockfile-only, no
  range changes).
- Overrode `image-size` to `^2.0.4` (the unused `pptxgenjs` transitive dependency), patching the
  advisories behind **GHSA-5p2g-fcmc-qvqq** and **GHSA-w3rx-r6r6-pgpr**, and removed the two
  matching `osv-scanner.toml` waivers (and their ADR-0016 references), which `osv-scanner` now
  reports as unused. The `xlsx` waivers are unchanged.

---

## [3.2.1] - 2026-09-13

### Security

- Bumped `vitest`/`@vitest/coverage-v8` to 4.1.11, resolving **GHSA-82fw-gwwq-j7x9** (a stale
  transitive `@vitest/mocker`), and `fast-uri` to 3.1.7 via `ajv`, resolving
  **GHSA-5jgf-p345-68v8**, **GHSA-f65p-4m7j-42xc**, **GHSA-fph4-wmhf-6fwf**,
  **GHSA-jqff-g426-hqxp**. Both stay within existing ranges.
- Renewed the `xlsx` osv-scanner waivers for 90 days (new expiry 2026-11-13); SheetJS's CDN
  still ships 0.20.3, already past both advisories' fix ranges.

### Changed

- Resynced the `biome.json` `$schema` with the installed Biome CLI (Biome 2.5.7 made a schema
  mismatch a non-zero exit) and dropped the deprecated `recommended` field. Config only.

(v3.2.2 was tagged on the same commit and carries no further changes.)

---

## [3.2.0] - 2026-08-10

### Changed

- `deploy/Dockerfile` now fully qualifies its base image names so builds resolve identically
  under Docker and Podman.

---

## [3.1.4] - 2026-08-10

### Changed

- The Docker build stage now uses Node 24, aligning it with CI.

---

## [3.1.3] - 2026-08-10

### Security

- Cleared the nightly `osv-scan` gate: waived the two `image-size` advisories
  **GHSA-5p2g-fcmc-qvqq** and **GHSA-w3rx-r6r6-pgpr** (reached via `pptxgenjs`; no fix was
  available at the time) in `osv-scanner.toml` until 2026-11-08, and updated ADR-0016.

---

## [3.1.2] - 2026-08-01

### Security

- Full `npm update` to clear open Dependabot alerts (5 high); `npm audit` reports 0
  vulnerabilities.
- Dropped the obsolete `MAL-2026-4153` osv-scanner waiver.

### Changed

- Applied Biome formatting after the tool bump.

---

## [3.1.1] - 2026-07-26

### Changed

- CI: Dependabot auto-merge now uses rebase instead of squash (squash merging is disabled on
  this repository).
- CI: dev-only dependencies are exempt from the OSV gate (production dependencies remain fully
  gated); ADR-0016 records the standing exemption.

---

## [3.1.0] - 2026-07-03

### Added

- **Average VM size** — mean *and* median of per-VM vCPU, RAM, and configured disk, surfaced estate-wide on the dashboard (three KPI tiles: mean as the value, median as the sub-caption) and on the PPTX overview slide (formatted `mean / median`). Median is reported alongside the mean because a handful of oversized VMs skew the mean above the typical VM. The population honors the active accounting mode (configured = all VMs, active = powered-on only), so the mean stays consistent with the estate totals; storage uses each VM's configured (provisioned) disk. New pure `computeAvgVmSize` engine and `EstateView.avgVmSize`.

### Security

- **Bumped echarts to `^6.1.0`**, closing a moderate cross-site-scripting advisory ([GHSA-fgmj-fm8m-jvvx](https://github.com/advisories/GHSA-fgmj-fm8m-jvvx)) affecting `echarts < 6.1.0`.

---

## [3.0.0] - 2026-06-27

**Proxmox Atlas v3** — patlas sheds the last of its inherited VMware DNA and becomes a Proxmox-native estate atlas: real RRD-derived metrics, three new value packs (performance/capacity, protection/risk, governance/ops), a Proxmox-correct network model, a self-host container, and full offline support.

### Added

- **RRD analytics (performance & capacity)** — per-node headroom (peak/avg/p95 CPU & memory, PSI memory pressure, IO-wait, load average, network throughput) and per-storage growth with projected days-to-full, parsed from the cv4pve RRD sheets. New `RrdHeadroomView` and `StorageGrowthView`. Single-snapshot trends now render from one export's RRD timestamps (no longer require multiple snapshots).
- **Protection & risk** — in-guest filesystem fill (Partitions sheet), disk hygiene (unused/orphaned disks, stray ISOs, risky cache modes), and backup coverage (vzdump task outcomes + per-disk backup flags). New `ProtectionView`.
- **Governance & ops** — cv4pve Issues panel, cluster access posture (users without 2FA, API tokens, root usage, ACL breadth), and resource pools. New `GovernanceView`.
- **Network topology tree** — a Proxmox-native bond/NIC → bridge → VLAN tree (deduplicated by per-node config, with VM counts and node spread), rendered across the web view, the HTML report, and the PPTX network slide; replaces the oversized upstream `network-diagram.svg` as the primary topology rendering (the upstream SVG remains as a collapsible secondary web section).
- **Storage by role** — datastores classified as VM data / backup / local-boot / other, reporting real datastore used vs capacity (from the Storages sheet, not the always-zero per-VM columns), surfaced in the Storage view, HTML report, and PPTX deck.
- **Self-hosting** — a multi-arch (amd64/arm64) nginx container image published to GHCR on each tagged release, a Helm chart, a configurable base path via `VITE_BASE`, and a self-hosting guide (Docker + Helm + air-gapped).
- **Offline support** — the PPTX rasterization wasm and font are precached for full offline export parity, plus an offline/privacy trust badge in the header.

### Changed

- **Network re-modelled to Proxmox-native** bridges/bonds/NICs/VLANs (from the Network sheet's stacked sections), replacing the inherited VMware vSwitch/dvSwitch/portgroup model.
- **Internal types renamed** to Proxmox-native names (`GuestRow`/`NodeRow`/`StorageRow`, `guests`/`nodes`/`storages`), de-VMware-ing the domain model; reference docs rewritten to cv4pve reality.

### Fixed

- **Node and guest CPU now derive from the cv4pve RRD Nodes sheet** (a 0–1 fraction), fixing the prior hardcoded 0% CPU everywhere; VM right-sizing gains real CPU utilization.
- **Estate/dashboard storage KPIs** are sourced from datastores rather than the uniformly-empty per-VM columns, fixing "In use 0" and implausible capacities.
- **PPTX rendition fixes** — FS-fill table capped to one slide with a remainder footer, backup-coverage tables rendered side-by-side, overview storage KPIs use VM-data datastore used/capacity, squashfs/iso9660/erofs excluded from FS-fill risk counts, and the blurry oversized network raster is no longer embedded.
- **Protection slide/report labels are localized** in all four locales (PPTX + HTML), instead of falling back to English.
- **VLAN-aware bridges count tagged VMs** in the topology tree (VLAN leaves derive from VM NIC tags, not only declared VLAN interfaces).
- **Security hardening** — service-worker message-handler origin guard, hardened worker `postMessage` handlers (CodeQL), and the resolved i18n bundle built via `Object.fromEntries` to avoid a prototype-pollution sink.

---

## [2.2.2] - 2026-06-24

### Fixed

- **PPTX export no longer fails when the report includes a network diagram.** v2.2.1 embedded the diagram as a raw SVG, which PowerPoint cannot render and which threw in the browser export worker — failing the whole PPTX export. The diagram is now rasterized to PNG via the same `@resvg/resvg-wasm` pipeline used for every deck chart, embedded with a bundled font so its text labels render. Rasterization is best-effort: any failure degrades to a factual note and never breaks the export.

### Added

- Bundled the OFL-licensed **NotoSans** font (loaded only at export time) so rasterized SVG text renders in the deck.

---

## [2.2.1] - 2026-06-24

### Fixed

- **PPTX Network slide** — now embeds the Proxmox `network-diagram.svg` (when the report was loaded as a `.zip` bundle) directly as a vector image, so the topology appears in the deck with crisp labels. Previously the slide was the inherited VMware one: for a Proxmox report it always rendered an empty note listing VMware sheet names (`vNetwork / vSwitch / dvSwitch / dvPort`). When no diagram is present it now shows a plain factual note.

### Changed

- Removed residual VMware terminology from PPTX and Network-view strings across all four locales (dropped the always-empty vSwitch/dvSwitch KPIs and `(vSwitch)`/`(dvSwitch)` parentheticals).
- Tightened the `terminology` test to forbid `vSwitch`, `dvSwitch`, `vNetwork`, `dvPort`, `vSphere`, `vSAN` so this jargon cannot regress.

---

## [2.2.0] - 2026-06-24

### Added

- **Three Proxmox-native metrics in the PPTX deck** — Snapshot Sprawl, Storage Content, and Cluster Health slides (KPI band + native tables), each emitted only when its data is non-empty.
- **Proxmox VE (node) End-of-Support** — node EOL is derived from the PVE version via a new `classifyPve`; the EOS catalogue gains a `proxmox-ve` product with EOL dates validated against endoflife.date. The EOS view's host section is relabeled "Node end-of-support" with the PVE version.
- **Network topology diagram** — the `network-diagram.svg` shipped in the Proxmox `.zip` bundle is now rendered in the Network view (via a sandboxed `<img>` data-URI, never raw HTML injection) and embedded in the exported HTML report.
- Wider guest-OS normalization for Proxmox/LXC strings (bare OS names and LXC template names), so more guests classify for EOS instead of "unknown".

### Changed

- Export filenames and the PPTX deck footer rebranded from "vatlas" to "patlas".
- EOS host bucket renamed `esxi → nodes` end-to-end; the VMware `esxi` classifier and catalogue entry removed.

### Notes

- The network diagram appears in the web app and the HTML report; it is deliberately excluded from the PPTX deck (rasterized SVG text would not render).
- DE/IT technical terminology still pending native review.

---

## [2.1.0] - 2026-06-24

### Added

- **Snapshot Sprawl view** — guest snapshots still held on the estate: count, guests-with-snapshots, total size, oldest snapshot age. Parses the report `Snapshots` sheet; excludes the Proxmox `current` live-state marker.
- **Storage Content view** — what occupies each storage pool, broken down by content type (images / rootdir / iso / vztmpl / backup …) and by storage, plus a backup-file inventory with per-guest recency. Parses the `Storage Content` sheet.
- **Cluster Health view** — HA status (quorum / fencing service state, HA-managed guest resources) and scheduled backup jobs. Parses the stacked composite `Cluster HA` / `Cluster` sheets via a shared `extractStackedSection` helper.
- Accept Proxmox report as a `.zip` bundle (was a bug — only `.xlsx` was accepted). The parser worker sniffs ZIP magic bytes and extracts `report.xlsx` from the bundle (`extractProxmoxBundle`); a bare `.xlsx` is parsed directly. Upload zone now accepts both `.zip` and `.xlsx`.
- Shared `extractStackedSection` helper for parsing stacked sub-table composite sheets.

### Changed

- All inherited analytics views relabeled to Proxmox terminology (cluster, node, guest, storage pool).
- DR / allocation-DR analysis removed (no Proxmox analog in scope).

### Notes

- The three Proxmox-native views (Snapshot Sprawl, Storage Content, Cluster Health) are web-only; deliberately excluded from the HTML report and PPTX deck.

---

## [2.0.x] - patlas fork foundation

### Changed

- Forked from [vatlas](https://github.com/fjacquet/vatlas) (VMware/RVTools sibling).
- Stripped VMware-specific language and RVTools input format.
- Remapped terminology to Proxmox at the UI and i18n layer: vCenter → cluster, ESXi host → node, VM → guest (QEMU VM or LXC container), datastore → storage pool.
- Unified QEMU VMs and LXC containers into a single guest inventory with a `guestType` flag (`qemu` | `lxc`).
- Added `fflate` for client-side zip extraction.
- i18n: four locales (EN, FR, DE, IT); DE/IT technical terminology pending native review.
