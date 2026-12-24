import { getFirebaseIdToken } from '@/lib/auth/firebase-auth'

const GENERIC_CONNECTION_ERROR =
  'No pudimos conectar con el servicio. Intenta de nuevo más tarde.'

export type UsernameLoginResponse = {
  customToken: string
}

export type VerifyPasswordResetResponse = {
  token: string
}

export type AccountProfile = {
  id: string
  displayName: string | null
  username: string | null
  email: string | null
  phone: string | null
  createdAt: string
  isVerified: boolean
  currentSport: string | null
  isEnabled: boolean
  photoUrl: string | null
}

export type AccountDeletionBlocker = {
  type: 'booking' | 'open_match'
  bookingPublicId: string
  matchPublicId: string | null
  clubPublicId: string
  clubName: string
  courtName: string
  eventStart: string
  eventEnd: string
  deletionEligibleAt: string
  timeZone: string
  isRefundable: boolean
  subjectRole: 'booking_owner' | 'match_participant'
  links: { appPath: string | null; consolePath: string }
}

export type DeletionStatusResponse = {
  deletionRequested: boolean
  expiresAt: string | null
  blockers: AccountDeletionBlocker[]
}

export type DeletionRequestResponse = {
  message: string
  expiresIn: number
}

export type DeletionConfirmedResponse = {
  message: string
}

/** What anyone with a team or roster spot link can see. */
export type TournamentInvite = {
  /** `spot` is for one player; anyone can use a `team` link. */
  kind: 'team' | 'spot'
  status: 'open' | 'taken' | 'full' | 'closed'
  teamName: string
  /** "#rrggbb" */
  color: string | null
  tournament: {
    name: string
    clubName: string
    startDate: string
    endDate: string
  }
  playerName: string | null
  shirtNumber: number | null
}

/** "HH:mm" on the real calendar day. */
export type TournamentMatchTime = {
  date: string
  startTime: string
  endTime: string
  courtName: string
}

export type PublicTournamentTeam = {
  id: string
  name: string
  color: string | null
  withdrawn: boolean
  players: number
  /** Relámpago only: "A", "B"… */
  group?: string | null
}

export type PublicTournamentMatch = {
  id: string
  round: number
  homeTeamId: string
  awayTeamId: string
  status: 'scheduled' | 'played' | 'forfeit' | 'postponed' | 'cancelled'
  /** Null while it waits for a new court time. */
  time: TournamentMatchTime | null
  homeScore: number | null
  awayScore: number | null
  forfeitedByTeamId: string | null
  /** It already started and the club hasn't entered the score yet. */
  resultPending: boolean
  /** The regular season or the liguilla. Round counts within the stage. */
  stage: 'league' | 'playoff'
  /** Liguilla only: its tie, and 1 or 2 within it. */
  tieId: string | null
  leg: number | null
  /** The shootout that settled a level tie, on its last match. */
  homePenalties: number | null
  awayPenalties: number | null
}

/** Two teams of a liguilla round. Seeds are places in the table when it started. */
export type PublicPlayoffTie = {
  id: string
  position: number
  highSeedTeamId: string
  highSeed: number
  lowSeedTeamId: string
  lowSeed: number
  /** Goals over the matches with a result. */
  highGoals: number
  lowGoals: number
  /** Null until it's settled. */
  winnerTeamId: string | null
  decidedBy:
    'score' | 'better_seed' | 'penalties' | 'forfeit' | 'withdrawn' | null
  /** In leg order. */
  matchIds: string[]
}

export type PublicPlayoffRound = {
  round: number
  /** Bracket size: 8 is the quarterfinals, 2 the final. */
  teams: number
  /** Matches per tie: 2 is home and away. */
  legs: number
  tieRule: 'better_seed' | 'penalties'
  /** False until the round before is decided: no ties yet. */
  drawn: boolean
  ties: PublicPlayoffTie[]
  /** Teams that go straight to the next round. */
  byes: string[]
  /**
   * Fixed bracket only: the round top to bottom, a tie's id or a bye's team id.
   * The winners of the first two meet next, then the following two, and so on.
   */
  path?: string[]
}

export type PublicPlayoff = {
  totalRounds: number
  /** Every round, also the ones not drawn yet. */
  rounds: PublicPlayoffRound[]
  championTeamId: string | null
}

export type PublicTournamentStanding = {
  teamId: string
  position: number
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
  points: number
  /** Relámpago only: the group this row ranks in. */
  group?: string | null
  /**
   * Relámpago with wildcards only: the team's place among the next-placed
   * teams of every group (the thirds); null for everyone else.
   */
  wildcardRank?: number | null
  /** Only counted when cards break ties. */
  yellows?: number
  reds?: number
}

