import { useEffect, useRef, useState } from 'react'
import type { ReactNode, Ref } from 'react'
import { CheckIcon, MapPinIcon, ShirtIcon, TrophyIcon } from 'lucide-react'
import { AppDownloadLinks } from '@/components/app-download-links'
import { BrandLogo } from '@/components/brand-logo'
import { ThemeToggle } from '@/components/theme-toggle'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type {
  PublicPlayoffRound,
  PublicPlayoffTie,
  PublicTournament,
  PublicTournamentMatch,
  PublicTournamentTeam,
} from '@/lib/players-api'
import {
  currentPlayoffRound,
  currentRound,
  describeRoundRules,
  describeTie,
  formatMatchDay,
  hasResult,
  legName,
  nextTies,
  undrawnCopy,
  matchNote,
  playoffRoundName,
  playoffRoundShortName,
  playoffRoundWithArticle,
  playoffStageName,
  firstStageName,
  standingGroups,
  tiebreakCopy,
  wildcardsCopy,
  isKnockout,
  isRelampago,
  seedLabel,
  groupName,
  restingTeams,
  progress,
  teamsById,
} from '@/lib/tournament'
import { formatTournamentDates, getAppPathUrl } from '@/lib/tournament-invite'
import { cn } from '@/lib/utils'

type Tab = 'playoff' | 'table' | 'matches' | 'teams'

