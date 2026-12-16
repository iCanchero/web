import { ShirtIcon } from 'lucide-react'
import { AppLinkShell, CopyLinkButton } from '@/components/app-link-shell'
import { Button } from '@/components/ui/button'
import type { TournamentInvite } from '@/lib/players-api'
import {
  formatTournamentDates,
  getAppUrl,
  getInviteCopy,
} from '@/lib/tournament-invite'

export function TournamentInvitePage({
  invite,
  token,
}: {
  invite: TournamentInvite
  token: string
}) {
  const { tournament } = invite
  const { title, message } = getInviteCopy(invite)
  return (
    <AppLinkShell>
      <div className="mt-4 flex items-center gap-4">
        {/* The outline keeps white and black uniforms visible in both themes. */}
        <span
          aria-hidden="true"
          className="bg-muted text-muted-foreground flex size-16 shrink-0 items-center justify-center rounded-2xl sm:size-20"
        >
          <ShirtIcon
            className="size-9 sm:size-11"
            fill={invite.color ?? 'none'}
            strokeWidth={1.5}
          />
        </span>
        <div className="min-w-0">
          <p className="text-foreground font-semibold">{tournament.name}</p>
          <p className="text-muted-foreground text-sm">{tournament.clubName}</p>
          <p className="text-muted-foreground text-sm">
            {formatTournamentDates(tournament)}
          </p>
        </div>
      </div>
      <h1 className="font-heading text-foreground mt-2 text-3xl leading-tight font-semibold text-balance sm:text-4xl">
        {title}
      </h1>
      <p className="text-muted-foreground text-base leading-7 sm:text-lg">
        {message}
        {invite.status === 'open' && invite.shirtNumber !== null
          ? ` Tu número es el ${invite.shirtNumber}.`
          : ''}
      </p>
      {invite.status === 'open' && (
        <>
          <Button
            className="mt-2 h-12 w-full rounded-xl text-base sm:w-fit sm:px-8"
            nativeButton={false}
            render={<a href={getAppUrl(token)} />}
          >
            Abrir en la app
          </Button>
          <p className="text-muted-foreground mt-2 text-sm leading-6">
            ¿Todavía no tienes la app? Descárgala y después vuelve a abrir este
            mismo enlace.
          </p>
          <CopyLinkButton />
        </>
      )}
    </AppLinkShell>
  )
}

/** The link was replaced, or its team or tournament is gone. */
export function TournamentInviteNotFound() {
  return (
    <InviteProblem
      title="Este enlace ya no funciona"
      message="Pide uno nuevo a tu equipo o al club."
    />
  )
}

export function TournamentInviteError() {
  return (
    <InviteProblem
      title="No pudimos cargar la invitación"
      message="Revisa tu conexión y vuelve a abrir el enlace."
    />
  )
}

function InviteProblem({ title, message }: { title: string; message: string }) {
  return (
    <AppLinkShell>
      <h1 className="font-heading text-foreground mt-4 text-3xl leading-tight font-semibold text-balance sm:text-4xl">
        {title}
      </h1>
      <p className="text-muted-foreground text-base leading-7 sm:text-lg">
        {message}
      </p>
    </AppLinkShell>
  )
}