/** A tournament whose schedule is out. Anyone can see it: no rosters, no phones. */
export type PublicTournament = {
  id: string
  name: string
  description: string | null
  sportKey: string
  /** finished: the liguilla has a champion, or the club closed a league without one. */
  status: 'published' | 'finished' | 'cancelled'
  club: {
    name: string
    slug: string
    logoUrl: string | null
    address: string
    mapsLink: string | null
  }
  startDate: string
  endDate: string
  legs: number
  /** Rounds (jornadas) of the regular season. */
  rounds: number
  url: string
  teams: PublicTournamentTeam[]
  matches: PublicTournamentMatch[]
  standings: PublicTournamentStanding[]
  /** Null until the club starts the liguilla. */
  playoff: PublicPlayoff | null
  /** Once finished: the liguilla's champion, or the top of the table without a liguilla. */
  championTeamId?: string | null
  /**
   * groups: a relámpago, with one table per group and a knockout instead of a liguilla.
   * knockout: only the bracket, so there are no standings.
   */
  format?: 'league' | 'groups' | 'knockout'
  /** Relámpago only: teams of each group that go to the knockout. */
  groupAdvance?: number | null
  /** Relámpago only: the best next-placed teams (thirds) that also go. 0 for none. */
  groupWildcards?: number
  /** fixed: winners follow their side. reseeded: the best left plays the worst each round. */
  bracketMode?: 'fixed' | 'reseeded'
  /** What breaks a tie in the table after goal difference and goals scored. */
  tiebreak?: 'head_to_head' | 'cards'
}

type BackendApiError = {
  title?: unknown
  detail?: unknown
  code?: unknown
  status?: unknown
  blockers?: unknown
}

export class PlayersApiError extends Error {
  readonly status?: number
  readonly code?: string
  readonly blockers: AccountDeletionBlocker[]

  constructor(
    message: string,
    options?: {
      status?: number
      code?: string
      blockers?: AccountDeletionBlocker[]
    },
  ) {
    super(message)
    this.name = 'PlayersApiError'
    this.status = options?.status
    this.code = options?.code
    this.blockers = options?.blockers ?? []
  }
}

let normalizedBaseUrl: string | undefined

function getBaseUrl(): string {
  if (normalizedBaseUrl) {
    return normalizedBaseUrl
  }

  const configuredUrl = import.meta.env.ICAN_API_URL
  if (!configuredUrl?.trim()) {
    throw new PlayersApiError(GENERIC_CONNECTION_ERROR)
  }

  const baseUrl = configuredUrl.trim().replace(/\/+$/, '')
  normalizedBaseUrl = baseUrl
  return baseUrl
}

function playersUrl(path: string): string {
  return `${getBaseUrl()}/players/${path.replace(/^\/+/, '')}`
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined
}

function asStatus(value: unknown, fallback: number): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }
  return fallback > 0 ? fallback : undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object'
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

function parseBlocker(value: unknown): AccountDeletionBlocker | null {
  if (!isRecord(value) || !isRecord(value.links)) {
    return null
  }

  if (
    (value.type !== 'booking' && value.type !== 'open_match') ||
    typeof value.bookingPublicId !== 'string' ||
    !isNullableString(value.matchPublicId) ||
    typeof value.clubPublicId !== 'string' ||
    typeof value.clubName !== 'string' ||
    typeof value.courtName !== 'string' ||
    typeof value.eventStart !== 'string' ||
    typeof value.eventEnd !== 'string' ||
    typeof value.deletionEligibleAt !== 'string' ||
    typeof value.timeZone !== 'string' ||
    typeof value.isRefundable !== 'boolean' ||
    (value.subjectRole !== 'booking_owner' &&
      value.subjectRole !== 'match_participant') ||
    !isNullableString(value.links.appPath) ||
    typeof value.links.consolePath !== 'string'
  ) {
    return null
  }

  return {
    type: value.type,
    bookingPublicId: value.bookingPublicId,
    matchPublicId: value.matchPublicId,
    clubPublicId: value.clubPublicId,
    clubName: value.clubName,
    courtName: value.courtName,
    eventStart: value.eventStart,
    eventEnd: value.eventEnd,
    deletionEligibleAt: value.deletionEligibleAt,
    timeZone: value.timeZone,
    isRefundable: value.isRefundable,
    subjectRole: value.subjectRole,
    links: {
      appPath: value.links.appPath,
      consolePath: value.links.consolePath,
    },
  }
}

export function parseAccountDeletionBlockers(
  value: unknown,
): AccountDeletionBlocker[] {
  if (!Array.isArray(value)) {
    return []
  }
  return value
    .map(parseBlocker)
    .filter((blocker): blocker is AccountDeletionBlocker => blocker !== null)
}

