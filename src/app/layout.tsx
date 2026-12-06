import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from '@/components/theme-provider';
import { CookieBanner, OptionalAnalytics } from '@/components/layout/CookiePreferences';
import { RegisterWorker } from '@/components/layout/RegisterWorker';
import { ErrorConsole } from '@/components/layout/ErrorConsole';
import { AuthProvider } from "@/hooks/use-auth";
import { TooltipProvider } from "@/components/ui/tooltip";

export const metadata: Metadata = {
  title: 'HARMUN / Conference workspace',
  description: 'Track attendance for Model United Nations conferences.',
  icons: { apple: '/apple-touch-icon.png?v=rhhs-mun' },
  appleWebApp: { capable: true, title: 'HARMUN', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1.0,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'white' },
    { media: '(prefers-color-scheme: dark)', color: 'black' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${GeistSans.variable} ${GeistMono.variable} antialiased`} suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          themes={['light', 'dark', 'navy-blue', 'magenta', 'navy-green']}
          enableColorScheme={false}
          disableTransitionOnChange
        >
          <AuthProvider>
            <TooltipProvider>
              {children}
            </TooltipProvider>
          </AuthProvider>
          <Toaster />
          <CookieBanner />
          <RegisterWorker />
          <ErrorConsole />
        </ThemeProvider>
        <OptionalAnalytics />
      </body>
    </html>
  );
}
