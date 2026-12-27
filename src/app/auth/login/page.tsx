'use client';

import * as React from 'react';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { signIn } from '@/lib/auth-session';
import { defaultWorkspacePath } from '@/lib/workspace-navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import { Logo } from '@/components/shared/Logo';
import { AlertCircle, Eye, LogIn, EyeOff, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

function LoginPageInternal() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect');
  const explicitTarget = redirect?.startsWith('/') && !redirect.startsWith('//') && !/[\\\s]/.test(redirect) &&
    !/^\/auth(?:[/?#]|$)/i.test(redirect) ? redirect : null;
  const { loggedInUser, userAppRole, authSessionLoading } = useAuth();
  const submitting = React.useRef(false);
  React.useEffect(() => {
    if (loggedInUser && !authSessionLoading && !submitting.current) {
      window.location.replace(explicitTarget ?? defaultWorkspacePath(userAppRole));
    }
  }, [authSessionLoading, explicitTarget, loggedInUser, userAppRole]);
  const [showPassword, setShowPassword] = React.useState(false);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting.current || loggedInUser) return;
    submitting.current = true;
    setIsLoading(true);
    setError(null);
    try {
      await signIn(email, password);
      if (explicitTarget) {
        window.location.replace(explicitTarget);
      } else {
        // Wait for auth context to load the account role before redirecting.
        submitting.current = false;
      }
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? error.code : null;
      const message = code === 'invalid_credentials' ? 'Invalid email or password.'
        : code === 'over_request_rate_limit' ? 'Too many attempts. Try again shortly.'
        : code === 'email_not_confirmed' ? 'Confirm your email before signing in.'
        : error instanceof Error && error.name === 'AuthRetryableFetchError'
          ? 'Could not reach the sign-in service. Check your connection and try again.'
        : error instanceof Error ? error.message : 'Could not sign in. Try again.';
      setError(message);
      submitting.current = false;
      setIsLoading(false);
    }
  };

  return (
    <Card className="glass-surface w-full max-w-md shadow-sm">
      <CardHeader className="text-center pt-8">
        <div className="mb-6 flex justify-center">
          <Logo size="lg" href="/public" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Admin Portal Access</h1>
        <CardDescription className="text-md text-muted-foreground">
          Sign in to manage MUN attendance.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-6 py-8">
        <form onSubmit={handleLogin} className="space-y-6">
          {error && (
            <Alert variant="destructive" className="bg-destructive/10">
              <AlertCircle className="h-5 w-5" />
              <AlertTitle className="font-semibold">Sign-in failed</AlertTitle>
              <AlertDescription>
                {error}
              </AlertDescription>
            </Alert>
          )}
          <div className="space-y-2">
            <Label htmlFor="email" className="text-sm font-medium">Email Address</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              placeholder="admin@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading}
              className="py-3 text-base"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative"><Input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={isLoading}
              className="py-3 pr-12 text-base"
            />
              <Button variant="ghost" size="icon" type="button" className="absolute right-1 top-1/2 -translate-y-1/2" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(value => !value)}>
                {showPassword ? <EyeOff /> : <Eye />}
              </Button>
            </div>
          </div>
          <Button type="submit" className="w-full py-3 text-base font-semibold" disabled={isLoading || Boolean(loggedInUser)} size="lg">
            {isLoading || loggedInUser ? (
              <><Loader2 className="mr-2 size-4 animate-spin" /> Signing in…</>
            ) : (
              <>
                <LogIn className="mr-2 h-5 w-5" /> Secure Login
              </>
            )}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="flex-col gap-4 pb-8 pt-2">
        <div className="w-full h-px bg-border mb-2" />
        <div className="flex flex-col gap-3 w-full">
          <Button variant="outline" asChild className="w-full">
            <Link href="/public">
              <Eye className="mr-2 h-4 w-4" />
              View Public Sheets
            </Link>
          </Button>
          <div className="text-center space-y-1">
            <p className="text-sm text-muted-foreground">
              No admin account? <span className="font-medium text-foreground">Contact Support</span>
            </p>
            <p className="text-xs text-muted-foreground px-4">
              Reach out to <a href="mailto:baraa.elmallah@gmail.com" className="underline hover:text-primary transition-colors">baraa.elmallah@gmail.com</a> for access.
            </p>
          </div>
        </div>
      </CardFooter>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <LoginPageInternal />
    </Suspense>
  );
}