async function parseResponseError(
  response: Response,
): Promise<PlayersApiError> {
  let body: BackendApiError | undefined
  try {
    const parsed: unknown = await response.json()
    if (parsed && typeof parsed === 'object') {
      body = parsed
    }
  } catch {
    body = undefined
  }

  const code = asString(body?.code)
  const detail = asString(body?.detail)
  const title = asString(body?.title)
  const message = detail ?? title ?? code ?? GENERIC_CONNECTION_ERROR

  return new PlayersApiError(message, {
    code,
    status: asStatus(body?.status, response.status),
    blockers: parseAccountDeletionBlockers(body?.blockers),
  })
}

type RequestOptions = {
  method: 'GET' | 'POST' | 'DELETE'
  body?: unknown
  authenticated?: boolean
}

async function request<T>(
  path: string,
  { method, body, authenticated = false }: RequestOptions,
): Promise<T> {
  let response: Response
  try {
    const headers: Record<string, string> = {}
    if (authenticated) {
      headers.Authorization = `Bearer ${await getFirebaseIdToken()}`
    }
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
    }

    response = await fetch(playersUrl(path), {
      method,
      headers: Object.keys(headers).length > 0 ? headers : undefined,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new PlayersApiError(GENERIC_CONNECTION_ERROR)
  }

  if (!response.ok) {
    throw await parseResponseError(response)
  }

  if (response.status === 204) {
    return undefined as T
  }

  try {
    return (await response.json()) as T
  } catch {
    throw new PlayersApiError(GENERIC_CONNECTION_ERROR, {
      status: response.status,
    })
  }
}

function normalizeUsername(username: string): string {
  const normalized = username.trim().toLowerCase()
  return normalized.startsWith('@') && normalized.indexOf('@', 1) < 0
    ? normalized.slice(1)
    : normalized
}

function normalizeIdentifier(identifier: string): string {
  return normalizeUsername(identifier)
}

export type PlayersApi = {
  loginWithUsername: (
    username: string,
    password: string,
  ) => Promise<UsernameLoginResponse>
  requestPasswordReset: (identifier: string) => Promise<void>
  verifyPasswordResetCode: (
    identifier: string,
    code: string,
  ) => Promise<VerifyPasswordResetResponse>
  resetPassword: (token: string, newPassword: string) => Promise<void>
  getCurrentUser: () => Promise<AccountProfile>
  getDeletionStatus: () => Promise<DeletionStatusResponse>
  requestAccountDeletion: () => Promise<DeletionRequestResponse>
  confirmAccountDeletion: (code: string) => Promise<DeletionConfirmedResponse>
  getTournamentInvite: (token: string) => Promise<TournamentInvite>
  getTournament: (id: string) => Promise<PublicTournament>
}

export const playersApi: PlayersApi = {
  loginWithUsername(username: string, password: string) {
    return request<UsernameLoginResponse>('users/custom-tokens/username', {
      method: 'POST',
      body: {
        username: normalizeUsername(username),
        password,
      },
    })
  },

  requestPasswordReset(identifier: string) {
    return request<void>('users/verifications/password-reset', {
      method: 'POST',
      body: { identifier: normalizeIdentifier(identifier) },
    })
  },

  verifyPasswordResetCode(identifier: string, code: string) {
    return request<VerifyPasswordResetResponse>('users/verifications/verify', {
      method: 'POST',
      body: {
        identifier: normalizeIdentifier(identifier),
        code: code.trim(),
      },
    })
  },

  resetPassword(token: string, newPassword: string) {
    return request<void>('users/reset-password', {
      method: 'POST',
      body: { token, newPassword },
    })
  },

  getCurrentUser() {
    return request<AccountProfile>('users/me', {
      method: 'GET',
      authenticated: true,
    })
  },

  async getDeletionStatus() {
    const result = await request<DeletionStatusResponse>(
      'users/me/deletion/status',
      { method: 'GET', authenticated: true },
    )
    return {
      ...result,
      blockers: parseAccountDeletionBlockers(result.blockers),
    }
  },

  requestAccountDeletion() {
    return request<DeletionRequestResponse>('users/me/deletion/request', {
      method: 'DELETE',
      authenticated: true,
    })
  },

  confirmAccountDeletion(code: string) {
    return request<DeletionConfirmedResponse>('users/me/deletion/confirm', {
      method: 'POST',
      authenticated: true,
      body: { code: code.trim() },
    })
  },

  getTournamentInvite(token: string) {
    return request<TournamentInvite>(
      `tournaments/invites/${encodeURIComponent(token)}/preview`,
      { method: 'GET' },
    )
  },

  getTournament(id: string) {
    return request<PublicTournament>(`tournaments/${encodeURIComponent(id)}`, {
      method: 'GET',
    })
  },
}

export const loginWithUsername = playersApi.loginWithUsername
export const requestPasswordReset = playersApi.requestPasswordReset
export const verifyPasswordResetCode = playersApi.verifyPasswordResetCode
export const resetPassword = playersApi.resetPassword

export const genericPlayersApiError = GENERIC_CONNECTION_ERROR
