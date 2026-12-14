import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Theme } from '../types/element';

export function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function hideNativeSplash(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await SplashScreen.hide({ fadeOutDuration: 240 });
  } catch {
    // ignore on platforms without SplashScreen
  }
}

export async function syncNativeStatusBar(theme: Theme): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await StatusBar.setStyle({
      style: theme === 'dark' ? Style.Dark : Style.Light,
    });
    if (Capacitor.getPlatform() === 'android') {
      await StatusBar.setBackgroundColor({
        color: theme === 'dark' ? '#0f172a' : '#ffffff',
      });
    }
  } catch {
    // ignore (e.g. Android 15 edge-to-edge where setBackgroundColor is a no-op)
  }
}

export function registerNativeBackButton(
  onBack: () => boolean
): () => void {
  if (!isNativePlatform()) {
    return () => {};
  }

  let removed = false;
  let handlePromise: ReturnType<typeof CapacitorApp.addListener> | null = null;

  try {
    handlePromise = CapacitorApp.addListener('backButton', () => {
      const handled = onBack();
      if (!handled) {
        CapacitorApp.exitApp().catch(() => {});
      }
    });
  } catch {
    return () => {};
  }

  return () => {
    if (removed) return;
    removed = true;
    handlePromise?.then((handle) => handle.remove()).catch(() => {});
  };
}
