'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { getUnreadNotifications, markNotificationAsRead, markAllNotificationsAsRead } from '@/actions/notifications';
import { Bell, ShoppingBag, X } from 'lucide-react';

// The sidebar remounts on every page, so remember what was already announced.
const ANNOUNCED_KEY = 'buqja-admin-announced-order';

function playChime() {
  try {
    const audio = new AudioContext();
    [880, 1320].forEach((frequency, i) => {
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0.15, audio.currentTime + i * 0.18);
      volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + i * 0.18 + 0.3);
      tone.connect(volume).connect(audio.destination);
      tone.start(audio.currentTime + i * 0.18);
      tone.stop(audio.currentTime + i * 0.18 + 0.3);
    });
    setTimeout(() => void audio.close(), 800);
  } catch {
    // Browsers block sound until the page has been clicked once.
  }
}

export function AdminNotificationsDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [newOrder, setNewOrder] = useState<any | null>(null);

  const announce = useCallback((list: any[]) => {
    const latest = list.find((n) => n.type === 'NEW_ORDER'); // newest first
    if (!latest) return;
    const createdAt = new Date(latest.createdAt).getTime();
    let announced = 0;
    try { announced = Number(sessionStorage.getItem(ANNOUNCED_KEY)) || 0; } catch { /* storage unavailable */ }
    if (createdAt <= announced) return;
    try { sessionStorage.setItem(ANNOUNCED_KEY, String(createdAt)); } catch { /* storage unavailable */ }

    setNewOrder(latest);
    playChime();
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('بُقجة: طلب جديد', { body: latest.message });
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    const res = await getUnreadNotifications();
    if (res.success && res.notifications) {
      setNotifications(res.notifications);
      setUnreadCount(res.notifications.length);
      announce(res.notifications);
    }
  }, [announce]);

  useEffect(() => {
    void fetchNotifications();
    const interval = setInterval(() => void fetchNotifications(), 15000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const handleMarkAsRead = async (id: string) => {
    await markNotificationAsRead(id);
    setNotifications(prev => prev.filter(n => n.id !== id));
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const handleMarkAllAsRead = async () => {
    await markAllNotificationsAsRead();
    setNotifications([]);
    setUnreadCount(0);
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          // Asking needs a click; it enables alerts while the tab is in the background.
          if ('Notification' in window && Notification.permission === 'default') void Notification.requestPermission();
        }}
        className="relative p-2 text-zinc-300 hover:text-white hover:bg-brand-hover rounded-full transition-colors"
        title="الإشعارات"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center w-4 h-4 text-[10px] font-bold text-white bg-red-500 rounded-full">
            {unreadCount}
          </span>
        )}
      </button>

      {newOrder && typeof document !== 'undefined' && createPortal(
        <div role="alert" dir="rtl" className="fixed bottom-4 left-4 z-[110] flex w-[min(92vw,22rem)] items-start gap-3 rounded-2xl border border-line bg-white p-4 text-ink shadow-2xl animate-in slide-in-from-bottom-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white">
            <ShoppingBag aria-hidden="true" className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-brand">وصل طلب جديد</p>
            <p className="mt-1 text-sm text-ink-muted">{newOrder.message}</p>
            {newOrder.link && (
              <Link
                href={newOrder.link}
                onClick={() => { setNewOrder(null); void handleMarkAsRead(newOrder.id); }}
                className="mt-3 inline-block rounded-full bg-brand px-4 py-1.5 text-xs font-bold text-white hover:bg-brand-hover"
              >
                عرض الطلب
              </Link>
            )}
          </div>
          <button type="button" onClick={() => setNewOrder(null)} aria-label="إغلاق التنبيه" className="text-ink-muted hover:text-ink">
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>,
        document.body
      )}

      {isOpen && typeof document !== 'undefined' && createPortal(
        <>
        <button aria-label="إغلاق الإشعارات" className="fixed inset-0 z-[90] cursor-default bg-black/30" onClick={() => setIsOpen(false)} />
        <section role="dialog" aria-modal="true" aria-label="الإشعارات" className="fixed left-1/2 top-1/2 z-[100] w-[min(92vw,36rem)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl border border-brand-hover bg-white shadow-2xl" dir="rtl">
          <div className="flex justify-between items-center px-4 py-3 border-b border-brand-hover bg-brand text-white">
            <h3 className="text-sm font-bold !text-white">الإشعارات</h3>
            <div className="flex items-center gap-3">{unreadCount > 0 && (
              <button 
                onClick={handleMarkAllAsRead}
                className="text-xs text-white/90 hover:underline"
              >
                تحديد الكل كمقروء
              </button>
            )}<button type="button" onClick={() => setIsOpen(false)} className="text-lg leading-none text-zinc-300 hover:text-white" aria-label="إغلاق">×</button></div>
          </div>
          
          <div className="max-h-[65vh] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-sm text-zinc-500 dark:text-zinc-400">
                لا توجد إشعارات جديدة
              </div>
            ) : (
              notifications.map(notif => (
                <div key={notif.id} className="p-4 border-b border-gray-100 dark:border-brand-hover hover:bg-gray-50 dark:hover:bg-brand-hover transition-colors">
                  <div className="flex justify-between items-start mb-1">
                    <span className={`text-xs font-bold px-2 py-1 rounded ${notif.type === 'OUT_OF_STOCK' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'}`}>
                      {notif.title}
                    </span>
                    <button 
                      onClick={() => handleMarkAsRead(notif.id)}
                      className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                      مقروء
                    </button>
                  </div>
                  <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">{notif.message}</p>
                  {notif.link && (
                    <Link 
                      href={notif.link}
                      className="text-xs font-bold text-brand hover:underline mt-2 inline-block"
                      onClick={() => setIsOpen(false)}
                    >
                      عرض التفاصيل
                    </Link>
                  )}
                  <div className="text-[10px] text-gray-400 mt-2">
                    {new Date(notif.createdAt).toLocaleString('en-GB')}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
        </>,
        document.body
      )}
    </div>
  );
}
