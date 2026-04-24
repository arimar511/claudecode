import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Axis — Personal AI Command Center',
  description: 'Your personal AI productivity assistant. Onboard via LinkedIn, get a custom dashboard of AI-powered workflows tailored to your role.',
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>⚡</text></svg>",
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body>{children}</body>
    </html>
  )
}
