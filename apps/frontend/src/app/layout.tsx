import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "sonner"

export const metadata = {
  title: "PulseOps AI — Autonomous Commerce & Agent Control Plane",
  description: "PulseOps AI by Akash Jadon — Scoped MCP Agent Console, HITL Guardrails & Analytics",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            {children}
            <Toaster position="top-center" richColors toastOptions={{ className: 'font-generalSans' }} />
          </ThemeProvider>
        
      </body>
    </html>
  )
}
