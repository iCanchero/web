import type {
  PublicTournament,
  PublicTournamentMatch,
  PublicTournamentTeam,
} from '@/lib/players-api'

const matchDay = new Intl.DateTimeFormat('es-MX', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

/** "sáb 20 dic": built from parts, since browsers add dots and "de" differently. */
export function formatMatchDay(date: string) {
  const parts = Object.fromEntries(
    matchDay
      .formatToParts(new Date(`${date}T00:00:00Z`))
      .map((part) => [part.type, part.value.replaceAll('.', '')]),
  )
  return `${parts.weekday} ${parts.day} ${parts.month}`
}

export function hasResult(match: PublicTournamentMatch) {
  return match.status === 'played' || match.status === 'forfeit'
}

/** Played, forfeited or cancelled: nothing left to do. */
export function isDone(match: PublicTournamentMatch) {
  return hasResult(match) || match.status === 'cancelled'
}

/** The first round that still has a match to play, or the last one once all are done. */
export function currentRound(tournament: PublicTournament) {
  const open = tournament.matches.filter((match) => !isDone(match))
  if (open.length === 0) return Math.max(1, tournament.rounds)
  return Math.min(...open.map((match) => match.round))
}

export function progress(tournament: PublicTournament) {
  const counted = tournament.matches.filter(
    (match) => match.status !== 'cancelled',
  )
  return {
    played: counted.filter(hasResult).length,
    total: counted.length,
    finished: tournament.matches.length > 0 && tournament.matches.every(isDone),
  }
}

export function teamsById(tournament: PublicTournament) {
  return new Map<string, PublicTournamentTeam>(
    tournament.teams.map((team) => [team.id, team]),
  )
}

/** With an odd number of teams, one rests each round. Teams that left don't. */
export function restingTeams(
  tournament: Pick<PublicTournament, 'matches' | 'teams'>,
  round: number,
) {
  const playing = new Set(
    tournament.matches
      .filter((match) => match.round === round)
      .flatMap((match) => [match.homeTeamId, match.awayTeamId]),
  )
  return tournament.teams.filter(
    (team) => !team.withdrawn && !playing.has(team.id),
  )
}

/** What a match says instead of a score while it has none. */
export function matchNote(
  match: PublicTournamentMatch,
  teams: Map<string, PublicTournamentTeam>,
) {
  switch (match.status) {
    case 'postponed':
      return 'Pospuesto · Nuevo horario por confirmar'
    case 'cancelled':
      return 'Cancelado'
    case 'forfeit': {
      const absent = match.forfeitedByTeamId
        ? teams.get(match.forfeitedByTeamId)
        : undefined
      return absent ? `No se presentó ${absent.name}` : null
    }
    default:
      return match.resultPending ? 'Resultado pendiente' : null
  }
}

/** The page's title, and what WhatsApp shows under it. */
export function getTournamentSummary(tournament: PublicTournament) {
  const { played, total, finished } = progress(tournament)
  const state =
    tournament.status === 'cancelled'
      ? 'Torneo cancelado'
      : finished
        ? 'Torneo terminado'
        : played === 0
          ? `${total} partidos`
          : `Jornada ${currentRound(tournament)} de ${tournament.rounds}`
  return {
    title: `${tournament.name} · ${tournament.club.name}`,
    description: `${state}. Tabla, partidos y equipos en iCanchero.`,
  }
}
