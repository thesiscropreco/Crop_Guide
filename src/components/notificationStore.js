let notifications = JSON.parse(localStorage.getItem("global_notifications") || "[]");
let unreadCount = Number(localStorage.getItem("global_unread_count") || 0);
const listeners = new Set();

function updateGlobalState() {
  localStorage.setItem("global_notifications", JSON.stringify(notifications));
  localStorage.setItem("global_unread_count", unreadCount);
  listeners.forEach((listener) => listener({ notifications, unreadCount }));
}

export function getNotificationState() {
  return { notifications, unreadCount };
}

export function subscribeToNotifications(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function pushInAppNotification(title, message) {
  notifications = [
    {
      id: Date.now(),
      title,
      message,
      time: new Date().toLocaleTimeString(),
    },
    ...notifications,
  ];
  unreadCount++;
  updateGlobalState();
}

export function pushBrowserNotification(title, message) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, { body: message });
  }
}

export function markNotificationsRead() {
  unreadCount = 0;
  updateGlobalState();
}

export function clearNotifications() {
  notifications = [];
  unreadCount = 0;
  updateGlobalState();
}