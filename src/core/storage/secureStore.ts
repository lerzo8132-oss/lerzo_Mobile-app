import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'lerzo_staff_jwt_token';
const REFRESH_TOKEN_KEY = 'lerzo_staff_refresh_token';
const CENTRE_CODE_KEY = 'lerzo_staff_centre_code';

export const saveToken = async (token: string): Promise<void> => {
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch (error) {
    console.error('Failed to save secure token:', error);
  }
};

export const getToken = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch (error) {
    console.error('Failed to get secure token:', error);
    return null;
  }
};

export const deleteToken = async (): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch (error) {
    console.error('Failed to delete secure token:', error);
  }
};

export const saveRefreshToken = async (token: string): Promise<void> => {
  try {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
  } catch (error) {
    console.error('Failed to save refresh token:', error);
  }
};

export const getRefreshToken = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  } catch (error) {
    console.error('Failed to get refresh token:', error);
    return null;
  }
};

export const deleteRefreshToken = async (): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  } catch (error) {
    console.error('Failed to delete refresh token:', error);
  }
};

export const saveCentreCode = async (code: string): Promise<void> => {
  try {
    await SecureStore.setItemAsync(CENTRE_CODE_KEY, code);
  } catch (error) {
    console.error('Failed to save centre code:', error);
  }
};

export const getCentreCode = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(CENTRE_CODE_KEY);
  } catch (error) {
    console.error('Failed to get centre code:', error);
    return null;
  }
};

export const deleteCentreCode = async (): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(CENTRE_CODE_KEY);
  } catch (error) {
    console.error('Failed to delete centre code:', error);
  }
};

export const clearAuthStorage = async (): Promise<void> => {
  await Promise.all([deleteToken(), deleteRefreshToken(), deleteCentreCode()]);
};
