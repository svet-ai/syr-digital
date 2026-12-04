import { Bot, Box, Car, Droplets, FileText, LayoutDashboard, Map, Presentation, Zap, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Басты бет", icon: LayoutDashboard },
  { href: "/map", label: "Интерактивті карта", icon: Map },
  { href: "/transport", label: "Көлік жүйесі", icon: Car },
  { href: "/water", label: "Су жүйесі", icon: Droplets },
  { href: "/energy", label: "Энергия", icon: Zap },
  { href: "/scenarios", label: "AI сценарийлері", icon: Bot },
  { href: "/reports", label: "Есептер", icon: FileText },
  { href: "/city-3d", label: "3D модель", icon: Box },
  { href: "/presentation", label: "Презентация", icon: Presentation },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
