import React, { useState, useEffect } from "react";
import { FaBell } from "react-icons/fa";
import "../css/Userdash.css"; // Ensure this CSS file has the correct styles

// Helper function to format time
function formatTime(date) {
  return typeof date === "string"
    ? date
    : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// Global state para sa notifications (para sa single source of truth)
let globalNotifications = JSON.parse(localStorage.getItem("global_notifications") || "[]");
let globalUnreadCount = Number(localStorage.getItem("global_unread_count") || 0);
let listeners = [];

function updateGlobalState() {
  localStorage.setItem("global_notifications", JSON.stringify(globalNotifications));
  localStorage.setItem("global_unread_count", globalUnreadCount);
  listeners.forEach(listener => listener({ notifications: globalNotifications, unreadCount: globalUnreadCount }));
}

export function pushInAppNotification(title, message) {
  const newNotification = {
    id: Date.now(),
    title,
    message,
    time: new Date().toLocaleTimeString(),
  };
  globalNotifications = [newNotification, ...globalNotifications];
  globalUnreadCount++;
  updateGlobalState();
}

export function pushBrowserNotification(title, message) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, { body: message });
  }
}

export function NotificationBell() {
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState(globalNotifications);
  const [unreadCount, setUnreadCount] = useState(globalUnreadCount);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showSetTimeModal, setShowSetTimeModal] = useState(false);
  const [notifTitle, setNotifTitle] = useState("");
  const [notifMessage, setNotifMessage] = useState("");
  const [notifTime, setNotifTime] = useState("");

  // Ask for browser notification permission once
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("Notification" in window)) return;
    const askedKey = "notif_permission_asked";
    const alreadyAsked = localStorage.getItem(askedKey) === "1";
    if (Notification.permission === "default" && !alreadyAsked) {
      Notification.requestPermission()
        .catch(() => {})
        .finally(() => localStorage.setItem(askedKey, "1"));
    }
  }, []);

  useEffect(() => {
    const listener = ({ notifications, unreadCount }) => {
      setNotifications(notifications);
      setUnreadCount(unreadCount);
    };
    listeners.push(listener);
    return () => {
      listeners = listeners.filter(l => l !== listener);
    };
  }, []);

  useEffect(() => {
    if (isNotifOpen) {
      globalUnreadCount = 0;
      updateGlobalState();
    }
  }, [isNotifOpen]);

  // Handle setting a new scheduled notification
  const handleSetNotification = () => {
    if (!notifTime) return;

    const [h, m] = notifTime.split(":").map(Number);
    const customNotifData = {
      title: notifTitle || "Custom Reminder",
      message: notifMessage || "This is your custom reminder.",
    };

    localStorage.setItem(`custom_notif_${h}:${m}`, JSON.stringify(customNotifData));
    pushInAppNotification("Reminder Set!", "Your reminder has been scheduled.");
    setShowSetTimeModal(false);
    setNotifTitle("");
    setNotifMessage("");
    setNotifTime("");
  };

  const fireOncePerMinute = (key) => {
    const todayKey = `${new Date().toISOString().slice(0, 10)}-${key}`;
    const already = localStorage.getItem(todayKey);
    if (already === "1") return false;
    localStorage.setItem(todayKey, "1");
    return true;
  };

  // Check for scheduled notifications every minute
  useEffect(() => {
    const checkAndNotifyCustom = () => {
      const now = new Date();
      const h = now.getHours();
      const m = now.getMinutes();

      const customNotifKey = `custom_notif_${h}:${m}`;
      const customNotif = localStorage.getItem(customNotifKey);

      if (customNotif && fireOncePerMinute(customNotifKey)) {
        const { title, message } = JSON.parse(customNotif);
        pushInAppNotification(title, message);
        pushBrowserNotification(title, message);
        localStorage.removeItem(customNotifKey); // Remove after firing
      }
    };
    const intervalId = setInterval(checkAndNotifyCustom, 1000);
    return () => clearInterval(intervalId);
  }, []);

  return (
    <>
      <div
        className="userdash-bell-container"
        onClick={() => setIsNotifOpen((open) => !open)}
        role="button"
        aria-label="Open notifications"
        tabIndex={0}
      >
        <FaBell />
        {unreadCount > 0 && (
          <span className="userdash-bell-badge">{unreadCount}</span>
        )}

        {isNotifOpen && (
          <div className="userdash-notif-dropdown">
            <div className="userdash-notif-header">
              <strong className="userdash-notif-title">Notifications</strong>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  className="userdash-notif-set-time"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowSetTimeModal(true);
                    setIsNotifOpen(false);
                  }}
                >
                  Set Reminder
                </button>
                <button
                  className="userdash-notif-clear"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowConfirm(true);
                  }}
                >
                  Clear all
                </button>
              </div>
            </div>
            {showConfirm && (
              <div className="userdash-notif-confirm-overlay">
                <div className="userdash-notif-confirm-modal">
                  <div className="userdash-notif-confirm-icon">
                    <span role="img" aria-label="delete">🗑️</span>
                  </div>
                  <h3 className="userdash-notif-confirm-title">Clear all notifications?</h3>
                  <p className="userdash-notif-confirm-desc">This action cannot be undone.</p>
                  <div className="userdash-notif-confirm-btns">
                    <button className="userdash-notif-confirm-btn-yes" onClick={() => {
                        globalNotifications = [];
                        globalUnreadCount = 0;
                        updateGlobalState();
                        setShowConfirm(false);
                    }}>Yes, Clear</button>
                    <button className="userdash-notif-confirm-btn-cancel" onClick={() => setShowConfirm(false)}>Cancel</button>
                  </div>
                </div>
              </div>
            )}
            {notifications.length === 0 ? (
              <div className="userdash-notif-empty">No notifications yet.</div>
            ) : (
              notifications.map((n) => (
                <div className="userdash-notif-item" key={n.id}>
                  <div className="userdash-notif-item-title">{n.title}</div>
                  <div className="userdash-notif-item-msg">{n.message}</div>
                  <div className="userdash-notif-item-time">{formatTime(n.time)}</div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {showSetTimeModal && (
        <div className="set-time-modal-overlay">
          <div className="set-time-modal">
            <h3>Set Custom Reminder</h3>
            <label>Title:</label>
            <input
              type="text"
              value={notifTitle}
              onChange={(e) => setNotifTitle(e.target.value)}
              placeholder="e.g., Water Plants"
            />
            <label>Message:</label>
            <textarea
              value={notifMessage}
              onChange={(e) => setNotifMessage(e.target.value)}
              placeholder="e.g., Time to water the tomatoes."
            />
            <label>Time:</label>
            <input
              type="time"
              value={notifTime}
              onChange={(e) => setNotifTime(e.target.value)}
              required
            />
            <div className="modal-actions">
              <button onClick={handleSetNotification}>Set Reminder</button>
              <button onClick={() => setShowSetTimeModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}