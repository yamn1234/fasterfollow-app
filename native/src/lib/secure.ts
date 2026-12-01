import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Keychain/Keystore first; if the device refuses (missing keychain entitlement on
// unsigned builds, locked keystore, etc.) fall back to app storage so login never fails.
const FB = 'ffsec_';

export async function secureGet(key: string): Promise<string | null> {
  try {
    const v = await SecureStore.getItemAsync(key);
    if (v != null) return v;
  } catch {}
  return AsyncStorage.getItem(FB + key).catch(() => null);
}

export async function secureSet(key: string, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value);
    await AsyncStorage.removeItem(FB + key).catch(() => {});
  } catch {
    await AsyncStorage.setItem(FB + key, value);
  }
}

export async function secureDel(key: string): Promise<void> {
  await SecureStore.deleteItemAsync(key).catch(() => {});
  await AsyncStorage.removeItem(FB + key).catch(() => {});
}
