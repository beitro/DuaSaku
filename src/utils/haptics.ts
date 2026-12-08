import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { getStorageItem } from './storage';

const PREFS_STORAGE_KEY = 'duasaku_prefs_v1';

export function isHapticsEnabled(): boolean {
  try {
    const raw = getStorageItem(PREFS_STORAGE_KEY);
    if (!raw) return true;
    const parsed = JSON.parse(raw) as { hapticsEnabled?: boolean };
    return parsed.hapticsEnabled !== false;
  } catch {
    return true;
  }
}

export function triggerHapticLight(): void {
  if (Platform.OS === 'web' || !isHapticsEnabled()) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}

export function triggerHapticSelection(): void {
  if (Platform.OS === 'web' || !isHapticsEnabled()) return;
  Haptics.selectionAsync().catch(() => undefined);
}

export function triggerHapticSuccess(): void {
  if (Platform.OS === 'web' || !isHapticsEnabled()) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
}
