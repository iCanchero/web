import type { TournamentInvite } from '@/lib/players-api'

const day = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

/** "8 ene – 8 mar 2027" */
export function formatTournamentDates({
  startDate,
  endDate,
}: Pick<TournamentInvite['tournament'], 'startDate' | 'endDate'>) {
  const format = (date: string) => day.format(new Date(`${date}T00:00:00Z`))
  const startYear = startDate.slice(0, 4)
  const endYear = endDate.slice(0, 4)
  return `${format(startDate)}${startYear === endYear ? '' : ` ${startYear}`} – ${format(endDate)} ${endYear}`
}

/** The page's heading and what it asks people to do. WhatsApp shows the same words. */
export function getInviteCopy(invite: TournamentInvite) {
  const { teamName } = invite
  switch (invite.status) {
    case 'taken':
      return {
        title: 'Este lugar ya está ocupado',
        message: `Alguien ya tomó este lugar en ${teamName}. Si era tuyo, pide al club que lo revise.`,
      }
    case 'full':
      return {
        title: `${teamName} ya está completo`,
        message: 'El equipo ya tiene todos sus jugadores.',
      }
    case 'closed':
      return {
        title: `${teamName} ya no acepta jugadores`,
        message: 'El registro de jugadores de este torneo ya cerró.',
      }
    default:
      return invite.kind === 'spot'
        ? {
            title: `${invite.playerName}, tienes un lugar en ${teamName}`,
            message: 'Confírmalo desde la app de iCanchero.',
          }
        : {
            title: `Únete a ${teamName}`,
            message: 'Confirma tu lugar desde la app de iCanchero.',
          }
  }
}

/** Opens the installed app when the browser didn't do it by itself. */
export function getAppUrl(
  token: string,
  siteUrl = import.meta.env.ICAN_SITE_URL,
) {
  return getAppPathUrl(
    `/tournaments/invites/${encodeURIComponent(token)}`,
    siteUrl,
  )
}

/** The app's own link to a path, for the dev or the store build. */
export function getAppPathUrl(
  path: `/${string}`,
  siteUrl = import.meta.env.ICAN_SITE_URL,
) {
  const scheme = siteUrl?.includes('app-dev.') ? 'icanchero-dev' : 'icanchero'
  // Three slashes: otherwise the app reads "tournaments" as the host.
  return `${scheme}://${path}`
}
