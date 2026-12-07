'use client';

import Link from 'next/link';
import { Loader2, TriangleAlert, Home, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function QrAuthLoadingView() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-muted p-6">
      <Card className="w-full max-w-md shadow-2xl border-t-4 border-primary">
        <CardHeader className="text-center py-8">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Loader2 className="h-10 w-10 animate-spin" />
          </div>
          <CardTitle className="text-3xl font-bold tracking-tight">QR Code Management</CardTitle>
          <CardDescription className="text-lg mt-2 text-muted-foreground">
            Verifying access...
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-6">
          <Skeleton className="h-12 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

export function QrAccessDeniedView({
  userEmail,
  isSignedIn,
  onLogout,
}: {
  userEmail?: string | null;
  isSignedIn: boolean;
  onLogout: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center bg-card p-6 text-center">
      <Card className="w-full max-w-lg shadow-2xl border-t-4 border-destructive">
        <CardHeader className="py-8">
          <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <TriangleAlert size={60} />
          </div>
          <CardTitle className="text-4xl font-bold text-destructive">Access Denied</CardTitle>
          <CardDescription className="text-xl mt-3 text-muted-foreground">
            You do not have permission to access this page. Administrator or Owner access is
            required.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          {isSignedIn ? (
            <Button onClick={onLogout} variant="outline" size="lg" className="w-full text-lg py-3">
              <LogOut className="mr-2 h-5 w-5" /> Logout ({userEmail || 'User'})
            </Button>
          ) : (
            <p className="text-md text-muted-foreground mt-4">
              Please{' '}
              <Link href="/auth/login" className="font-semibold text-primary hover:underline">
                log in
              </Link>{' '}
              with an authorized account.
            </p>
          )}
        </CardContent>
        <CardFooter className="flex-col gap-4 p-6 pt-2">
          <Button asChild variant="outline" className="w-full text-md py-3">
            <Link href="/">
              <span>
                <Home className="mr-2 h-5 w-5" /> Go to Main Dashboard
              </span>
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
