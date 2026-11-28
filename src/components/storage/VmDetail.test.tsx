import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cores, mib } from '@/engines/units'
import i18n from '@/i18n'
import type { VmDetailEntry } from '@/types/estate'
import { VmDetail } from './VmDetail'

const entry = (over: Partial<VmDetailEntry> = {}): VmDetailEntry => ({
  vmName: 'vm-1',
  cluster: 'CL_1',
  host: 'esx-1',
  os: 'RHEL 8',
  vcpu: cores(4),
  vramMib: mib(8192),
  provisionedMib: mib(40_960),
  inUseMib: mib(20_480),
  poweredOn: true,
  bridges: [{ bridge: 'vmbr0', tag: '10' }],
  datastores: ['DS_A'],
  ...over,
})

describe('VmDetail (LC-4)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
  })

  it('renders the VM title, bridges and datastores', () => {
    render(<VmDetail detail={entry()} onBack={() => {}} />)
    expect(screen.getByText(/vm-1/)).not.toBeNull()
    expect(screen.getByText(/vmbr0 \(10\)/)).not.toBeNull()
    expect(screen.getByText('DS_A')).not.toBeNull()
  })

  it('fires onBack', async () => {
    const onBack = vi.fn()
    render(<VmDetail detail={entry()} onBack={onBack} />)
    await userEvent.click(screen.getByText(/Back/))
    expect(onBack).toHaveBeenCalledOnce()
  })

  it('renders the em-dash for empty bridge/datastore lists', () => {
    render(<VmDetail detail={entry({ bridges: [], datastores: [] })} onBack={() => {}} />)
    expect(screen.getAllByText('—').length).toBeGreaterThan(0)
  })
})
