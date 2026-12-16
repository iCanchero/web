import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { TournamentInvite } from '@/lib/players-api'
import { TestProviders } from '@/test/test-providers'
import { getAppUrl } from '@/lib/tournament-invite'
import { TournamentInvitePage } from './tournament-invite-page'

const token = 'cb85cae2cfeb4e1bbd755db0a4fed8f5'
const team: TournamentInvite = {
  kind: 'team',
  status: 'open',
  teamName: 'Tigres',
  color: '#f97316',
  tournament: {
    name: 'Liga Invierno',
    clubName: 'Club Centro',
    startDate: '2027-01-05',
    endDate: '2027-03-06',
  },
  playerName: null,
  shirtNumber: null,
}

const renderInvite = (invite: Partial<TournamentInvite> = {}) =>
  render(
    <TestProviders>
      <TournamentInvitePage invite={{ ...team, ...invite }} token={token} />
    </TestProviders>,
  )

describe('TournamentInvitePage', () => {
  it('shows the team and how to join it with or without the app', () => {
    renderInvite()

    expect(
      screen.getByRole('heading', { name: 'Únete a Tigres' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Liga Invierno')).toBeInTheDocument()
    expect(screen.getByText('5 ene – 6 mar 2027')).toBeInTheDocument()
    // Base UI gives links rendered as buttons the button role.
    expect(screen.getByText('Abrir en la app')).toHaveAttribute(
      'href',
      getAppUrl(token),
    )
    expect(screen.getByText(/vuelve a abrir este mismo enlace/)).toBeVisible()
  })

  it('names the player a spot link is for', () => {
    renderInvite({ kind: 'spot', playerName: 'Juan', shirtNumber: 9 })

    expect(
      screen.getByRole('heading', { name: 'Juan, tienes un lugar en Tigres' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Tu número es el 9/)).toBeInTheDocument()
  })

  it.each([
    ['taken', 'Este lugar ya está ocupado'],
    ['full', 'Tigres ya está completo'],
    ['closed', 'Tigres ya no acepta jugadores'],
  ] as const)('says why a %s link is no use', (status, heading) => {
    renderInvite({ status })

    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
    expect(screen.queryByText('Abrir en la app')).not.toBeInTheDocument()
  })

  it('opens the app that belongs to the site', () => {
    expect(getAppUrl(token, 'https://app.icanchero.com')).toBe(
      `icanchero:///tournaments/invites/${token}`,
    )
    expect(getAppUrl(token, 'https://app-dev.icanchero.com')).toBe(
      `icanchero-dev:///tournaments/invites/${token}`,
    )
  })
})
