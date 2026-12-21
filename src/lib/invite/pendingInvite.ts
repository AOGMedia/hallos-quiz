/**
 * Holds the invite token across the auth round trip to hallos.net.
 *
 * sessionStorage is scoped to (origin, tab) and survives navigating away to the
 * parent app and back, which is exactly how `campaign_token` already works in
 * main.tsx. localStorage would outlive the tab and resurrect stale invites.
 *
 * NOTE: the invite token is only ever read from the URL *path* (/invite/:token).
 * It must never travel as `?token=`, because main.tsx treats that query param as
 * the auth JWT and would overwrite the user's session with it.
 */

const KEY = "pending_invite_token";

export const setPendingInvite = (token: string): void => {
  try {
    sessionStorage.setItem(KEY, token);
  } catch {
    // Private-mode storage failure — the in-page flow still works without it.
  }
};

export const getPendingInvite = (): string | null => {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export const clearPendingInvite = (): void => {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
};
