import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter, Montserrat } from 'next/font/google'
import Link from 'next/link'
import { SiteHeader } from '@/components/site-header'
import { getSesion } from '@/lib/sesion'
import { backend, getEmpresa } from '@/lib/store'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const montserrat = Montserrat({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-montserrat' })

export const metadata: Metadata = {
  title: 'Carsystem · Una solicitud, un hilo',
  description: 'Prototipo del flujo de cotización de repuestos de Carsystem (Medellín): precio al instante con stock, asesor + IA sin stock, con 8 controles de seguridad verificables.',
  generator: 'v0.app',
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#0F2A44',
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [sesion, empresa] = await Promise.all([getSesion(), getEmpresa()])
  return (
    <html lang="es-CO" className={`${inter.variable} ${montserrat.variable} bg-background`}>
      <body className="min-h-dvh antialiased">
        <SiteHeader sesion={sesion} empresa={empresa} />
        <main className="mx-auto w-full max-w-6xl px-4 py-8 md:py-12">{children}</main>
        <footer className="mx-auto flex w-full max-w-6xl flex-wrap gap-x-4 gap-y-1 px-4 pb-10 text-xs leading-relaxed text-muted-foreground">
          <span>Datos SIMULADOS del expediente del caso</span>
          <span>Almacenamiento: {backend === 'neon' ? 'Postgres en Neon + snapshots y respaldo JSON' : backend}</span>
          <Link href="/seguridad" className="underline underline-offset-4 hover:text-primary">Seguridad y Nube</Link>
        </footer>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
