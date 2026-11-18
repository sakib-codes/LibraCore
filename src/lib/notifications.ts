export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  type: "academic" | "system" | "ai";
  href: string;
  read: boolean;
}

export const NOTIFICATIONS_STORAGE_KEY = "librisai_notifications_state";
export const NOTIFICATIONS_EVENT_NAME = "libracore-new-notification";

export function getStoredNotifications(): NotificationItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn("Could not read notifications from storage:", err);
  }

  // Initial institutional dispatch for new sessions
  const initial: NotificationItem[] = [
    {
      id: "dispatch-init-1",
      title: "Digital Archives Active",
      description: "Welcome to LibraCore. Unified catalog indexing, scholarly notebooks, and neural AI Librarian are fully operational.",
      timestamp: new Date().toISOString(),
      type: "system",
      href: "/dashboard",
      read: false,
    },
  ];

  try {
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(initial));
  } catch {
    // Ignore storage quota errors
  }

  return initial;
}

export function saveStoredNotifications(items: NotificationItem[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(items.slice(0, 60)));
  } catch (err) {
    console.warn("Could not persist notifications to storage:", err);
  }
}

export function addNotification(input: {
  title: string;
  description: string;
  type?: "academic" | "system" | "ai";
  href?: string;
}): NotificationItem | null {
  if (typeof window === "undefined") return null;

  try {
    const current = getStoredNotifications();
    const newNotif: NotificationItem = {
      id: `dispatch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: input.title,
      description: input.description,
      timestamp: new Date().toISOString(),
      type: input.type || "academic",
      href: input.href || "/dashboard",
      read: false,
    };

    const updated = [newNotif, ...current.filter((n) => n.id !== newNotif.id)].slice(0, 60);
    saveStoredNotifications(updated);

    window.dispatchEvent(
      new CustomEvent(NOTIFICATIONS_EVENT_NAME, {
        detail: newNotif,
      })
    );

    return newNotif;
  } catch (err) {
    console.warn("Could not add notification:", err);
    return null;
  }
}

export function markNotificationAsRead(id: string): void {
  const current = getStoredNotifications();
  const updated = current.map((item) =>
    item.id === id ? { ...item, read: true } : item
  );
  saveStoredNotifications(updated);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(NOTIFICATIONS_EVENT_NAME));
  }
}

export function markAllNotificationsAsRead(): void {
  const current = getStoredNotifications();
  const updated = current.map((item) => ({ ...item, read: true }));
  saveStoredNotifications(updated);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(NOTIFICATIONS_EVENT_NAME));
  }
}

export function clearAllNotifications(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify([]));
    window.dispatchEvent(new CustomEvent(NOTIFICATIONS_EVENT_NAME));
  } catch (err) {
    console.warn("Could not clear notifications:", err);
  }
}

