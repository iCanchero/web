import { AppLinkShell, CopyLinkButton } from '@/components/app-link-shell'

export function AppLinkNotFoundPage() {
  return (
    <AppLinkShell>
      <p className="text-brand text-sm font-semibold tracking-[0.18em] uppercase">
        Aplicación móvil
      </p>
      <h1 className="font-heading text-foreground text-3xl leading-tight font-semibold sm:text-5xl">
        Descarga la app!
      </h1>
      <p className="text-muted-foreground max-w-xl text-base leading-7 sm:text-lg">
        Descarga iCanchero y vuelve a abrir este mismo enlace para ir
        directamente a la actividad, club o reserva correspondiente.
      </p>
      <CopyLinkButton />
    </AppLinkShell>
  )
}
