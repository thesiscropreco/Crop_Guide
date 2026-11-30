import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { FaBell } from "react-icons/fa";
import "../css/Userdash.css"; // Ensure this CSS file has the correct styles
import {
  clearNotifications,
  getNotificationState,
  markNotificationsRead,
  pushBrowserNotification,
  pushInAppNotification,
  subscribeToNotifications,
} from "./notificationStore.js";

// Helper function to format time
function formatTime(date) {
  return typeof date === "string"
    ? date
    : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// Full-screen overlay positioning is set inline so no parent CSS can break it
const overlayStyle = {
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  width: "100vw",
  height: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "rgba(0, 0, 0, 0.5)",
  zIndex: 100000,
  padding: 16,
  boxSizing: "border-box",
};

export function NotificationBell() {
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifPosition, setNotifPosition] = useState(null);
  const bellRef = useRef(null);
  const [notifications, setNotifications] = useState(() => getNotificationState().notifications);
  const [unreadCount, setUnreadCount] = useState(() => getNotificationState().unreadCount);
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
    return subscribeToNotifications(listener);
  }, []);

  useEffect(() => {
    if (isNotifOpen) {
      markNotificationsRead();
    }
  }, [isNotifOpen]);

  useLayoutEffect(() => {
    if (!isNotifOpen) return;

    const updatePosition = () => {
      const bell = bellRef.current;
      if (!bell) return;

      const rect = bell.getBoundingClientRect();
      const maxHeight = Math.min(430, window.innerHeight - 28);
      setNotifPosition({
        top: Math.max(14, Math.min(rect.bottom + 8, window.innerHeight - maxHeight - 14)),
        right: Math.max(14, Math.min(window.innerWidth - rect.right, window.innerWidth - 434)),
      });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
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

  // Check for scheduled notifications every second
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
        ref={bellRef}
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

        {isNotifOpen && notifPosition && createPortal(
          <div
            className="userdash-notif-dropdown"
            style={{
              top: notifPosition.top,
              right: notifPosition.right,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="userdash-notif-header">
              <strong className="userdash-notif-title">Notifications</strong>
              <div style={{ display: "flex", gap: "8px" }}>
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
                    <button
                      className="userdash-notif-confirm-btn-yes"
                      onClick={() => {
                        clearNotifications();
                        setShowConfirm(false);
                      }}
                    >
                      Yes, Clear
                    </button>
                    <button
                      className="userdash-notif-confirm-btn-cancel"
                      onClick={() => setShowConfirm(false)}
                    >
                      Cancel
                    </button>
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
          </div>,
          document.body
        )}
      </div>

      {/* Rendered in document.body so the dashboard header can't clip or cover it */}
      {showSetTimeModal && createPortal(
        <div
          className="set-time-modal-overlay"
          style={overlayStyle}
          onClick={() => setShowSetTimeModal(false)}
        >
          <div
            className="set-time-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Set Custom Reminder"
            onClick={(e) => e.stopPropagation()}
          >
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
        </div>,
        document.body
      )}
    </>
  );
}
