"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Bell, Check, CheckCheck, Loader2, LogOut, Shield, User as UserIcon, Zap } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import {
  DevFixtureBanner,
  EmptyState,
  ErrorState,
  PageHeader,
} from "@/components/shared/state-views";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { settingsApi } from "@/lib/api/endpoints";
import type {
  NotificationItem,
  NotificationPreferences,
  UsageSummary,
} from "@/lib/api/types";
import { DEV_FIXTURES } from "@/lib/fixtures/dev-fixtures";
import { formatNumber, formatRelativeTime } from "@/lib/utils";

const profileSchema = z.object({
  fullName: z.string().min(2, "Name is required"),
  roleTitle: z.string().min(2, "Role title is required"),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function SettingsPage() {
  const { user, refreshUser, logout } = useAuth();
  const [savedMsg, setSavedMsg] = React.useState<string | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [notifications, setNotifications] = React.useState<NotificationItem[]>([]);
  const [prefs, setPrefs] = React.useState<NotificationPreferences>({
    dailyBriefingEmail: true,
    taskReminders: true,
    careerAlerts: true,
    weeklyDigest: true,
    inAppSounds: false,
  });
  const [usage, setUsage] = React.useState<UsageSummary | null>(null);
  const [usingFixture, setUsingFixture] = React.useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName ?? "",
      roleTitle: user?.roleTitle ?? "",
    },
  });

  React.useEffect(() => {
    if (user) {
      reset({
        fullName: user.fullName,
        roleTitle: user.roleTitle ?? "",
      });
    }
  }, [user, reset]);

  const loadSettingsData = React.useCallback(async () => {
    setError(null);
    setUsingFixture(false);
    try {
      const [notifs, nPrefs, usageData] = await Promise.all([
        settingsApi.listNotifications(),
        settingsApi.getNotificationPreferences(),
        settingsApi.getUsage(),
      ]);
      setNotifications(notifs);
      setPrefs(nPrefs);
      setUsage(usageData);
    } catch (err) {
      setError(err);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      settingsApi.listNotifications(),
      settingsApi.getNotificationPreferences(),
      settingsApi.getUsage(),
    ])
      .then(([notifs, nPrefs, usageData]) => {
        if (active) {
          setNotifications(notifs);
          setPrefs(nPrefs);
          setUsage(usageData);
        }
      })
      .catch((err) => {
        if (active) setError(err);
      });
    return () => {
      active = false;
    };
  }, []);

  const onSaveProfile = async (values: ProfileFormValues) => {
    setSavedMsg(null);
    setError(null);
    try {
      await settingsApi.updateProfile(values);
      await refreshUser();
      setSavedMsg("Profile updated successfully.");
    } catch (err) {
      setError(err);
    }
  };

  const togglePref = async (key: keyof NotificationPreferences) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    try {
      await settingsApi.updateNotificationPreferences(next);
    } catch (err) {
      setError(err);
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      const updated = await settingsApi.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? updated : n)));
    } catch (err) {
      setError(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await settingsApi.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      setError(err);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile, Settings & Usage"
        description="Manage your account profile, notification preferences, and AI quota."
      />

      {usingFixture && (
        <DevFixtureBanner onClear={() => void loadSettingsData()} />
      )}

      {error != null && (
        <ErrorState
          error={error}
          onRetry={() => void loadSettingsData()}
          onLoadFixture={() => {
            setUsage(DEV_FIXTURES.usage);
            setUsingFixture(true);
            setError(null);
          }}
        />
      )}

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">
            <UserIcon className="h-4 w-4 mr-1.5" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="h-4 w-4 mr-1.5" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="usage">
            <Zap className="h-4 w-4 mr-1.5" />
            Usage & Plan
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card className="max-w-xl">
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>
                Update your display name and career role title.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSaveProfile)} className="space-y-4">
                {savedMsg && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                    <Check className="h-4 w-4" />
                    {savedMsg}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input id="fullName" {...register("fullName")} />
                  {errors.fullName && (
                    <p className="text-xs text-destructive">
                      {errors.fullName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="roleTitle">Role Title</Label>
                  <Input
                    id="roleTitle"
                    placeholder="e.g. Product Designer"
                    {...register("roleTitle")}
                  />
                  {errors.roleTitle && (
                    <p className="text-xs text-destructive">
                      {errors.roleTitle.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label>Email</Label>
                  <Input value={user?.email ?? "—"} disabled />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" variant="gradient" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save Changes
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void logout()}
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>
                Control when Mindora sends briefings and alerts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {(
                [
                  ["dailyBriefingEmail", "Daily AI Briefing Email"],
                  ["taskReminders", "Task & Deadline Reminders"],
                  ["careerAlerts", "Career Coach & Role Alerts"],
                  ["weeklyDigest", "Weekly Productivity Digest"],
                  ["inAppSounds", "In-App Subtle Sounds"],
                ] as const
              ).map(([key, label]) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-xl border border-border/70 px-4 py-3"
                >
                  <span className="text-sm font-medium">{label}</span>
                  <Switch
                    checked={prefs[key]}
                    onCheckedChange={() => void togglePref(key)}
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Notifications</CardTitle>
              {notifications.some((n) => !n.read) && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void handleMarkAllRead()}
                >
                  <CheckCheck className="h-4 w-4" />
                  Mark all read
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {notifications.length === 0 ? (
                <EmptyState
                  icon={Bell}
                  title="All caught up"
                  description="You have no unread notifications."
                />
              ) : (
                <div className="space-y-2.5">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-border/70 p-3.5"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">{n.title}</p>
                          {!n.read && <Badge variant="default">Unread</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {n.message}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-muted-foreground">
                          {formatRelativeTime(n.createdAt)}
                        </span>
                        {!n.read && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-xs"
                            onClick={() => void handleMarkRead(n.id)}
                          >
                            Mark read
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="usage">
          {!usage ? (
            <EmptyState
              icon={Shield}
              title="Usage metrics unavailable"
              description="Connect your Mindora backend to view live AI token and storage quotas."
            />
          ) : (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Current Plan: {usage.planName}</CardTitle>
                  <CardDescription>
                    Billing cycle ends {usage.billingCycleEnd}
                  </CardDescription>
                </div>
                <Badge variant="success">Active</Badge>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>AI Tokens Used</span>
                    <span className="font-medium">
                      {formatNumber(usage.aiTokensUsed)} /{" "}
                      {formatNumber(usage.aiTokensLimit)}
                    </span>
                  </div>
                  <Progress
                    value={Math.min(
                      100,
                      (usage.aiTokensUsed / Math.max(1, usage.aiTokensLimit)) *
                        100
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Documents Stored</span>
                    <span className="font-medium">
                      {usage.documentsStored} / {usage.documentsLimit}
                    </span>
                  </div>
                  <Progress
                    value={Math.min(
                      100,
                      (usage.documentsStored /
                        Math.max(1, usage.documentsLimit)) *
                        100
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Active Automations</span>
                    <span className="font-medium">
                      {usage.automationsActive} / {usage.automationsLimit}
                    </span>
                  </div>
                  <Progress
                    value={Math.min(
                      100,
                      (usage.automationsActive /
                        Math.max(1, usage.automationsLimit)) *
                        100
                    )}
                  />
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
