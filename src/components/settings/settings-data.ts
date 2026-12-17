import type { ComponentType } from "react";
import {
  Archive,
  AtSign,
  Bell,
  Bot,
  Code2,
  CreditCard,
  Gauge,
  HardDrive,
  HeartHandshake,
  KeyRound,
  Keyboard,
  Mic,
  Settings,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  User,
  UserCheck,
  Users
} from "lucide-react";

export type SettingsSectionId =
  | "Profile"
  | "Security and login"
  | "Account"
  | "Parental controls"
  | "Trusted contact"
  | "Safety & wellbeing"
  | "Usage"
  | "Billing"
  | "General"
  | "Appearance"
  | "Notifications"
  | "Voice"
  | "Personalization"
  | "Pets"
  | "Keyboard"
  | "Archived chats"
  | "KOLLITE storage"
  | "Data controls"
  | "Plugins"
  | "Passwords"
  | "Code Review";

export interface SettingsItemMeta {
  id: SettingsSectionId;
  label: string;
  subtitle: string;
  icon: ComponentType<{ className?: string }>;
}

export interface SettingsCategoryMeta {
  title: string;
  items: SettingsItemMeta[];
}

export const PROFILE_SETTING_ITEM: SettingsItemMeta = {
  id: "Profile",
  label: "User profile",
  subtitle: "Photo, display name, username, and KOLLITE ID",
  icon: User
};

export const SETTINGS_CATEGORIES: SettingsCategoryMeta[] = [
  {
    title: "Account",
    items: [
      {
        id: "Security and login",
        label: "Security and login",
        subtitle: "Verification status, Google sign-in, and active sessions",
        icon: Users
      },
      {
        id: "Account",
        label: "Account",
        subtitle: "Identity, connected providers, and account lifecycle",
        icon: User
      },
      {
        id: "Parental controls",
        label: "Parental controls",
        subtitle: "Family safeguards, content filters, and daily limits",
        icon: Shield
      },
      {
        id: "Trusted contact",
        label: "Trusted contact",
        subtitle: "Recovery contact status and pending invitations",
        icon: UserCheck
      },
      {
        id: "Safety & wellbeing",
        label: "Safety & wellbeing",
        subtitle: "Approval guardrails and mindful usage reminders",
        icon: HeartHandshake
      },
      {
        id: "Usage",
        label: "Usage",
        subtitle: "AI activity, task execution, and plan limits",
        icon: Gauge
      },
      {
        id: "Billing",
        label: "Billing",
        subtitle: "Current plan, payment methods, and upgrade options",
        icon: CreditCard
      }
    ]
  },
  {
    title: "App",
    items: [
      {
        id: "General",
        label: "General",
        subtitle: "Language, timezone, streaming, and accessibility",
        icon: Settings
      },
      {
        id: "Appearance",
        label: "Appearance",
        subtitle: "Light, Dark, System themes and Beans & Spirit colors",
        icon: Sun
      },
      {
        id: "Notifications",
        label: "Notifications",
        subtitle: "Email, in-app, Bean completion, and approval alerts",
        icon: Bell
      },
      {
        id: "Voice",
        label: "Voice",
        subtitle: "Voice selection, dictation, and spoken reply behavior",
        icon: Mic
      },
      {
        id: "Personalization",
        label: "Personalization",
        subtitle: "Custom instructions, memory, and response style",
        icon: SlidersHorizontal
      },
      {
        id: "Pets",
        label: "Pets",
        subtitle: "Beans & Spirit visibility, behavior, and color variants",
        icon: Bot
      },
      {
        id: "Keyboard",
        label: "Keyboard",
        subtitle: "Workspace shortcuts and navigation bindings",
        icon: Keyboard
      }
    ]
  },
  {
    title: "Data & Privacy",
    items: [
      {
        id: "Archived chats",
        label: "Archived chats",
        subtitle: "Search, restore, or delete archived conversations",
        icon: Archive
      },
      {
        id: "KOLLITE storage",
        label: "KOLLITE storage",
        subtitle: "Uploaded documents, memory footprint, and file management",
        icon: HardDrive
      },
      {
        id: "Data controls",
        label: "Data controls",
        subtitle: "Conversation retention, export, and privacy safeguards",
        icon: ShieldCheck
      }
    ]
  },
  {
    title: "Integrations",
    items: [
      {
        id: "Plugins",
        label: "Plugins",
        subtitle: "Connected workspace tools and permission scopes",
        icon: AtSign
      },
      {
        id: "Passwords",
        label: "Passwords",
        subtitle: "Credential vault policies and access controls",
        icon: KeyRound
      }
    ]
  },
  {
    title: "Coding",
    items: [
      {
        id: "Code Review",
        label: "Code Review",
        subtitle: "Automated diff checks, Studio rules, and review scope",
        icon: Code2
      }
    ]
  }
];

export const ALL_SETTING_ITEMS: SettingsItemMeta[] = [
  PROFILE_SETTING_ITEM,
  ...SETTINGS_CATEGORIES.flatMap((c) => c.items)
];

export function findSettingMeta(id: string | null | undefined): SettingsItemMeta | undefined {
  if (!id) return undefined;
  return ALL_SETTING_ITEMS.find((item) => item.id.toLowerCase() === id.toLowerCase());
}
