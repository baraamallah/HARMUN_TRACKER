'use client';

import type * as React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { ProfileDetailItem, ProfileTimestampItem } from './profile-helpers';

export function ProfileLoadingSkeleton({ secondaryCard = false }: { secondaryCard?: boolean }) {
  return (
    <div className="container mx-auto p-4 md:p-8 animate-pulse">
      <Skeleton className="h-8 w-32 mb-2" />
      <Skeleton className="h-6 w-48 mb-6" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-6">
          <Skeleton className="h-40 w-full rounded-lg" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
        <div className="md:col-span-2 space-y-6">
          <Skeleton className="h-32 w-full rounded-lg" />
          {secondaryCard && <Skeleton className="h-32 w-full rounded-lg" />}
        </div>
      </div>
    </div>
  );
}

export function ProfileNotFound({
  icon: Icon,
  title,
  description,
  backHref,
  backLabel,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  backHref: string;
  backLabel: string;
}) {
  return (
    <div className="container mx-auto p-4 md:p-8 text-center">
      <Icon className="h-32 w-32 mx-auto text-muted-foreground mb-4" data-ai-hint="error user" />
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="text-muted-foreground mb-6">{description}</p>
      <Button asChild variant="outline">
        <Link href={backHref}>
          <span>
            <ArrowLeft className="mr-2 h-4 w-4" /> {backLabel}
          </span>
        </Link>
      </Button>
    </div>
  );
}

export function ProfileSummaryCard({
  sectionLabelledBy,
  headingId,
  name,
  imageUrl,
  badge,
  details,
  timestamps,
  footer,
}: {
  sectionLabelledBy: string;
  headingId: string;
  name: string;
  imageUrl?: string;
  badge: React.ReactNode;
  details: ProfileDetailItem[];
  timestamps: ProfileTimestampItem[];
  footer: React.ReactNode;
}) {
  return (
    <section aria-labelledby={sectionLabelledBy} className="lg:col-span-1 space-y-6">
      <Card className="shadow-sm data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
        <CardHeader className="items-center text-center p-6">
          <Avatar className="h-32 w-32 border-4 border-primary mb-4 ring-2 ring-primary/30 ring-offset-2 ring-offset-background">
            <AvatarImage src={imageUrl} alt={`${name}'s avatar`} data-ai-hint="person avatar large" />
            <AvatarFallback className="text-4xl">{name.substring(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <h1 id={headingId} className="break-words text-3xl font-semibold">
            {name}
          </h1>
          <div className="mt-2">{badge}</div>
        </CardHeader>
        <CardContent className="text-sm space-y-3 px-6 pb-6">
          {details.map((item) => {
            const ItemIcon = item.icon;
            return (
              <div key={item.label} className="flex flex-wrap justify-between items-center gap-x-3 gap-y-1">
                <span className="font-medium text-muted-foreground flex items-center">
                  <ItemIcon className="mr-2 h-4 w-4 text-primary/70" />
                  {item.label}:
                </span>
                <span className={cn('text-right', item.valueClassName)}>{item.value}</span>
              </div>
            );
          })}
          {timestamps.map((item) => (
            <div
              key={item.label}
              className={cn(
                'flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs',
                item.highlight && 'text-green-600 dark:text-green-400',
              )}
            >
              <span className={cn('font-medium', !item.highlight && 'text-muted-foreground')}>{item.label}:</span>
              <span className="text-right">{item.value}</span>
            </div>
          ))}
        </CardContent>
        {footer}
      </Card>
    </section>
  );
}

export function ProfileTextCard({
  headingId,
  title,
  description,
  icon: Icon,
  content,
  emptyMessage,
}: {
  headingId: string;
  title: string;
  description: string;
  icon: React.ElementType;
  content?: string;
  emptyMessage: string;
}) {
  return (
    <Card className="shadow-sm data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
      <CardHeader>
        <CardTitle id={headingId} className="flex items-center text-xl">
          <Icon className="mr-3 h-6 w-6 text-primary" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {content ? (
          <p className="text-sm whitespace-pre-wrap p-3 bg-muted/50 rounded-md min-h-[80px]">{content}</p>
        ) : (
          <p className="text-sm text-muted-foreground italic p-3 bg-muted/50 rounded-md min-h-[80px]">{emptyMessage}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function ProfilePageFrame({
  backHref,
  backLabel,
  leftColumn,
  rightSectionLabelledBy,
  rightColumn,
  dialog,
}: {
  backHref: string;
  backLabel: string;
  leftColumn: React.ReactNode;
  rightSectionLabelledBy: string;
  rightColumn: React.ReactNode;
  dialog: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-5xl">
      <Button asChild variant="outline" className="mb-6 hover:bg-accent transition-colors">
        <Link href={backHref}>
          <span>
            <ArrowLeft className="mr-2 h-4 w-4" /> {backLabel}
          </span>
        </Link>
      </Button>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        {leftColumn}
        <section aria-labelledby={rightSectionLabelledBy} className="lg:col-span-2 space-y-6">
          {rightColumn}
        </section>
      </div>
      {dialog}
    </div>
  );
}
