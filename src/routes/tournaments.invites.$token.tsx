import { createFileRoute, notFound } from '@tanstack/react-router'
import {
  TournamentInviteError,
  TournamentInviteNotFound,
  TournamentInvitePage,
} from '@/components/tournament-invite-page'
import { PlayersApiError, playersApi } from '@/lib/players-api'
import { createSeoHead } from '@/lib/seo'
import { formatTournamentDates, getInviteCopy } from '@/lib/tournament-invite'

/** Opens the app when it's installed. This page is for everyone else, and for WhatsApp's preview. */
export const Route = createFileRoute('/tournaments/invites/$token')({
  loader: async ({ params }) => {
    try {
      return await playersApi.getTournamentInvite(params.token)
    } catch (error) {
      if (error instanceof PlayersApiError && error.status === 404)
        throw notFound()
      throw error
    }
  },
  // The link is a secret and what it shows can change at any moment.
  headers: () => ({ 'cache-control': 'no-store' }),
  head: ({ loaderData: invite, params }) =>
    createSeoHead({
      ...(invite && {
        title: `${getInviteCopy(invite).title} | iCanchero`,
        description: `${invite.tournament.name} · ${invite.tournament.clubName} · ${formatTournamentDates(invite.tournament)}`,
      }),
      path: `/tournaments/invites/${params.token}`,
      noIndex: true,
    }),
  component: InviteRoute,
  notFoundComponent: TournamentInviteNotFound,
  errorComponent: TournamentInviteError,
})

function InviteRoute() {
  const { token } = Route.useParams()
  return <TournamentInvitePage invite={Route.useLoaderData()} token={token} />
}
