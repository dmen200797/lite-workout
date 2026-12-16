import { GoogleSignin, isNoSavedCredentialFoundResponse, isSuccessResponse } from '@react-native-google-signin/google-signin';

import { setSetting } from './store';

// Mọi chỗ chạm thư viện đăng nhập nằm ở file này: nếu Google gỡ Google Sign-In cũ thì chỉ đổi file này
// (sang Credential Manager và Authorization API), phần gọi Drive giữ nguyên.

// Client ID của client Web trong Google Cloud (xem docs/google-oauth.md). Không phải bí mật.
const WEB_CLIENT_ID = '186117218955-jc6a6d6021rv8f1m8her0mtnekbalebc.apps.googleusercontent.com';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';

GoogleSignin.configure({ webClientId: WEB_CLIENT_ID, scopes: [DRIVE_SCOPE] });

export class NeedSignIn extends Error {}

// Trả về email, hoặc null nếu bấm hủy.
export async function signIn(): Promise<string | null> {
  await GoogleSignin.hasPlayServices();
  const res = await GoogleSignin.signIn();
  if (!isSuccessResponse(res)) return null;
  setSetting('googleEmail', res.data.user.email);
  return res.data.user.email;
}

export async function signOut() {
  await GoogleSignin.signOut();
  setSetting('googleEmail', '');
}

// Token Drive còn hạn; thư viện tự làm mới qua Google Play services, không cần đăng nhập lại.
export async function accessToken(): Promise<string> {
  if (!GoogleSignin.getCurrentUser()) {
    const res = await GoogleSignin.signInSilently();
    if (isNoSavedCredentialFoundResponse(res)) throw new NeedSignIn();
  }
  return (await GoogleSignin.getTokens()).accessToken;
}

// Drive trả 401: bỏ token trong bộ nhớ đệm để lần sau lấy token mới.
export const dropToken = (token: string) => GoogleSignin.clearCachedAccessToken(token);
