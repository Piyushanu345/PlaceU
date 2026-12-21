import { Briefcase, CalendarCheck2, FileText, LayoutDashboard, MessagesSquare, Settings, Users } from "lucide-react";

export const NAV = [
  { href: "/dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { href: "/roadmap", label: "Roadmap", short: "Roadmap", icon: CalendarCheck2 },
  { href: "/resume", label: "Resume", short: "Resume", icon: FileText },
  { href: "/interviews", label: "Mock interviews", short: "Mocks", icon: MessagesSquare },
  { href: "/applications", label: "Applications", short: "Apps", icon: Briefcase },
  { href: "/community", label: "Community", short: "Community", icon: Users },
  { href: "/settings", label: "Settings", short: "Settings", icon: Settings },
] as const;

export const MOBILE_PRIMARY = ["/dashboard", "/roadmap", "/resume", "/interviews"];
