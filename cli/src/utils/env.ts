/**
 * Runtime environment probes.
 *
 * canOpenBrowser() is the gate that decides between browser-callback auth
 * (ideal UX) and device-code auth (headless fallback). No user-facing
 * --device flag needed — we detect it ourselves.
 *
 * Signals we treat as "no browser":
 *   - stdout is not a TTY (piped / CI)
 *   - CI env var set
 *   - SSH session (SSH_TTY / SSH_CLIENT)
 *   - Linux without DISPLAY/WAYLAND_DISPLAY (headless X / Wayland)
 *   - Linux with common container markers (docker/kube)
 */
export function canOpenBrowser(): boolean {
  if (!process.stdout.isTTY) return false;
  if (process.env.CI) return false;
  if (process.env.SSH_TTY || process.env.SSH_CLIENT) return false;
  if (process.env.TERM_PROGRAM === 'ssh') return false;

  if (process.platform === 'linux') {
    // Graphical session required.
    if (!process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) return false;
    // Rough container detection. Not perfect; better to err on the side of
    // NOT opening a browser that won't materialize.
    if (process.env.KUBERNETES_SERVICE_HOST) return false;
  }

  // macOS + Windows GUI sessions: assume yes unless the above killed it.
  return true;
}

export function isInteractive(): boolean {
  return Boolean(process.stdout.isTTY && process.stdin.isTTY && !process.env.CI);
}
