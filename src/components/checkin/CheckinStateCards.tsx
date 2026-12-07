'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Loader2,
  XCircle,
  AlertTriangle,
  Home,
  RefreshCw,
  UserSearch,
  AlertCircle,
  LogIn,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/shared/Logo';
import { cn } from '@/lib/utils';
import { OWNER_CONTACT_INFO } from './checkin-config';

function CheckinCardContainer({
  borderClassName,
  shadowClassName = 'shadow-sm',
  children,
}: {
  borderClassName: string;
  shadowClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center bg-transparent py-6">
      <Card className={cn('w-full max-w-md border-t-4', shadowClassName, borderClassName)}>
        {children}
      </Card>
    </div>
  );
}

export function CheckinLoadingCard({
  message,
  recordId,
  borderClassName = 'border-primary',
  shadowClassName = 'shadow-xl',
  dashboardHref,
  dashboardLabel,
}: {
  message: string;
  recordId?: string | null;
  borderClassName?: string;
  shadowClassName?: string;
  dashboardHref?: string;
  dashboardLabel?: string;
}) {
  return (
    <CheckinCardContainer borderClassName={borderClassName} shadowClassName={shadowClassName}>
      <CardHeader className="text-center pt-8">
        <div className="mb-4">
          <Logo size="lg" />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col items-center space-y-6 text-center py-10">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
        <p className="text-xl text-muted-foreground">{message}</p>
        {recordId ? <p className="text-sm text-muted-foreground">ID: {recordId}</p> : null}
      </CardContent>
      {dashboardHref && dashboardLabel ? (
        <CardFooter className="flex-col gap-3 pb-8">
          <Button asChild className="w-full" variant="outline" disabled>
            <Link href={dashboardHref}>
              <span>
                <Home className="mr-2 h-4 w-4" />
                {dashboardLabel}
              </span>
            </Link>
          </Button>
        </CardFooter>
      ) : null}
    </CheckinCardContainer>
  );
}

export function CheckinAuthRequiredCard({
  description,
  bodyText,
  redirectPath,
}: {
  description: string;
  bodyText: string;
  redirectPath: string;
}) {
  return (
    <CheckinCardContainer borderClassName="border-yellow-500">
      <CardHeader className="text-center pt-8">
        <div className="mb-6 flex justify-center">
          <Logo size="lg" />
        </div>
        <CardTitle className="text-3xl font-bold tracking-tight">Authentication Required</CardTitle>
        <CardDescription className="text-md text-muted-foreground">{description}</CardDescription>
      </CardHeader>
      <CardContent className="px-6 py-8">
        <AlertCircle className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
        <p className="text-center text-muted-foreground mb-6">{bodyText}</p>
        <Button asChild className="w-full" size="lg">
          <Link href={`/auth/login?redirect=${encodeURIComponent(redirectPath)}`}>
            <span>
              <LogIn className="mr-2 h-4 w-4" /> Login to Continue
            </span>
          </Link>
        </Button>
      </CardContent>
      <CardFooter className="flex-col gap-3 pb-8">
        <Button asChild className="w-full" variant="outline">
          <Link href="/">
            <span>
              <Home className="mr-2 h-4 w-4" />
              Go to Dashboard
            </span>
          </Link>
        </Button>
      </CardFooter>
    </CheckinCardContainer>
  );
}

