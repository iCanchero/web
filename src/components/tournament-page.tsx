import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { MapPinIcon, ShirtIcon } from 'lucide-react'
import { AppDownloadLinks } from '@/components/app-download-links'
import { BrandLogo } from '@/components/brand-logo'
import { ThemeToggle } from '@/components/theme-toggle'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type {
  PublicTournament,
  PublicTournamentMatch,
  PublicTournamentTeam,
} from '@/lib/players-api'
import {
  currentRound,
  formatMatchDay,
  hasResult,
  matchNote,
  restingTeams,
  progress,
  teamsById,
} from '@/lib/tournament'
import { formatTournamentDates, getAppPathUrl } from '@/lib/tournament-invite'
import { cn } from '@/lib/utils'

type Tab = 'table' | 'matches' | 'teams'

/** The table, the matches and the teams, for anyone with the link. */
export function TournamentPage({
  tournament,
}: {
  tournament: PublicTournament
}) {
  const teams = teamsById(tournament)
  const { played, total, finished } = progress(tournament)
  // Before the first result the table is all zeros: the matches are what people look for.
  const [tab, setTab] = useState<Tab>(played === 0 ? 'matches' : 'table')
  const active = tournament.teams.filter((team) => !team.withdrawn)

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
              finished={finished}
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
        {tournament.status !== 'cancelled' && total > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">
              {finished
                ? `${played} partidos jugados`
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
          <TabsTrigger value="table">Tabla</TabsTrigger>
          <TabsTrigger value="matches">Partidos</TabsTrigger>
          <TabsTrigger value="teams">Equipos ({active.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="table" className="mt-2">
          <StandingsTable tournament={tournament} teams={teams} />
        </TabsContent>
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
  return (
    <Panel>
      <table className="w-full text-sm tabular-nums">
        <thead>
          <tr className="text-muted-foreground border-b text-xs">
            <th className="w-8 py-2 pl-4 text-left font-medium" scope="col">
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
          {tournament.standings.map((row) => {
            const team = teams.get(row.teamId)
            const difference = row.goalsFor - row.goalsAgainst
            return (
              <tr className="border-b last:border-0" key={row.teamId}>
                <td className="text-muted-foreground py-3 pl-4">
                  {row.position}
                </td>
                <td className="py-3">
                  <TeamName team={team} />
                </td>
                <Stat>{row.played}</Stat>
                <Stat wide>{row.won}</Stat>
                <Stat wide>{row.drawn}</Stat>
                <Stat wide>{row.lost}</Stat>
                <Stat wide>
                  {row.goalsFor}:{row.goalsAgainst}
                </Stat>
                <Stat>{difference > 0 ? `+${difference}` : difference}</Stat>
                <td className="py-3 pr-4 pl-2 text-right font-semibold">
                  {row.points}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="text-muted-foreground border-t px-4 py-3 text-xs leading-5">
        3 puntos por partido ganado y 1 por empate. Los empates se rompen por
        diferencia de goles, goles a favor y después los partidos entre ellos.
      </p>
    </Panel>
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
  const [round, setRound] = useState(() => currentRound(tournament))
  const selected = useRef<HTMLButtonElement>(null)
  // With many rounds the current one can start off screen.
  useEffect(() => {
    selected.current?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [round])
  const rounds = Array.from({ length: tournament.rounds }, (_, i) => i + 1)
  const matches = tournament.matches.filter((match) => match.round === round)
  const resting = restingTeams(tournament, round)

  return (
    <div className="flex flex-col gap-3">
      <div
        aria-label="Jornadas"
        className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
        role="group"
      >
        {rounds.map((number) => (
          <button
            aria-label={`Jornada ${number}`}
            aria-pressed={number === round}
            className={cn(
              'focus-visible:ring-ring shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2',
              number === round
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card hover:bg-muted',
            )}
            key={number}
            onClick={() => setRound(number)}
            ref={number === round ? selected : undefined}
            type="button"
          >
            J{number}
          </button>
        ))}
      </div>
      <Panel>
        <h2 className="border-b px-4 py-3 text-sm font-semibold">
          Jornada {round}
        </h2>
        <ul>
          {matches.map((match) => (
            <MatchRow key={match.id} match={match} teams={teams} />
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

function MatchRow({
  match,
  teams,
}: {
  match: PublicTournamentMatch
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
        {match.time
          ? `${formatMatchDay(match.time.date)} · ${match.time.startTime} · ${match.time.courtName}`
          : note}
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
