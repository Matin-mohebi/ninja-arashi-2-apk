/**
 * PWA install helpers. The beforeinstallprompt event only fires on
 * Chromium browsers over http(s); iOS Safari never fires it, so the UI
 * shows an honest "Share -> Add to Home Screen" hint there instead.
 * Inside Capacitor/Neutralino there is nothing to install.
 */
import { useEffect, useState } from 'react';
import { isNativeApp } from './mobile';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    listeners.forEach((fn) => fn());
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    listeners.forEach((fn) => fn());
  });
}

export function isStandalone(): boolean {
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true
    );
  } catch {
    return false;
  }
}

export function isIosSafari(): boolean {
  try {
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return ios && !/CriOS|FxiOS|EdgiOS/i.test(ua);
  } catch {
    return false;
  }
}

export interface InstallState {
  /** Chromium prompt captured and ready. */
  canInstall: boolean;
  /** iOS Safari: show Add-to-Home-Screen hint instead of a button. */
  showIosHint: boolean;
  install: () => Promise<void>;
}

export function useInstallPrompt(): InstallState {
  const [, bump] = useState(0);
  useEffect(() => {
    const fn = () => bump((n) => n + 1);
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  }, []);

  const web = typeof window !== 'undefined' &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:') &&
    !isNativeApp() && !isStandalone();

  return {
    canInstall: web && deferred !== null,
    showIosHint: web && deferred === null && isIosSafari(),
    install: async () => {
      if (!deferred) return;
      const evt = deferred;
      deferred = null;
      listeners.forEach((fn) => fn());
      try {
        await evt.prompt();
        await evt.userChoice;
      } catch { /* dismissed */ }
    },
  };
}
