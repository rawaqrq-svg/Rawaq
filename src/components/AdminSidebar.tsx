'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logout } from '@/actions/auth';
import {
  BarChart3, Database, FileText, Gift, HardDriveDownload, Image as ImageIcon, LayoutDashboard, MapPin,
  MessageSquare, Package, Scale, ScrollText, ShoppingBag, Store, Truck, Users, Wallet, LayoutGrid,
  type LucideIcon,
} from 'lucide-react';
import { AdminNotificationsDropdown } from './AdminNotificationsDropdown';

const ICONS: Record<string, LucideIcon> = {
  '/admin/dashboard': LayoutDashboard,
  '/admin/orders': ShoppingBag,
  '/admin/products': Package,
  '/admin/categories': LayoutGrid,
  '/admin/profits': Wallet,
  '/admin/reconciliation': Scale,
  '/admin/settings': Truck,
  '/admin/deliveries': BarChart3,
  '/admin/suppliers': Store,
  '/admin/shipping-zones': MapPin,
  '/admin/rewards': Gift,
  '/admin/overview-db': Database,
  '/admin/backups': HardDriveDownload,
  '/admin/content': FileText,
  '/admin/media': ImageIcon,
  '/admin/message-templates': MessageSquare,
  '/admin/employees': Users,
  '/admin/logs': ScrollText,
};

interface AdminSidebarProps {
  employeeName: string;
  roleName?: string;
}

