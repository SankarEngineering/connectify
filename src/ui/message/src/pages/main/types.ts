import type { ReactNode } from "react";

export type NavItemId = "chat" | "settings" | "profile" | "logout";

export interface NavItem {
  id: NavItemId;
  label: string;
  icon: ReactNode;
}

export interface Channel {
  id: string;
  name: string;
  type: "text" | "voice";
  unread?: number;
}

export interface DirectMessage {
  id: string;
  name: string;
  avatar?: string;
  status: "online" | "offline" | "away" | "dnd";
  lastMessage?: string;
}

