import { createFileRoute, notFound } from '@tanstack/react-router'
import {
  TournamentError,
  TournamentNotFound,
  TournamentPage,
} from '@/components/tournament-page'
import { PlayersApiError, playersApi } from '@/lib/players-api'
import { createSeoHead } from '@/lib/seo'
import { getTournamentSummary } from '@/lib/tournament'

/** The table, matches and teams of a published tournament. Opens the app when it's installed. */
export const Route = createFileRoute('/tournaments/$id')({
  loader: async ({ params }) => {
    try {
      return await playersApi.getTournament(params.id)
    } catch (error) {
      if (error instanceof PlayersApiError && error.status === 404)
        throw notFound()
      throw error
    }
  },
  // Results change during match days: a short shared cache, refreshed in the background.
  headers: () => ({
    'cache-control':
      'public, max-age=0, s-maxage=30, stale-while-revalidate=60',
  }),
  head: ({ loaderData: tournament, params }) =>
    createSeoHead({
      ...(tournament && {
        title: `${getTournamentSummary(tournament).title} | iCanchero`,
        description: getTournamentSummary(tournament).description,
      }),
      path: `/tournaments/${params.id}`,
      noIndex: true,
    }),
  component: TournamentRoute,
  notFoundComponent: TournamentNotFound,
  errorComponent: TournamentError,
})

function TournamentRoute() {
  return <TournamentPage tournament={Route.useLoaderData()} />
}
