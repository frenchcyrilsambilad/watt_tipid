"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormInput } from "@/shared/ui/FormInput";
import { SettingToggle } from "./SettingToggle";
import { SystemSettings, SystemSettingsUpdate } from "../types/system.types";

type Section = "general" | "security";

const SECTION_FIELDS: Record<Section, (keyof SystemSettingsUpdate)[]> = {
  general: ["registration_open", "ai_features_enabled", "maintenance_mode", "maintenance_message"],
  security: ["login_lockout_enabled", "login_max_attempts", "login_lockout_minutes"],
};

interface SystemSettingsFormProps {
  section: Section;
  settings: SystemSettings;
  isSaving: boolean;
  onSave: (changes: SystemSettingsUpdate) => void;
}

export function SystemSettingsForm({
  section,
  settings,
  isSaving,
  onSave,
}: Readonly<SystemSettingsFormProps>) {
  const [draft, setDraft] = useState<SystemSettings>(settings);
  const set = <K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const changes = Object.fromEntries(
    SECTION_FIELDS[section]
      .filter((key) => draft[key] !== settings[key])
      .map((key) => [key, draft[key]]),
  ) as SystemSettingsUpdate;
  const isDirty = Object.keys(changes).length > 0;

  const errors = {
    message:
      draft.maintenance_message.trim().length === 0
        ? "Write the message households will see"
        : draft.maintenance_message.length > 300
          ? "Keep the message to 300 characters or fewer"
          : undefined,
    attempts:
      !Number.isInteger(draft.login_max_attempts) ||
      draft.login_max_attempts < 3 ||
      draft.login_max_attempts > 20
        ? "Choose 3 to 20 attempts"
        : undefined,
    minutes:
      !Number.isInteger(draft.login_lockout_minutes) ||
      draft.login_lockout_minutes < 1 ||
      draft.login_lockout_minutes > 1440
        ? "Choose 1 to 1,440 minutes"
        : undefined,
  };
  const relevantErrors =
    section === "general" ? [errors.message] : [errors.attempts, errors.minutes];
  const hasErrors = relevantErrors.some(Boolean);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (isDirty && !hasErrors) onSave(changes);
      }}
      className="rounded-2xl border border-border bg-card px-5 shadow-xs"
    >
      <div className="divide-y divide-border/60">
        {section === "general" ? (
          <>
            <SettingToggle
              id="setting-registration"
              label="Allow new sign-ups"
              description="When off, the sign-up form is closed and new Google accounts can't be created. Existing households can still sign in."
              checked={draft.registration_open}
              disabled={isSaving}
              onChange={(v) => set("registration_open", v)}
            />
            <SettingToggle
              id="setting-ai"
              label="AI features"
              description="WattBot chat and AI saving-tip analysis. Turn off if the Gemini quota runs out or the AI misbehaves."
              checked={draft.ai_features_enabled}
              disabled={isSaving}
              onChange={(v) => set("ai_features_enabled", v)}
            />
            <SettingToggle
              id="setting-maintenance"
              label="Maintenance mode"
              description="Households see the message below instead of the app. Admins keep full access."
              checked={draft.maintenance_mode}
              disabled={isSaving}
              onChange={(v) => set("maintenance_mode", v)}
            />
            <div className="space-y-2 py-4">
              <Label htmlFor="setting-maintenance-message">Maintenance message</Label>
              <Textarea
                id="setting-maintenance-message"
                rows={3}
                value={draft.maintenance_message}
                disabled={isSaving}
                onChange={(e) => set("maintenance_message", e.target.value)}
                className="rounded-md border-primary/20"
              />
              {errors.message && <p className="text-xs text-red-500">{errors.message}</p>}
            </div>
          </>
        ) : (
          <>
            <SettingToggle
              id="setting-lockout"
              label="Lock sign-in after failed attempts"
              description="Stops password guessing. A locked email can try again after the lock time; other accounts aren't affected."
              checked={draft.login_lockout_enabled}
              disabled={isSaving}
              onChange={(v) => set("login_lockout_enabled", v)}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4">
              <FormInput
                id="setting-attempts"
                type="number"
                min={3}
                max={20}
                label="Failed attempts before locking"
                value={Number.isNaN(draft.login_max_attempts) ? "" : draft.login_max_attempts}
                disabled={isSaving || !draft.login_lockout_enabled}
                error={errors.attempts}
                onChange={(e) => set("login_max_attempts", e.target.valueAsNumber)}
              />
              <FormInput
                id="setting-minutes"
                type="number"
                min={1}
                max={1440}
                label="Lock time (minutes)"
                value={Number.isNaN(draft.login_lockout_minutes) ? "" : draft.login_lockout_minutes}
                disabled={isSaving || !draft.login_lockout_enabled}
                error={errors.minutes}
                onChange={(e) => set("login_lockout_minutes", e.target.valueAsNumber)}
              />
            </div>
          </>
        )}
      </div>
      <div className="flex items-center justify-end gap-3 border-t border-border/60 py-4">
        {isDirty && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => setDraft(settings)}
            disabled={isSaving}
            className="rounded-xl"
          >
            Discard changes
          </Button>
        )}
        <Button type="submit" disabled={!isDirty || hasErrors || isSaving} className="rounded-xl font-semibold">
          {isSaving ? "Saving..." : "Save settings"}
        </Button>
      </div>
    </form>
  );
}
