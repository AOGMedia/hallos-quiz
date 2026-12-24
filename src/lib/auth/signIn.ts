/**
 * Signing in happens on Hallos (the parent app), never here. Its games page
 * hands the session back to the quiz, then sends the player to `returnTo`.
 * The address comes from VITE_PARENT_APP_URL, so a local copy goes to the
 * local Hallos, not the live one.
 */
export const PARENT_APP_URL: string = import.meta.env.VITE_PARENT_APP_URL ?? "https://www.hallos.net";

export function goSignIn(returnTo: string = window.location.pathname + window.location.search): void {
  window.location.href = `${PARENT_APP_URL}/dashboard/games?redirect=${encodeURIComponent(returnTo)}`;
}
