import { useState } from "react";
import { PanelCard } from "@/components/common/PanelCard";
import { Switch } from "@/components/ui/switch";
import { runAction } from "@/lib/run-action";
import type { User } from "@/types";
import { updateSettings, type PrivacySettings } from "../api";
import { useAuth } from "../AuthProvider";

const SETTINGS: { key: keyof PrivacySettings; label: string; description: string }[] = [
  {
    key: "hide_from_leaderboard",
    label: "Sembunyikan saya dari leaderboard",
    description: "Anda tidak muncul di peringkat donatur. Donasi Anda tetap tercatat.",
  },
  {
    key: "hide_name",
    label: "Sembunyikan nama saya",
    description:
      "Nama Anda tampil sebagai Hamba Allah di semua donasi, termasuk yang sudah lewat, dan di leaderboard. Admin tetap bisa melihatnya.",
  },
  {
    key: "hide_tier",
    label: "Sembunyikan Tier",
    description: "Sembunyikan badge tier donatur dari tampilan publik.",
  },
];

/** Tiap sakelar langsung tersimpan saat diubah. */
export function PrivacySettingsPanel({ user }: { user: User }) {
  const { updateUser } = useAuth();
  const [saving, setSaving] = useState(false);

  async function save(key: keyof PrivacySettings, checked: boolean) {
    setSaving(true);
    await runAction(async () => {
      const result = await updateSettings({ [key]: checked });
      updateUser(result.user);
      return result;
    }, "Gagal menyimpan pengaturan. Silakan coba lagi.");
    setSaving(false);
  }

  return (
    <PanelCard title="Pengaturan" className="mt-6">
      <ul className="space-y-4">
        {SETTINGS.map(({ key, label, description }) => (
          <li
            key={key}
            className="flex items-center justify-between gap-4 rounded-base border-2 border-border bg-secondary-background p-4"
          >
            <div className="min-w-0">
              <label htmlFor={key} className="cursor-pointer font-heading">
                {label}
              </label>
              <p id={`${key}-description`} className="mt-1 text-sm">
                {description}
              </p>
            </div>
            <Switch
              id={key}
              aria-describedby={`${key}-description`}
              checked={user[key]}
              disabled={saving}
              onCheckedChange={(checked) => save(key, checked)}
            />
          </li>
        ))}
      </ul>
    </PanelCard>
  );
}
