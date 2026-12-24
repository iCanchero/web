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

const league = {
  stage: 'league' as const,
  tieId: null,
  leg: null,
  homePenalties: null,
  awayPenalties: null,
}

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
      ...league,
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
      ...league,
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
      ...league,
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
  playoff: null,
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

  it('gives each group of a relámpago its own table', () => {
    const [tigres, pumas] = tournament.standings
    renderPage({
      format: 'groups',
      groupAdvance: 1,
      standings: [
        { ...tigres, group: 'A' },
        { ...pumas, group: 'B', position: 1 },
      ],
    })

    const groupA = screen.getByRole('region', { name: 'Grupo A' })
    const groupB = screen.getByRole('region', { name: 'Grupo B' })
    expect(within(groupA).getByText('Tigres')).toBeInTheDocument()
    expect(within(groupB).getByText('Pumas')).toBeInTheDocument()
    expect(
      within(groupB).getByText(
        /El primero de cada grupo pasa a la eliminatoria/,
      ),
    ).toBeInTheDocument()
  })

  it('ranks the best runners-up of a relámpago in their own table', () => {
    const [tigres, pumas] = tournament.standings
    renderPage({
      format: 'groups',
      groupAdvance: 1,
      groupWildcards: 1,
      standings: [
        { ...tigres, group: 'A', position: 2, wildcardRank: 1 },
        { ...pumas, group: 'B', position: 2, wildcardRank: 2 },
      ],
    })

    const wild = screen.getByRole('region', { name: 'Mejores segundos' })
    const rows = within(wild).getAllByRole('row').slice(1)
    expect(rows[0]).toHaveTextContent(/^1Tigres2A/)
    expect(rows[1]).toHaveTextContent(/^2Pumas2B/)
    expect(
      within(wild).getByText(/También pasa el mejor segundo\./),
    ).toBeInTheDocument()
  })

  it('says which group each relámpago match is in', () => {
    renderPage({
      format: 'groups',
      groupAdvance: 1,
      teams: tournament.teams.map((team) => ({ ...team, group: 'A' })),
    })
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Partidos' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Partidos' }))
    expect(screen.getAllByText(/^Grupo A · /).length).toBeGreaterThan(0)
  })

  it('names the champion of a league the club closed without a liguilla', () => {
    renderPage({ status: 'finished', championTeamId: 'a' })

    expect(screen.getByText('Terminado')).toBeInTheDocument()
    expect(screen.getByText('Campeón: Tigres')).toBeInTheDocument()
    expect(screen.queryByText(/Fase regular terminada/)).not.toBeInTheDocument()
    expect(
      getTournamentSummary({
        ...tournament,
        status: 'finished',
        championTeamId: 'a',
      }).description,
    ).toBe('Campeón: Tigres. Tabla, partidos y equipos en iCanchero.')
  })

  describe('liguilla', () => {
    const leg = (
      id: string,
      tieId: string,
      legNumber: number,
      home: string,
      away: string,
      score: [number, number] | null,
      date: string,
    ) => ({
      id,
      round: 1,
      homeTeamId: home,
      awayTeamId: away,
      status: score ? ('played' as const) : ('scheduled' as const),
      time: time(date, '19:00'),
      homeScore: score?.[0] ?? null,
      awayScore: score?.[1] ?? null,
      forfeitedByTeamId: null,
      resultPending: false,
      stage: 'playoff' as const,
      tieId,
      leg: legNumber,
      homePenalties: null,
      awayPenalties: null,
    })
    const teams = [
      ...tournament.teams,
      { id: 'd', name: 'Halcones', color: null, withdrawn: false, players: 7 },
    ]
    const tie = (
      id: string,
      high: string,
      low: string,
      seeds: [number, number],
      goals: [number, number],
      winner: string | null,
      decidedBy: 'better_seed' | 'penalties' | null,
      matchIds: string[],
    ) => ({
      id,
      position: seeds[0],
      highSeedTeamId: high,
      highSeed: seeds[0],
      lowSeedTeamId: low,
      lowSeed: seeds[1],
      highGoals: goals[0],
      lowGoals: goals[1],
      winnerTeamId: winner,
      decidedBy,
      matchIds,
    })
    const semis: Partial<PublicTournament> = {
      teams,
      matches: [
        ...tournament.matches,
        leg('p1', 's1', 1, 'd', 'a', [1, 0], '2027-01-26'),
        leg('p2', 's1', 2, 'a', 'd', [1, 0], '2027-02-02'),
        leg('p3', 's2', 1, 'c', 'b', null, '2027-01-26'),
        leg('p4', 's2', 2, 'b', 'c', null, '2027-02-02'),
      ],
      playoff: {
        totalRounds: 2,
        championTeamId: null,
        rounds: [
          {
            round: 1,
            teams: 4,
            legs: 2,
            tieRule: 'better_seed',
            drawn: true,
            byes: [],
            ties: [
              tie('s1', 'a', 'd', [1, 4], [1, 1], 'a', 'better_seed', [
                'p1',
                'p2',
              ]),
              tie('s2', 'b', 'c', [2, 3], [0, 0], null, null, ['p3', 'p4']),
            ],
          },
          {
            round: 2,
            teams: 2,
            legs: 1,
            tieRule: 'penalties',
            drawn: false,
            byes: [],
            ties: [],
          },
        ],
      },
    }

    it('shows who can meet next in a fixed bracket', () => {
      const [first, final] = semis.playoff!.rounds
      renderPage({
        ...semis,
        bracketMode: 'fixed',
        playoff: {
          ...semis.playoff!,
          rounds: [{ ...first, path: ['s1', 's2'] }, final],
        },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Final' }))
      expect(screen.getByText('Ganador Pumas–Lobos')).toBeInTheDocument()
      expect(screen.queryByText('Por definir')).toBeNull()
      expect(screen.getByText(/Las llaves ya están definidas/)).toBeVisible()
    })

    it('follows a knockout with no table or seeds', () => {
      const knockout: Partial<PublicTournament> = {
        ...semis,
        format: 'knockout',
        rounds: 0,
        standings: [],
        matches: semis.matches!.filter((match) => match.stage === 'playoff'),
        playoff: {
          ...semis.playoff!,
          rounds: semis.playoff!.rounds.map((round) => ({ ...round, legs: 1 })),
        },
      }
      renderPage(knockout)
      // One match at the club is nobody's home.
      expect(screen.queryByText(/en casa de/)).toBeNull()
      expect(screen.getByText('Eliminatoria · Semifinal')).toBeVisible()
      expect(screen.queryByRole('tab', { name: 'Tabla' })).toBeNull()
      expect(screen.queryByText('1°')).toBeNull()
      expect(
        getTournamentSummary({ ...tournament, ...knockout }).description,
      ).toBe(
        'Eliminatoria · Semifinal. Llaves, partidos y equipos en iCanchero.',
      )
    })

    it('shows the teams of a knockout while its bracket is drawn again', () => {
      renderPage({
        format: 'knockout',
        rounds: 0,
        standings: [],
        matches: [],
      })
      expect(
        screen.getByText('El club está sorteando las llaves'),
      ).toBeVisible()
      expect(screen.getAllByRole('tab')).toHaveLength(1)
    })

    it('shows cards in the table when they break ties', () => {
      renderPage({
        tiebreak: 'cards',
        standings: tournament.standings.map((row, index) => ({
          ...row,
          yellows: index === 0 ? 7 : 0,
          reds: 0,
        })),
      })
      fireEvent.click(screen.getByRole('tab', { name: 'Tabla' }))
      expect(screen.getByRole('columnheader', { name: 'TA' })).toBeVisible()
      expect(screen.getByRole('cell', { name: '7' })).toBeVisible()
      expect(screen.getByText(/menos amarillas y menos rojas/)).toBeVisible()
    })

    it('opens on the bracket at the round being played', () => {
      renderPage(semis)

      expect(screen.getByRole('tab', { name: 'Liguilla' })).toHaveAttribute(
        'aria-selected',
        'true',
      )
      expect(screen.getByText('Liguilla · Semifinal')).toBeInTheDocument()
      expect(
        screen.getByText(
          'Global empatado: pasa Tigres por mejor lugar en la tabla',
        ),
      ).toBeInTheDocument()
      expect(screen.getByText('Ida · Halcones 1–0 Tigres')).toBeInTheDocument()
      expect(
        screen.getByText(
          'Vuelta · mar 2 feb · 19:00 · Cancha 1 · en casa de Pumas',
        ),
      ).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Final' }))
      expect(screen.getAllByText('Por definir')).toHaveLength(2)
      expect(
        getTournamentSummary({ ...tournament, ...semis }).description,
      ).toBe(
        'Liguilla · Semifinal. Liguilla, tabla, partidos y equipos en iCanchero.',
      )
    })

    it('calls a relámpago second stage a knockout', () => {
      const [first] = tournament.standings
      const place = (teamId: string, group: string, position: number) => ({
        ...first,
        teamId,
        group,
        position,
      })
      const relampago = {
        ...semis,
        format: 'groups' as const,
        groupAdvance: 2,
        standings: [
          place('a', 'A', 1),
          place('b', 'A', 2),
          place('c', 'B', 1),
          place('d', 'B', 2),
        ],
      }
      renderPage(relampago)
      // Seeds read as place and group.
      expect(screen.getAllByText('1A').length).toBeGreaterThan(0)
      expect(screen.queryByText(/^\d°$/)).not.toBeInTheDocument()

      expect(screen.getByRole('tab', { name: 'Eliminatoria' })).toHaveAttribute(
        'aria-selected',
        'true',
      )
      expect(screen.getByText('Eliminatoria · Semifinal')).toBeInTheDocument()
      expect(
        getTournamentSummary({ ...tournament, ...relampago }).description,
      ).toBe(
        'Eliminatoria · Semifinal. Eliminatoria, tabla, partidos y equipos en iCanchero.',
      )
    })

    it('lists liguilla matches with their leg after the regular season', () => {
      renderPage(semis)

      fireEvent.click(screen.getByRole('tab', { name: 'Partidos' }))
      expect(screen.getByRole('button', { name: 'Semifinal' })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      expect(
        screen.getAllByText('Ida · mar 26 ene · 19:00 · Cancha 1'),
      ).toHaveLength(2)
      expect(screen.queryByText(/Descansa/)).not.toBeInTheDocument()
    })

    it('crowns the champion', () => {
      renderPage({
        ...semis,
        matches: [
          ...semis.matches!,
          {
            ...leg('p5', 'f1', 1, 'a', 'b', [1, 1], '2027-02-09'),
            round: 2,
            homePenalties: 4,
            awayPenalties: 5,
          },
        ],
        playoff: {
          ...semis.playoff!,
          championTeamId: 'b',
          rounds: [
            semis.playoff!.rounds[0],
            {
              ...semis.playoff!.rounds[1],
              drawn: true,
              ties: [
                tie('f1', 'a', 'b', [1, 2], [1, 1], 'b', 'penalties', ['p5']),
              ],
            },
          ],
        },
      })

      expect(screen.getByText('Terminado')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Final' }))
      expect(
        screen.getByText('Pumas es campeón en penales 5–4'),
      ).toBeInTheDocument()
      expect(
        screen.getByText('Tigres 1–1 Pumas (pen. 4–5)'),
      ).toBeInTheDocument()
    })
  })
})
