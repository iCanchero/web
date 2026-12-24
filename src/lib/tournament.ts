import type {
  PublicPlayoffRound,
  PublicPlayoffTie,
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

export const leagueMatches = (tournament: Pick<PublicTournament, 'matches'>) =>
  tournament.matches.filter((match) => match.stage !== 'playoff')

/** The first round that still has a match to play, or the last one once all are done. */
export function currentRound(tournament: PublicTournament) {
  const open = leagueMatches(tournament).filter((match) => !isDone(match))
  if (open.length === 0) return Math.max(1, tournament.rounds)
  return Math.min(...open.map((match) => match.round))
}

/** The regular season's progress. */
export function progress(tournament: PublicTournament) {
  const league = leagueMatches(tournament)
  const counted = league.filter((match) => match.status !== 'cancelled')
  return {
    played: counted.filter(hasResult).length,
    total: counted.length,
    finished: league.length > 0 && league.every(isDone),
  }
}

/** "Cuartos de final", "Semifinal", "Final". `teams` is the round's bracket size. */
export function playoffRoundName(teams: number) {
  switch (teams) {
    case 2:
      return 'Final'
    case 4:
      return 'Semifinal'
    case 8:
      return 'Cuartos de final'
    case 16:
      return 'Octavos de final'
    default:
      return 'Dieciseisavos de final'
  }
}

/** For round buttons: "Cuartos", "Semis", "Final". */
export function playoffRoundShortName(teams: number) {
  switch (teams) {
    case 2:
      return 'Final'
    case 4:
      return 'Semis'
    case 8:
      return 'Cuartos'
    case 16:
      return 'Octavos'
    default:
      return '16avos'
  }
}

/** "la final", "las semifinales", "los cuartos de final". */
export function playoffRoundWithArticle(teams: number) {
  switch (teams) {
    case 2:
      return 'la final'
    case 4:
      return 'las semifinales'
    default:
      return `los ${playoffRoundName(teams).toLowerCase()}`
  }
}

/** "Ida" or "Vuelta" in a home-and-away tie; null for a single match. */
export const legName = (leg: number | null, legs: number) =>
  legs < 2 || leg === null ? null : leg === 1 ? 'Ida' : 'Vuelta'

/** The liguilla round being played: the first drawn one with a tie not settled, else the last drawn. */
export function currentPlayoffRound(tournament: PublicTournament) {
  const drawn = tournament.playoff?.rounds.filter((round) => round.drawn) ?? []
  return (
    drawn.find((round) => round.ties.some((tie) => !tie.winnerTeamId)) ??
    drawn.at(-1) ??
    null
  )
}

/** "Ida y vuelta · si empatan en el global, pasa el mejor de la tabla" */
export function describeRoundRules(
  round: Pick<PublicPlayoffRound, 'legs' | 'tieRule'>,
) {
  return [
    round.legs > 1 ? 'Ida y vuelta' : 'Partido único',
    round.tieRule === 'penalties'
      ? 'si empatan, penales'
      : `si empatan${round.legs > 1 ? ' en el global' : ''}, pasa el mejor de la tabla`,
  ].join(' · ')
}

/** "Global empatado: pasa Tigres por mejor lugar en la tabla", or null while the tie is open. */
export function describeTie(
  tie: PublicPlayoffTie,
  round: Pick<PublicPlayoffRound, 'teams' | 'legs'>,
  matches: PublicTournamentMatch[],
  teamName: (id: string) => string,
) {
  if (!tie.winnerTeamId) return null
  const winner = teamName(tie.winnerTeamId)
  const loser = teamName(
    tie.winnerTeamId === tie.highSeedTeamId
      ? tie.lowSeedTeamId
      : tie.highSeedTeamId,
  )
  const through = round.teams === 2 ? `${winner} es campeón` : `Pasa ${winner}`
  switch (tie.decidedBy) {
    case 'better_seed':
      return `${round.legs > 1 ? 'Global empatado' : 'Empate'}: pasa ${winner} por mejor lugar en la tabla`
    case 'penalties': {
      const last = matches.find(
        (match) => match.homePenalties !== null && match.awayPenalties !== null,
      )
      if (!last) return `${through} en penales`
      const [a, b] =
        last.homeTeamId === tie.winnerTeamId
          ? [last.homePenalties, last.awayPenalties]
          : [last.awayPenalties, last.homePenalties]
      return `${through} en penales ${a}–${b}`
    }
    case 'forfeit':
      return `${loser} no se presentó · ${through}`
    case 'withdrawn':
      return `${loser} se retiró · ${through}`
    default:
      return through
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
    leagueMatches(tournament)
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
    case 'played':
      return match.homePenalties !== null && match.awayPenalties !== null
        ? `Penales ${match.homePenalties}–${match.awayPenalties}`
        : null
    default:
      return match.resultPending ? 'Resultado pendiente' : null
  }
}

/** The page's title, and what WhatsApp shows under it. */
export function getTournamentSummary(tournament: PublicTournament) {
  const { played, total, finished } = progress(tournament)
  const champion = tournament.teams.find(
    (team) =>
      team.id ===
      (tournament.championTeamId ?? tournament.playoff?.championTeamId),
  )
  const playoff = currentPlayoffRound(tournament)
  const state =
    tournament.status === 'cancelled'
      ? 'Torneo cancelado'
      : champion
        ? `Campeón: ${champion.name}`
        : tournament.status === 'finished'
          ? 'Torneo terminado'
          : playoff
            ? `Liguilla · ${playoffRoundName(playoff.teams)}`
            : finished
              ? 'Fase regular terminada'
              : played === 0
                ? `${total} partidos`
                : `Jornada ${currentRound(tournament)} de ${tournament.rounds}`
  return {
    title: `${tournament.name} · ${tournament.club.name}`,
    description: `${state}. ${tournament.playoff ? 'Liguilla, tabla' : 'Tabla'}, partidos y equipos en iCanchero.`,
  }
}
