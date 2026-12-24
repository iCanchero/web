import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import type { PublicTournament } from '@/lib/players-api'
import { getTournamentSummary } from '@/lib/tournament'
import { getAppPathUrl } from '@/lib/tournament-invite'
import { TestProviders } from '@/test/test-providers'
import { TournamentPage } from './tournament-page'

const time = (date: string, startTime: string) => ({
  date,
  startTime,
  endTime: '21:00',
  courtName: 'Cancha 1',
})

const tournament: PublicTournament = {
  id: 'b60da3cd-8b09-4e42-a7a2-0ae93cd16677',
  name: 'Liga Invierno',
  description: null,
  sportKey: 'soccer',
  status: 'published',
  club: {
    name: 'Club Centro',
    slug: 'club-centro',
    logoUrl: null,
    address: 'Av. Siempre Viva 1',
    mapsLink: null,
  },
  startDate: '2027-01-05',
  endDate: '2027-01-19',
  legs: 1,
  rounds: 2,
  url: 'https://app.icanchero.com/tournaments/b60da3cd-8b09-4e42-a7a2-0ae93cd16677',
  teams: [
    { id: 'a', name: 'Tigres', color: '#f97316', withdrawn: false, players: 9 },
    { id: 'b', name: 'Pumas', color: '#2563eb', withdrawn: false, players: 1 },
    { id: 'c', name: 'Lobos', color: null, withdrawn: true, players: 0 },
  ],
  matches: [
    {
      id: 'm1',
      round: 1,
      homeTeamId: 'a',
      awayTeamId: 'b',
      status: 'played',
      time: time('2027-01-05', '20:00'),
      homeScore: 3,
      awayScore: 1,
      forfeitedByTeamId: null,
      resultPending: false,
    },
    {
      id: 'm2',
      round: 2,
      homeTeamId: 'b',
      awayTeamId: 'a',
      status: 'scheduled',
      time: time('2027-01-12', '19:00'),
      homeScore: null,
      awayScore: null,
      forfeitedByTeamId: null,
      resultPending: false,
    },
    {
      id: 'm3',
      round: 2,
      homeTeamId: 'c',
      awayTeamId: 'a',
      status: 'cancelled',
      time: null,
      homeScore: null,
      awayScore: null,
      forfeitedByTeamId: null,
      resultPending: false,
    },
  ],
  standings: [
    {
      teamId: 'a',
      position: 1,
      played: 1,
      won: 1,
      drawn: 0,
      lost: 0,
      goalsFor: 3,
      goalsAgainst: 1,
      points: 3,
    },
    {
      teamId: 'b',
      position: 2,
      played: 1,
      won: 0,
      drawn: 0,
      lost: 1,
      goalsFor: 1,
      goalsAgainst: 3,
      points: 0,
    },
  ],
}

const renderPage = (overrides: Partial<PublicTournament> = {}) =>
  render(
    <TestProviders>
      <TournamentPage tournament={{ ...tournament, ...overrides }} />
    </TestProviders>,
  )

describe('TournamentPage', () => {
  beforeAll(() => {
    // jsdom doesn't lay out, so it has no scrolling.
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('opens on the table once there are results, and on the round still to play', () => {
    renderPage()

    expect(
      screen.getByRole('heading', { name: 'Liga Invierno' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Jornada 2 de 2 · 1 de 2 partidos jugados'),
    ).toBeInTheDocument()
    const rows = screen.getAllByRole('row')
    expect(within(rows[1]).getByText('Tigres')).toBeInTheDocument()
    expect(within(rows[1]).getByText('+2')).toBeInTheDocument()
    expect(screen.getByText('Abrir en la app')).toHaveAttribute(
      'href',
      getAppPathUrl(`/tournaments/${tournament.id}`),
    )

    fireEvent.click(screen.getByRole('tab', { name: 'Partidos' }))
    expect(screen.getByRole('button', { name: 'Jornada 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(
      screen.getByText('mar 12 ene · 19:00 · Cancha 1'),
    ).toBeInTheDocument()
    expect(screen.getByText('Cancelado')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Jornada 1' }))
    expect(screen.getByText('3–1')).toBeInTheDocument()
  })

  it('opens on the matches before the first result', () => {
    renderPage({
      matches: tournament.matches.map((match) => ({
        ...match,
        status: 'scheduled',
        homeScore: null,
        awayScore: null,
      })),
    })

    expect(screen.getByRole('tab', { name: 'Partidos' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Jornada 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('says which team rests in a round, but not one that left', () => {
    renderPage({
      teams: [
        ...tournament.teams,
        {
          id: 'd',
          name: 'Halcones',
          color: null,
          withdrawn: false,
          players: 7,
        },
      ],
    })
    fireEvent.click(screen.getByRole('tab', { name: 'Partidos' }))
    fireEvent.click(screen.getByRole('button', { name: 'Jornada 1' }))
    expect(screen.getByText('Descansa: Halcones')).toBeInTheDocument()
  })

  it('says when a match was played but has no score yet', () => {
    renderPage({
      matches: tournament.matches.map((match) =>
        match.id === 'm2' ? { ...match, resultPending: true } : match,
      ),
    })

    fireEvent.click(screen.getByRole('tab', { name: 'Partidos' }))
    expect(screen.getByText('Resultado pendiente')).toBeInTheDocument()
  })

  it('lists the teams without their players, and the ones that left', () => {
    renderPage()

    fireEvent.click(screen.getByRole('tab', { name: 'Equipos (2)' }))
    expect(screen.getByText('9 jugadores')).toBeInTheDocument()
    expect(screen.getByText('1 jugador')).toBeInTheDocument()
    expect(screen.getByText('Se retiró del torneo')).toBeInTheDocument()
  })

  it('says when a tournament was cancelled', () => {
    renderPage({ status: 'cancelled' })

    expect(
      screen.getByText('Cancelado', { selector: '[data-slot=badge]' }),
    ).toBeInTheDocument()
    expect(
      getTournamentSummary({ ...tournament, status: 'cancelled' }),
    ).toEqual({
      title: 'Liga Invierno · Club Centro',
      description: 'Torneo cancelado. Tabla, partidos y equipos en iCanchero.',
    })
  })
})
