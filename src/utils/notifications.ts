import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { CoupleTransaction } from '../types';
import { formatRp } from './format';
import { getStorageItem } from './storage';

const PREFS_STORAGE_KEY = 'duasaku_prefs_v1';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export function isTransactionNotificationsEnabled(): boolean {
  try {
    const raw = getStorageItem(PREFS_STORAGE_KEY);
    if (!raw) return true;
    const parsed = JSON.parse(raw) as { transactionNotifications?: boolean };
    return parsed.transactionNotifications !== false;
  } catch {
    return true;
  }
}

export async function setupTransactionNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('transactions', {
        name: 'Transaksi Saku',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 200, 100, 200],
      });
    }
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === 'granted';
  } catch {
    return false;
  }
}

export async function notifyTransactionEvent(
  tx: CoupleTransaction,
  isFromPartner: boolean
): Promise<void> {
  if (Platform.OS === 'web' || !isTransactionNotificationsEnabled()) return;
  try {
    const perm = await Notifications.getPermissionsAsync();
    if (perm.status !== 'granted') return;

    const isIncome = tx.type === 'income';
    const title = isIncome
      ? isFromPartner
        ? `💚 ${tx.partnerName} memasukkan ke Saku`
        : '💚 Uang Masuk ke Saku'
      : isFromPartner
        ? `💸 ${tx.partnerName} mencatat pengeluaran`
        : '💸 Uang Keluar dari Saku';

    const sign = isIncome ? '+' : '-';
    const noteSuffix = tx.note ? ` — ${tx.note}` : '';
    const body = `${sign} ${formatRp(tx.amount)} · ${tx.categoryName}${noteSuffix}`;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        data: { transactionId: tx.id, type: tx.type },
      },
      trigger: null,
    });
  } catch {
    // Notification failures must never interrupt transaction sync
  }
}

export async function notifyPartnerJoinedEvent(
  partnerName: string,
  coupleName: string
): Promise<void> {
  if (Platform.OS === 'web' || !isTransactionNotificationsEnabled()) return;
  try {
    const perm = await Notifications.getPermissionsAsync();
    if (perm.status !== 'granted') return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🤝 Pasangan Bergabung ke Saku',
        body: `${partnerName} baru saja bergabung ke ruang "${coupleName}". Sekarang kalian bisa pantau pemasukan & pengeluaran bersama!`,
        sound: 'default',
        data: { type: 'partner_joined', partnerName },
      },
      trigger: null,
    });
  } catch {
    // Notification failures must never interrupt sync
  }
}