/** The table, the matches and the teams, for anyone with the link. */
export function TournamentPage({
  tournament,
}: {
  tournament: PublicTournament
}) {
  const teams = teamsById(tournament)
  const { played, total, finished } = progress(tournament)
  const playoff = tournament.playoff
  // No table; and until it's drawn, only its teams to show.
  const knockout = isKnockout(tournament)
  // The liguilla is what everyone follows once it starts. Before the first result the table is
  // all zeros: the matches are what people look for.
  const [tab, setTab] = useState<Tab>(
    playoff
      ? 'playoff'
      : knockout
        ? 'teams'
        : played === 0
          ? 'matches'
          : 'table',
  )
  const active = tournament.teams.filter((team) => !team.withdrawn)
  const championId = tournament.championTeamId ?? playoff?.championTeamId
  const champion = championId ? teams.get(championId) : undefined
  const playoffRound = currentPlayoffRound(tournament)

  return (
    <PublicShell>
      <section className="bg-card flex flex-col gap-5 rounded-3xl border p-5 shadow-sm sm:p-8">
        <div className="flex items-start gap-4">
          {tournament.club.logoUrl && (
            <img
              alt=""
              className="size-14 shrink-0 rounded-2xl border object-cover sm:size-16"
              src={tournament.club.logoUrl}
            />
          )}
          <div className="flex min-w-0 flex-col gap-1">
            <TournamentStatus
              cancelled={tournament.status === 'cancelled'}
              finished={
                tournament.status === 'finished' ||
                Boolean(champion) ||
                (finished && !playoff)
              }
            />
            <h1 className="font-heading text-foreground text-2xl leading-tight font-semibold text-balance sm:text-3xl">
              {tournament.name}
            </h1>
            <p className="text-muted-foreground text-sm">
              {tournament.club.name} · {formatTournamentDates(tournament)}
            </p>
          </div>
        </div>
        {tournament.description && (
          <p className="text-muted-foreground text-sm leading-6 whitespace-pre-line">
            {tournament.description}
          </p>
        )}
        {tournament.status !== 'cancelled' && champion && (
          <p className="flex items-center gap-2 text-sm font-medium">
            <TrophyIcon aria-hidden="true" className="text-primary size-4" />
            Campeón: {champion.name}
          </p>
        )}
        {tournament.status !== 'cancelled' && !champion && playoffRound && (
          <p className="text-sm font-medium">
            {playoffStageName(tournament)} ·{' '}
            {playoffRoundName(playoffRound.teams)}
          </p>
        )}
        {tournament.status === 'published' && knockout && !playoff && (
          <p className="text-sm font-medium">
            El club está sorteando las llaves
          </p>
        )}
        {tournament.status !== 'cancelled' &&
          !playoff &&
          !champion &&
          total > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">
                {finished
                  ? `${firstStageName(tournament)} terminada · ${played} partidos jugados`
                  : `Jornada ${currentRound(tournament)} de ${tournament.rounds} · ${played} de ${total} partidos jugados`}
              </p>
              <div
                aria-hidden="true"
                className="bg-muted h-1.5 overflow-hidden rounded-full"
              >
                <div
                  className="bg-primary h-full rounded-full"
                  style={{ width: `${(played / total) * 100}%` }}
                />
              </div>
            </div>
          )}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <Button
            className="h-11 rounded-xl px-6 text-base"
            nativeButton={false}
            render={<a href={getAppPathUrl(`/tournaments/${tournament.id}`)} />}
          >
            Abrir en la app
          </Button>
          <p className="text-muted-foreground text-sm">
            Recibe tus horarios y resultados en el celular.
          </p>
        </div>
      </section>

      <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
        <TabsList className="w-full sm:w-fit">
          {playoff && (
            <TabsTrigger value="playoff">
              {playoffStageName(tournament)}
            </TabsTrigger>
          )}
          {!knockout && <TabsTrigger value="table">Tabla</TabsTrigger>}
          {(playoff || !knockout) && (
            <TabsTrigger value="matches">Partidos</TabsTrigger>
          )}
          <TabsTrigger value="teams">Equipos ({active.length})</TabsTrigger>
        </TabsList>
        {playoff && (
          <TabsContent value="playoff" className="mt-2">
            <PlayoffBracket tournament={tournament} teams={teams} />
          </TabsContent>
        )}
        {!knockout && (
          <TabsContent value="table" className="mt-2">
            <StandingsTable tournament={tournament} teams={teams} />
          </TabsContent>
        )}
        <TabsContent value="matches" className="mt-2">
          <Rounds tournament={tournament} teams={teams} />
        </TabsContent>
        <TabsContent value="teams" className="mt-2">
          <TeamList teams={tournament.teams} />
        </TabsContent>
      </Tabs>

      <a
        className="text-muted-foreground hover:text-foreground flex w-fit items-center gap-2 text-sm underline-offset-4 hover:underline"
        href={
          tournament.club.mapsLink ??
          `https://maps.google.com/?q=${encodeURIComponent(tournament.club.address)}`
        }
        rel="noreferrer"
        target="_blank"
      >
        <MapPinIcon className="size-4 shrink-0" />
        {tournament.club.name} · {tournament.club.address}
      </a>
    </PublicShell>
  )
}

function TournamentStatus({
  cancelled,
  finished,
}: {
  cancelled: boolean
  finished: boolean
}) {
  if (cancelled) return <Badge variant="destructive">Cancelado</Badge>
  if (finished) return <Badge variant="secondary">Terminado</Badge>
  return <Badge>En juego</Badge>
}

