import * as SecureStore from "expo-secure-store";
import { createDraftStore } from "./draftStore";

// Keep the Android Keystore alias / iOS Keychain service scoped to the account.
const options = (key: string): SecureStore.SecureStoreOptions => ({
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  keychainService: key.split(".").slice(0, 4).join("."),
});

export const registrationDraft = createDraftStore({
  get: key => SecureStore.getItemAsync(key, options(key)),
  set: (key, value) => SecureStore.setItemAsync(key, value, options(key)),
  remove: key => SecureStore.deleteItemAsync(key, options(key)),
});

export const isDraftStorageAvailable = () => SecureStore.isAvailableAsync();
