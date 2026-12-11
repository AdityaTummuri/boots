'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CheckCircle2,
  LayoutDashboard,
  Lightbulb,
  ListTodo,
  Smartphone,
} from 'lucide-react';
import { useStudentData } from '@/lib/storage/data-store';

const MOBILE_NAV_ITEMS = [
  { href: '/', label: 'Today', icon: LayoutDashboard },
  { href: '/ideas', label: 'Ideas', icon: Lightbulb },
  { href: '/attendance', label: 'Attendance', icon: CheckCircle2 },
  { href: '/tasks', label: 'Tasks', icon: ListTodo },
  { href: '/widgets', label: 'Widgets', icon: Smartphone },
];

export function BottomNav() {
  const pathname = usePathname();
  const { todayOccurrences } = useStudentData();

  const pendingCount = todayOccurrences.filter((o) => o.status === 'PENDING').length;

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-hairline)] px-2 py-1">
      <div className="flex items-center justify-around">
        {MOBILE_NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          const isHome = item.href === '/';

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1.5 px-2.5 relative transition-colors ${
                isActive
                  ? 'text-[var(--accent-primary)] font-semibold'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {isHome && pendingCount > 0 && (
                  <span className="absolute -top-1 -right-2 bg-[var(--accent-amber)] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {pendingCount}
                  </span>
                )}
              </div>
              <span className="text-[11px] mt-1 tracking-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