function StandingsTable({
  tournament,
  teams,
}: {
  tournament: PublicTournament
  teams: Map<string, PublicTournamentTeam>
}) {
  const advance = isRelampago(tournament) ? tournament.groupAdvance : null
  const groups = standingGroups(tournament)
  const cards = tournament.tiebreak === 'cards'
  return (
    <div className="flex flex-col gap-4">
      {groups.map(({ key, title, rows }, index) => (
        <section
          key={key}
          className="flex flex-col gap-2"
          aria-label={title ?? undefined}
        >
          {title && <h3 className="text-sm font-semibold">{title}</h3>}
          <Panel>
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="text-muted-foreground border-b text-xs">
                  <th
                    className="w-8 py-2 pl-4 text-left font-medium"
                    scope="col"
                  >
                    #
                  </th>
                  <th className="py-2 text-left font-medium" scope="col">
                    Equipo
                  </th>
                  <Stat as="th" title="Partidos jugados">
                    PJ
                  </Stat>
                  <Stat as="th" title="Ganados" wide>
                    G
                  </Stat>
                  <Stat as="th" title="Empatados" wide>
                    E
                  </Stat>
                  <Stat as="th" title="Perdidos" wide>
                    P
                  </Stat>
                  <Stat as="th" title="Goles a favor y en contra" wide>
                    Goles
                  </Stat>
                  <Stat as="th" title="Diferencia de goles">
                    DG
                  </Stat>
                  {cards && (
                    <>
                      <Stat as="th" title="Tarjetas amarillas" wide>
                        TA
                      </Stat>
                      <Stat as="th" title="Tarjetas rojas" wide>
                        TR
                      </Stat>
                    </>
                  )}
                  <th
                    className="py-2 pr-4 pl-2 text-right font-medium"
                    scope="col"
                    title="Puntos"
                  >
                    Pts
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const team = teams.get(row.teamId)
                  const difference = row.goalsFor - row.goalsAgainst
                  return (
                    <tr className="border-b last:border-0" key={row.teamId}>
                      <td className="text-muted-foreground py-3 pl-4">
                        {row.position}
                      </td>
                      <td className="py-3">
                        <span className="flex min-w-0 items-center gap-2">
                          <TeamName team={team} className="min-w-0" />
                          {row.tag && (
                            <span className="text-muted-foreground shrink-0 text-xs">
                              {row.tag}
                            </span>
                          )}
                        </span>
                      </td>
                      <Stat>{row.played}</Stat>
                      <Stat wide>{row.won}</Stat>
                      <Stat wide>{row.drawn}</Stat>
                      <Stat wide>{row.lost}</Stat>
                      <Stat wide>
                        {row.goalsFor}:{row.goalsAgainst}
                      </Stat>
                      <Stat>
                        {difference > 0 ? `+${difference}` : difference}
                      </Stat>
                      {cards && (
                        <>
                          <Stat wide>{row.yellows ?? 0}</Stat>
                          <Stat wide>{row.reds ?? 0}</Stat>
                        </>
                      )}
                      <td className="py-3 pr-4 pl-2 text-right font-semibold">
                        {row.points}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {index === groups.length - 1 && (
              <p className="text-muted-foreground border-t px-4 py-3 text-xs leading-5">
                {advance
                  ? `${advance === 1 ? 'El primero de cada grupo pasa' : `Los primeros ${advance} de cada grupo pasan`} a la eliminatoria. `
                  : ''}
                {advance && tournament.groupWildcards
                  ? `${wildcardsCopy(advance, tournament.groupWildcards)} `
                  : ''}
                3 puntos por partido ganado y 1 por empate.{' '}
                {tiebreakCopy(tournament.tiebreak)}
              </p>
            )}
          </Panel>
        </section>
      ))}
    </div>
  )
}

/** A number column. The wide ones only fit from tablets up. */
function Stat({
  as: Cell = 'td',
  wide = false,
  title,
  children,
}: {
  as?: 'td' | 'th'
  wide?: boolean
  title?: string
  children: ReactNode
}) {
  return (
    <Cell
      className={cn(
        'px-2 py-3 text-center',
        Cell === 'th' && 'py-2 font-medium',
        wide && 'hidden sm:table-cell',
      )}
      scope={Cell === 'th' ? 'col' : undefined}
      title={title}
    >
      {children}
    </Cell>
  )
}

function Rounds({
  tournament,
  teams,
}: {
  tournament: PublicTournament
  teams: Map<string, PublicTournamentTeam>
}) {
  const keyOf = (stage: 'league' | 'playoff', round: number) =>
    `${stage}:${round}`
  const [picked, setPicked] = useState(() => {
    const playoff = currentPlayoffRound(tournament)
    return playoff
      ? keyOf('playoff', playoff.round)
      : keyOf('league', currentRound(tournament))
  })
  const selected = useRef<HTMLButtonElement>(null)
  // With many rounds the current one can start off screen.
  useEffect(() => {
    selected.current?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [picked])
  const playoffRounds =
    tournament.playoff?.rounds.filter((round) => round.drawn) ?? []
  const chips = [
    ...Array.from({ length: tournament.rounds }, (_, i) => ({
      key: keyOf('league', i + 1),
      label: `J${i + 1}`,
      name: `Jornada ${i + 1}`,
    })),
    ...playoffRounds.map((round) => ({
      key: keyOf('playoff', round.round),
      label: playoffRoundShortName(round.teams),
      name: playoffRoundName(round.teams),
    })),
  ]
  const [stage, number] = picked.split(':')
  const round = Number(number)
  const playoffRound = playoffRounds.find((each) => each.round === round)
  const matches = tournament.matches
    .filter((match) => match.stage === stage && match.round === round)
    // A tie's two legs sit together, first leg first.
    .sort((a, b) =>
      stage === 'playoff'
        ? (a.tieId ?? '').localeCompare(b.tieId ?? '') ||
          (a.leg ?? 1) - (b.leg ?? 1)
        : 0,
    )
  const resting = stage === 'league' ? restingTeams(tournament, round) : []

  return (
    <div className="flex flex-col gap-3">
      <RoundButtons
        chips={chips}
        label="Rondas"
        onChange={setPicked}
        selectedRef={selected}
        value={picked}
      />
      <Panel>
        <h2 className="border-b px-4 py-3 text-sm font-semibold">
          {chips.find((chip) => chip.key === picked)?.name}
        </h2>
        <ul>
          {matches.map((match) => (
            <MatchRow
              key={match.id}
              label={
                playoffRound
                  ? legName(match.leg, playoffRound.legs)
                  : groupName(tournament, teams.get(match.homeTeamId))
              }
              match={match}
              teams={teams}
            />
          ))}
        </ul>
        {resting.length > 0 && (
          <p className="text-muted-foreground border-t px-4 py-3 text-sm">
            Descansa: {resting.map((team) => team.name).join(', ')}
          </p>
        )}
      </Panel>
    </div>
  )
}

/** Pills to pick a round, scrolling sideways when there are many. */
function RoundButtons({
  chips,
  label,
  value,
  onChange,
  selectedRef,
}: {
  chips: { key: string; label: string; name: string }[]
  label: string
  value: string
  onChange: (key: string) => void
  selectedRef?: Ref<HTMLButtonElement>
}) {
  return (
    <div
      aria-label={label}
      className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
      role="group"
    >
      {chips.map((chip) => (
        <button
          aria-label={chip.name}
          aria-pressed={chip.key === value}
          className={cn(
            'focus-visible:ring-ring shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2',
            chip.key === value
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-card hover:bg-muted',
          )}
          key={chip.key}
          onClick={() => onChange(chip.key)}
          ref={chip.key === value ? selectedRef : undefined}
          type="button"
        >
          {chip.label}
        </button>
      ))}
    </div>
  )
}

/** The liguilla, one round at a time: each tie with its matches, the aggregate and who went through. */
function PlayoffBracket({
  tournament,
  teams,
}: {
  tournament: PublicTournament
  teams: Map<string, PublicTournamentTeam>
}) {
  const playoff = tournament.playoff!
  const [picked, setPicked] = useState(
    () => currentPlayoffRound(tournament)?.round ?? 1,
  )
  const round =
    playoff.rounds.find((each) => each.round === picked) ?? playoff.rounds[0]
  const name = (id: string) => teams.get(id)?.name ?? 'Equipo'
  const previous = playoff.rounds.find((each) => each.round === round.round - 1)
  const next = playoff.rounds.find((each) => each.round === round.round + 1)
  const waiting = nextTies(previous, name)
  const champion = playoff.championTeamId
    ? teams.get(playoff.championTeamId)
    : undefined

  return (
    <div className="flex flex-col gap-3">
      {champion && (
        <div className="bg-card flex items-center gap-4 rounded-2xl border p-4">
          <TrophyIcon aria-hidden="true" className="text-primary size-8" />
          <div className="min-w-0 flex-1">
            <p className="text-muted-foreground text-xs font-medium">Campeón</p>
            <p className="truncate text-lg font-semibold">{champion.name}</p>
          </div>
          <Shirt className="size-9" color={champion.color} />
        </div>
      )}
      <RoundButtons
        chips={playoff.rounds.map((each) => ({
          key: String(each.round),
          label: playoffRoundShortName(each.teams),
          name: playoffRoundName(each.teams),
        }))}
        label="Rondas de la liguilla"
        onChange={(key) => setPicked(Number(key))}
        value={String(round.round)}
      />
      <div>
        <h2 className="font-semibold">{playoffRoundName(round.teams)}</h2>
        <p className="text-muted-foreground text-sm">
          {describeRoundRules(round)}
        </p>
      </div>
      {round.drawn ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {round.ties.map((tie) => (
            <TieCard
              key={tie.id}
              matches={tournament.matches}
              round={round}
              seedOf={(teamId, seed) => seedLabel(tournament, teamId, seed)}
              teams={teams}
              tie={tie}
            />
          ))}
        </div>
      ) : (
        <>
          <p className="text-muted-foreground text-sm">
            {undrawnCopy(previous, tournament.bracketMode)}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: round.teams / 2 }, (_, index) => (
              <Panel key={index}>
                {[0, 1].map((row) => (
                  <div
                    className="text-muted-foreground flex items-center gap-3 border-b px-4 py-3 text-sm last:border-0"
                    key={row}
                  >
                    {!isKnockout(tournament) && <span className="w-6" />}
                    <Shirt className="size-5 opacity-40" color={null} />
                    {waiting[index]?.[row] ?? 'Por definir'}
                  </div>
                ))}
              </Panel>
            ))}
          </div>
        </>
      )}
      {round.byes.length > 0 && (
        <p className="text-muted-foreground text-sm">
          Pasan directo a{' '}
          {next ? playoffRoundWithArticle(next.teams) : 'la siguiente ronda'}{' '}
          {isKnockout(tournament) ? 'por sorteo' : 'por su lugar en la tabla'}:{' '}
          {round.byes.map(name).join(', ')}.
        </p>
      )}
    </div>
  )
}