export function CheckinManualLookupCard({
  title,
  description,
  inputId,
  inputLabel,
  inputPlaceholder,
  buttonLabel,
  helperText,
  dashboardHref,
  dashboardLabel,
  value,
  isLoading,
  onChange,
  onLookup,
}: {
  title: string;
  description: string;
  inputId: string;
  inputLabel: string;
  inputPlaceholder: string;
  buttonLabel: string;
  helperText: string;
  dashboardHref: string;
  dashboardLabel: string;
  value: string;
  isLoading: boolean;
  onChange: (value: string) => void;
  onLookup: () => void;
}) {
  return (
    <CheckinCardContainer borderClassName="border-primary" shadowClassName="shadow-xl">
      <CardHeader className="text-center pt-8">
        <div className="mb-6 flex justify-center">
          <Logo size="lg" />
        </div>
        <CardTitle className="text-3xl font-bold tracking-tight">{title}</CardTitle>
        <CardDescription className="text-md text-muted-foreground">{description}</CardDescription>
      </CardHeader>
      <CardContent className="px-6 py-8 space-y-6">
        <div className="space-y-2">
          <Label htmlFor={inputId}>{inputLabel}</Label>
          <Input
            id={inputId}
            placeholder={inputPlaceholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={isLoading}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !isLoading) onLookup();
            }}
          />
        </div>
        <Button
          onClick={onLookup}
          className="w-full py-3 text-base"
          disabled={isLoading || !value.trim()}
        >
          {isLoading ? (
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          ) : (
            <UserSearch className="mr-2 h-5 w-5" />
          )}
          {buttonLabel}
        </Button>
      </CardContent>
      <CardFooter className="flex-col items-center gap-3 pb-8 text-sm">
        <p className="text-muted-foreground">{helperText}</p>
        <Button asChild className="w-full mt-2" variant="outline">
          <Link href={dashboardHref}>
            <span>
              <Home className="mr-2 h-4 w-4" /> {dashboardLabel}
            </span>
          </Link>
        </Button>
      </CardFooter>
    </CheckinCardContainer>
  );
}

export function CheckinErrorCard({
  errorMessage,
  recordId,
  disabled,
  dashboardHref,
  dashboardLabel,
  onRetry,
  onManualLookup,
}: {
  errorMessage: string;
  recordId: string | null;
  disabled: boolean;
  dashboardHref: string;
  dashboardLabel: string;
  onRetry: () => void;
  onManualLookup: () => void;
}) {
  return (
    <CheckinCardContainer borderClassName="border-destructive">
      <CardHeader className="text-center pt-8">
        <div className="mb-4">
          <Logo size="lg" />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col items-center space-y-6 text-center py-10">
        <XCircle className="h-16 w-16 text-destructive" />
        <p className="text-xl font-semibold text-destructive">Error</p>
        <p className="text-md text-muted-foreground">{errorMessage}</p>
        {recordId ? <p className="text-sm text-muted-foreground">Attempted ID: {recordId}</p> : null}
        <p className="text-xs text-muted-foreground mt-2">{OWNER_CONTACT_INFO}</p>
        <div className="flex flex-col gap-2 w-full mt-4">
          <Button variant="outline" onClick={onRetry} disabled={disabled}>
            <RefreshCw className="mr-2 h-4 w-4" /> Retry Lookup for ID: {recordId}
          </Button>
          <Button variant="secondary" onClick={onManualLookup}>
            <UserSearch className="mr-2 h-4 w-4" /> Try Manual Lookup
          </Button>
        </div>
      </CardContent>
      <CardFooter className="flex-col gap-3 pb-8 pt-4 border-t">
        <Button asChild className="w-full" variant="outline">
          <Link href={dashboardHref}>
            <span>
              <Home className="mr-2 h-4 w-4" />
              {dashboardLabel}
            </span>
          </Link>
        </Button>
      </CardFooter>
    </CheckinCardContainer>
  );
}

export function CheckinUnexpectedStateCard({
  entityLabel,
  recordId,
}: {
  entityLabel: string;
  recordId: string | null;
}) {
  return (
    <CheckinCardContainer borderClassName="border-yellow-500">
      <CardHeader className="text-center pt-8">
        <div className="mb-4">
          <Logo size="lg" />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col items-center space-y-6 text-center py-10">
        <AlertTriangle className="h-16 w-16 text-yellow-500" />
        <p className="text-xl text-muted-foreground">
          Unexpected state. {entityLabel} data missing for ID: {recordId}.
        </p>
        <p className="text-xs text-muted-foreground mt-2">{OWNER_CONTACT_INFO}</p>
      </CardContent>
    </CheckinCardContainer>
  );
}
