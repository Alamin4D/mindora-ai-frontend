"use client";

import * as React from "react";
import { AlertTriangle, FlaskConical, Inbox, RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import { env } from "@/lib/env";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  actions,
  badge,
  className,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {title}
          </h1>
          {badge}
        </div>
        {description && (
          <p className="text-sm text-muted-foreground max-w-2xl">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function LoadingState({
  cards = 3,
  className,
}: {
  cards?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-6", className)} aria-busy="true" aria-label="Loading content">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }).map((_, i) => (
          <Card key={i} className="overflow-hidden">
            <CardContent className="p-6 space-y-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-3 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardContent className="p-6 space-y-3">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
        </CardContent>
      </Card>
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ElementType;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("border-dashed", className)}>
      <CardContent className="flex flex-col items-center justify-center py-14 px-6 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Icon className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold">{title}</h3>
        <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
          {description}
        </p>
        {action && <div className="mt-5">{action}</div>}
      </CardContent>
    </Card>
  );
}

export function ErrorState({
  error,
  onRetry,
  onLoadFixture,
  className,
}: {
  error: unknown;
  onRetry?: () => void;
  onLoadFixture?: () => void;
  className?: string;
}) {
  const isApiErr = error instanceof ApiError;
  const isNetwork = isApiErr && error.isNetworkError;
  const message =
    error instanceof Error
      ? error.message
      : "An unexpected error occurred while communicating with the backend.";

  return (
    <Card className={cn("border-destructive/30 bg-destructive/5", className)}>
      <CardContent className="flex flex-col items-center justify-center py-10 px-6 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
          {isNetwork ? (
            <WifiOff className="h-6 w-6" />
          ) : (
            <AlertTriangle className="h-6 w-6" />
          )}
        </div>
        <h3 className="text-base font-semibold">
          {isNetwork ? "Backend Connection Unavailable" : "Unable to Load Data"}
        </h3>
        <p className="mt-1.5 max-w-lg text-sm text-muted-foreground">
          {message}
        </p>
        {isNetwork && (
          <p className="mt-2 rounded-md bg-background/80 px-3 py-1 font-mono text-xs text-muted-foreground border">
            NEXT_PUBLIC_API_URL={env.apiUrl}
          </p>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {onRetry && (
            <Button onClick={onRetry} variant="default" size="sm">
              <RefreshCw className="h-4 w-4" />
              Retry Request
            </Button>
          )}
          {env.enableDevFixtures && onLoadFixture && (
            <Button onClick={onLoadFixture} variant="outline" size="sm">
              <FlaskConical className="h-4 w-4" />
              Load Dev Preview Fixture
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function DevFixtureBanner({ onClear }: { onClear?: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
      <div className="flex items-center gap-2">
        <FlaskConical className="h-4 w-4 shrink-0" />
        <span>
          <strong>Development Fixture Active:</strong> Displaying static UI preview
          data. This is not real backend or AI output.
        </span>
      </div>
      {onClear && (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={onClear}
        >
          Reconnect Backend
        </Button>
      )}
    </div>
  );
}