function TieCard({
  tie,
  round,
  matches,
  teams,
  seedOf,
}: {
  tie: PublicPlayoffTie
  round: PublicPlayoffRound
  matches: PublicTournamentMatch[]
  teams: Map<string, PublicTournamentTeam>
  /** "3°", or "1A" in a relámpago. */
  seedOf: (teamId: string, seed: number) => string | null
}) {
  const byId = new Map(matches.map((match) => [match.id, match]))
  const legs = tie.matchIds
    .map((id) => byId.get(id))
    .filter((match): match is PublicTournamentMatch => Boolean(match))
  const name = (id: string) => teams.get(id)?.name ?? 'Equipo'
  const started = legs.some(hasResult)
  const note = describeTie(tie, round, legs, name)
  const sides = [
    { teamId: tie.highSeedTeamId, seed: tie.highSeed, goals: tie.highGoals },
    { teamId: tie.lowSeedTeamId, seed: tie.lowSeed, goals: tie.lowGoals },
  ]

  return (
    <Panel>
      <ul>
        {sides.map(({ teamId, seed, goals }) => {
          const won = tie.winnerTeamId === teamId
          const lost = tie.winnerTeamId !== null && !won
          return (
            <li
              className="flex items-center gap-3 border-b px-4 py-3"
              key={teamId}
            >
              {seedOf(teamId, seed) && (
                <span
                  className="text-muted-foreground w-6 text-xs tabular-nums"
                  title="Lugar en la tabla"
                >
                  {seedOf(teamId, seed)}
                </span>
              )}
              <TeamName
                className="flex-1"
                muted={lost}
                strong={won}
                team={teams.get(teamId)}
              />
              {won && (
                <CheckIcon
                  aria-label={round.teams === 2 ? 'Campeón' : 'Pasa'}
                  className="text-primary size-4 shrink-0"
                />
              )}
              <span
                className={cn(
                  'w-6 text-right text-base font-semibold tabular-nums',
                  lost && 'text-muted-foreground',
                )}
              >
                {started ? goals : ''}
              </span>
            </li>
          )
        })}
      </ul>
      <div className="bg-muted/50 flex flex-col gap-1.5 px-4 py-3 text-xs leading-5">
        {legs.map((match) => (
          <p
            className={hasResult(match) ? '' : 'text-muted-foreground'}
            key={match.id}
          >
            {[
              legName(match.leg, round.legs),
              legDetail(match, name, round.legs > 1),
              match.resultPending ? 'Resultado pendiente' : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        ))}
        {note && <p className="text-primary font-medium">{note}</p>}
      </div>
    </Panel>
  )
}

/** "Halcones 1–0 Tigres", or when and where it's played, and whose home it is when both teams get one. */
function legDetail(
  match: PublicTournamentMatch,
  name: (id: string) => string,
  homeAndAway: boolean,
) {
  if (match.status === 'cancelled') return 'No se juega'
  if (match.status === 'postponed')
    return 'Pospuesto · nuevo horario por confirmar'
  if (hasResult(match)) {
    const penalties =
      match.homePenalties !== null && match.awayPenalties !== null
        ? ` (pen. ${match.homePenalties}–${match.awayPenalties})`
        : ''
    return `${name(match.homeTeamId)} ${match.homeScore}–${match.awayScore} ${name(match.awayTeamId)}${penalties}`
  }
  return match.time
    ? `${formatMatchDay(match.time.date)} · ${match.time.startTime} · ${match.time.courtName}${homeAndAway ? ` · en casa de ${name(match.homeTeamId)}` : ''}`
    : 'Horario por confirmar'
}

function MatchRow({
  match,
  label,
  teams,
}: {
  match: PublicTournamentMatch
  /** "Ida" or "Vuelta" in the liguilla. */
  label: string | null
  teams: Map<string, PublicTournamentTeam>
}) {
  const home = teams.get(match.homeTeamId)
  const away = teams.get(match.awayTeamId)
  const scored = hasResult(match)
  const note = matchNote(match, teams)
  const winner =
    scored && match.homeScore !== match.awayScore
      ? (match.homeScore ?? 0) > (match.awayScore ?? 0)
        ? 'home'
        : 'away'
      : null

  return (
    <li
      className={cn(
        'flex flex-col gap-2 border-b px-4 py-3 last:border-0',
        match.status === 'cancelled' && 'opacity-60',
      )}
    >
      <p className="text-muted-foreground text-xs">
        {[
          label,
          match.time
            ? `${formatMatchDay(match.time.date)} · ${match.time.startTime} · ${match.time.courtName}`
            : note,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <TeamName
          className="justify-end text-right"
          muted={winner === 'away'}
          reverse
          strong={winner === 'home'}
          team={home}
          wrap
        />
        <span
          className={cn(
            'min-w-14 rounded-lg px-2 py-1 text-center text-sm tabular-nums',
            scored ? 'bg-muted font-semibold' : 'text-muted-foreground',
          )}
        >
          {scored ? `${match.homeScore}–${match.awayScore}` : 'vs'}
        </span>
        <TeamName
          muted={winner === 'home'}
          strong={winner === 'away'}
          team={away}
          wrap
        />
      </div>
      {match.time && note && (
        <p className="text-muted-foreground text-center text-xs">{note}</p>
      )}
    </li>
  )
}

function TeamList({ teams }: { teams: PublicTournamentTeam[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {teams.map((team) => (
        <li
          className={cn(
            'bg-card flex items-center gap-3 rounded-2xl border p-4',
            team.withdrawn && 'opacity-60',
          )}
          key={team.id}
        >
          <Shirt className="size-10" color={team.color} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{team.name}</p>
            <p className="text-muted-foreground text-sm">
              {team.withdrawn
                ? 'Se retiró del torneo'
                : team.players === 1
                  ? '1 jugador'
                  : `${team.players} jugadores`}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}

function TeamName({
  team,
  reverse = false,
  strong = false,
  muted = false,
  wrap = false,
  className,
}: {
  team: PublicTournamentTeam | undefined
  /** Match rows split the width in two, so long names take a second line. */
  wrap?: boolean
  reverse?: boolean
  strong?: boolean
  muted?: boolean
  className?: string
}) {
  return (
    <span
      className={cn(
        'flex min-w-0 items-center gap-2',
        reverse && 'flex-row-reverse',
        strong && 'font-semibold',
        muted && 'text-muted-foreground',
        className,
      )}
    >
      <Shirt className="size-5" color={team?.color ?? null} />
      <span className={wrap ? 'line-clamp-2 break-words' : 'truncate'}>
        {team?.name ?? 'Equipo'}
      </span>
      {team?.withdrawn && (
        <span className="text-muted-foreground shrink-0 text-xs">
          (retirado)
        </span>
      )}
    </span>
  )
}

/** The outline keeps white and black uniforms visible in both themes. */
function Shirt({
  color,
  className,
}: {
  color: string | null
  className?: string
}) {
  return (
    <ShirtIcon
      aria-hidden="true"
      className={cn('text-muted-foreground shrink-0', className)}
      fill={color ?? 'none'}
      strokeWidth={1.5}
    />
  )
}

function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="bg-card overflow-hidden rounded-2xl border">{children}</div>
  )
}

/** A full page, unlike the invite card: tables and rounds need the width. */
function PublicShell({ children }: { children: ReactNode }) {
  return (
    <main className="bg-muted/40 min-h-svh">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-5 sm:px-6 sm:py-8">
        <header className="flex items-center justify-between gap-4">
          <a
            aria-label="iCanchero, conocer más"
            className="ring-offset-background focus-visible:ring-ring rounded-md transition-opacity outline-none hover:opacity-80 focus-visible:ring-2 focus-visible:ring-offset-2"
            href="https://icanchero.com"
          >
            <BrandLogo
              alt="iCanchero"
              className="h-7 w-auto"
              height="153"
              width="843"
            />
          </a>
          <ThemeToggle />
        </header>
        {children}
        <AppDownloadLinks className="bg-card rounded-3xl border p-5 sm:p-8" />
        <footer className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-2 text-xs">
          <a
            className="underline-offset-4 hover:underline"
            href="https://icanchero.com/privacy"
          >
            Aviso de privacidad
          </a>
          <a
            className="underline-offset-4 hover:underline"
            href="https://icanchero.com/terms"
          >
            Términos y condiciones
          </a>
        </footer>
      </div>
    </main>
  )
}

/** Not published yet, cancelled before it was, or never existed: the same to the public. */
export function TournamentNotFound() {
  return (
    <PublicMessage
      title="Este torneo aún no está disponible"
      message="El club todavía no publica su rol de juegos. Vuelve a abrir el enlace más tarde."
    />
  )
}

export function TournamentError() {
  return (
    <PublicMessage
      title="No pudimos cargar el torneo"
      message="Revisa tu conexión y vuelve a abrir el enlace."
    />
  )
}

function PublicMessage({ title, message }: { title: string; message: string }) {
  return (
    <PublicShell>
      <section className="bg-card flex flex-col gap-2 rounded-3xl border p-6 sm:p-8">
        <h1 className="font-heading text-foreground text-2xl leading-tight font-semibold text-balance sm:text-3xl">
          {title}
        </h1>
        <p className="text-muted-foreground text-base leading-7">{message}</p>
      </section>
    </PublicShell>
  )
}
