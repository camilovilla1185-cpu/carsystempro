import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter, Montserrat } from 'next/font/google'
import { SiteHeader } from '@/components/site-header'
import { getRol } from '@/lib/rol'
import { backend } from '@/lib/store'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const montserrat = Montserrat({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-montserrat' })

export const metadata: Metadata = {
  title: 'Carsystem · Una solicitud, un hilo',
  description: 'Prototipo del flujo de cotización de repuestos de Carsystem (Medellín): precio al instante con stock, asesor + IA sin stock.',
  generator: 'v0.app',
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#0F2A44',
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const rol = await getRol()
  return (
    <html lang="es-CO" className={`${inter.variable} ${montserrat.variable} bg-background`}>
      <body className="min-h-dvh antialiased">
        <SiteHeader rol={rol} />
        <main className="mx-auto w-full max-w-6xl px-4 py-8 md:py-12">{children}</main>
        <footer className="mx-auto w-full max-w-6xl px-4 pb-10 text-xs leading-relaxed text-muted-foreground">
          Datos SIMULADOS para el prototipo · Almacenamiento: {backend === 'supabase' ? 'Supabase' : 'en memoria (se reinicia con el servidor)'}
        </footer>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