export function AdminSidebar({ employeeName, roleName = 'ADMIN' }: AdminSidebarProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [permissions, setPermissions] = useState<string[] | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/permissions', { cache: 'no-store' })
      .then((response) => response.ok ? response.json() : [])
      .then((value: unknown) => {
        if (active) setPermissions(Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []);
      })
      .catch(() => { if (active) setPermissions([]); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    try {
      setIsOpen(sessionStorage.getItem('rawaq-admin-sidebar-open') === 'true');
      setIsCollapsed(sessionStorage.getItem('rawaq-admin-sidebar-collapsed') === 'true');
    } catch {
      // Keep the default expanded navigation when browser storage is unavailable.
    }
  }, []);

  const setSidebarOpen = (open: boolean) => {
    setIsOpen(open);
    try { sessionStorage.setItem('rawaq-admin-sidebar-open', String(open)); } catch { /* ignore unavailable storage */ }
  };

  const setSidebarCollapsed = (collapsed: boolean) => {
    setIsCollapsed(collapsed);
    try { sessionStorage.setItem('rawaq-admin-sidebar-collapsed', String(collapsed)); } catch { /* ignore unavailable storage */ }
  };

    const allLinks = [
      { href: '/admin/dashboard', label: 'لوحة الأعمال', permission: 'section:dashboard' },
      { href: '/admin/orders', label: 'إدارة الطلبات', permission: 'section:orders' },
      { href: '/admin/products', label: 'المنتجات والأسعار', permission: 'section:products' },
      { href: '/admin/categories', label: 'المجموعات', permission: 'section:products' },
      { href: '/admin/profits', label: 'الأرباح والمستحقات', permission: 'section:financials' },
      { href: '/admin/reconciliation', label: 'التسويات', permission: 'section:financials' },
      { href: '/admin/settings', label: 'طلبيات التوصيل', permission: 'section:delivery' },
      { href: '/admin/deliveries', label: 'إدارة التوصيلات', permission: 'section:delivery' },
      { href: '/admin/suppliers', label: 'الموردون والمحلات', permission: 'section:suppliers' },
      { href: '/admin/shipping-zones', label: 'مناطق الشحن', permission: 'section:settings' },
      { href: '/admin/rewards', label: 'مكافآت العملاء', permission: 'section:settings' },
      { href: '/admin/overview-db', label: 'إعدادات النظام', permission: 'section:settings' },
      { href: '/admin/backups', label: 'النسخ الاحتياطي', permission: 'superadmin' },
      { href: '/admin/content', label: 'المحتوى والمدونة', permission: 'section:content' },
      { href: '/admin/media', label: 'الوسائط', permission: 'section:content' },
      { href: '/admin/message-templates', label: 'قوالب الرسائل', permission: 'section:content' },
      { href: '/admin/employees', label: 'الموظفون والصلاحيات', permission: 'superadmin' },
      { href: '/admin/logs', label: 'سجلات النظام', permission: 'superadmin' },
    ];

  const normalizedRole = roleName.trim().toUpperCase().replace(/[_-]+/g, ' ');
  const isSuperAdmin = ['ADMIN', 'SUPER ADMIN', 'أدمن رئيسي', 'ادمن رئيسي'].includes(normalizedRole);
  const filteredLinks = !isSuperAdmin && permissions === null ? [] : allLinks.filter((link) =>
    link.permission === 'superadmin' ? isSuperAdmin : isSuperAdmin || permissions?.includes(link.permission)
  );

  return (
    <>
      {/* Mobile Top Header containing Hamburger Toggle */}
      <div className="no-print print:hidden md:hidden flex items-center justify-between bg-brand text-white px-4 py-3 sticky top-0 z-40 w-full shadow-md border-b border-brand-hover">
        <span className="font-heading font-bold text-xl text-bg">
          بُقجة
        </span>
        <button
          onClick={() => setSidebarOpen(!isOpen)}
          className="p-2 text-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent hover:text-accent"
          aria-label={isOpen ? 'إغلاق القائمة الجانبية' : 'فتح القائمة الجانبية'}
          aria-expanded={isOpen}
          aria-controls="admin-sidebar-navigation"
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            {isOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Backdrop for mobile view */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/60 z-40 transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Content container */}
      <aside
        id="admin-sidebar-navigation"
        className={`no-print print:hidden fixed md:sticky top-0 right-0 z-50 bg-brand text-white flex flex-col h-screen font-sans border-l border-brand-hover transition-all duration-300 transform md:transform-none ${
          isOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'
        } ${isCollapsed ? 'md:w-16' : 'md:w-64'} w-64`}
        dir="rtl"
      >
        {/* Desktop Toggle Button */}
        <button 
          onClick={() => setSidebarCollapsed(!isCollapsed)}
          className="hidden md:flex absolute -left-4 top-6 bg-accent text-ink p-1 rounded-full shadow-md hover:bg-accent-hover transition-colors z-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          aria-label={isCollapsed ? 'توسيع القائمة الجانبية' : 'طي القائمة الجانبية'}
          title={isCollapsed ? "توسيع" : "طي"}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {isCollapsed ? (
              <path d="m15 18-6-6 6-6"/>
            ) : (
              <path d="m9 18 6-6-6-6"/>
            )}
          </svg>
        </button>
        {/* Brand Header */}
        <div className={`p-4 border-b border-brand-hover flex flex-col items-center transition-all relative ${isCollapsed ? 'md:p-3 md:pb-4' : ''}`}>
          {/* Mobile Close Button */}
          <button 
            onClick={() => setSidebarOpen(false)}
            className="md:hidden absolute top-4 left-4 p-2 text-bg/70 hover:text-white rounded-full hover:bg-brand-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label="إغلاق القائمة الجانبية"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>

          <div className={`flex items-center gap-3 ${isCollapsed ? 'md:justify-center' : ''}`}>
            <img src="/brand/buqja-mark-linen.svg" alt="بُقجة" className={`shrink-0 object-contain ${isCollapsed ? 'h-9 w-9' : 'h-12 w-12'}`} />
            {!isCollapsed && (
              <div className="flex flex-col">
                <span className="font-heading text-2xl font-bold leading-tight text-bg">بُقجة</span>
                <span className="text-xs text-bg/70">لوحة الإدارة والتحكم</span>
              </div>
            )}
          </div>
        </div>

        {/* Employee Welcome & Log Out */}
        <div className={`p-4 border-b border-brand-hover text-xs text-bg/70 flex ${isCollapsed ? 'md:flex-col md:gap-2' : 'justify-between items-center'}`}>
          {!isCollapsed && <span className="truncate max-w-[120px]">مرحباً، {employeeName}</span>}
          <div className={`flex items-center ${isCollapsed ? 'flex-col gap-3' : 'gap-3'}`}>
            <AdminNotificationsDropdown />
            <form action={logout}>
              <button
                type="submit"
                className="text-accent hover:text-white underline font-bold"
                title="تسجيل الخروج"
              >
                {isCollapsed ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                ) : 'خروج'}
              </button>
            </form>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden p-3">
          {filteredLinks.map((link) => {
            const Icon = ICONS[link.href] ?? LayoutDashboard;
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-accent ${
                  active ? 'bg-bg font-bold text-brand shadow-sm' : 'font-medium text-bg/85 hover:bg-white/10 hover:text-white'
                } ${isCollapsed ? 'md:justify-center md:px-2' : ''}`}
                title={link.label}
              >
                <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
                {!isCollapsed && <span>{link.label}</span>}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
