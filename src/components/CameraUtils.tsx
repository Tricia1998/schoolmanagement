/**
 * CameraUtils.tsx
 * Shared camera access helpers — cross-device compatible.
 * Handles desktop (Chrome/Firefox/Edge), Android Chrome, iOS Safari, HTTP localhost.
 */

export type CameraFacing = 'user' | 'environment';

/** Get a camera stream with graceful fallbacks for cross-device compatibility */
export async function openCamera(facing: CameraFacing = 'user'): Promise<MediaStream> {
  // Check 1: mediaDevices API present
  // On HTTP (non-localhost) some browsers hide mediaDevices entirely.
  if (typeof navigator === 'undefined' || !navigator.mediaDevices) {
    // One more attempt — older browsers put getUserMedia directly on navigator
    const legacyGUM =
      (navigator as any).getUserMedia ||
      (navigator as any).webkitGetUserMedia ||
      (navigator as any).mozGetUserMedia ||
      (navigator as any).msGetUserMedia;
    if (!legacyGUM) {
      throw new Error(
        location.protocol === 'http:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1'
          ? 'Camera requires HTTPS. Please open this site with https:// instead of http://.'
          : 'Camera not available. Make sure you are using Chrome, Firefox, Edge or Safari and that camera permission is granted.'
      );
    }
    // Wrap legacy API in a Promise
    return new Promise((resolve, reject) => {
      legacyGUM.call(navigator, { video: true }, resolve, reject);
    });
  }

  // Check 2: HTTPS required on non-localhost origins
  if (
    location.protocol === 'http:' &&
    location.hostname !== 'localhost' &&
    location.hostname !== '127.0.0.1'
  ) {
    throw new Error(
      'Camera requires a secure connection. Please access this site via https:// instead of http://.'
    );
  }

  // Progressive constraint fallback — from strictest to most permissive
  const constraintSets: MediaStreamConstraints[] = [
    // Most devices: ideal facing + resolution
    { video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } } },
    // Android fallback: facing only, no resolution
    { video: { facingMode: facing } },
    // Desktop: no facingMode (many desktops have no concept of front/back)
    { video: { width: { ideal: 1280 }, height: { ideal: 720 } } },
    // Last resort: any video device, no constraints
    { video: true },
  ];

  let lastErr: Error | null = null;
  for (const constraints of constraintSets) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      return stream; // success
    } catch (e: any) {
      lastErr = e;
      const name: string = e?.name ?? '';

      // Hard stops — no point retrying with looser constraints
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        throw new Error(
          'Camera permission denied.\n\nTo fix: click the camera icon in your browser address bar → Allow, then reload this page.'
        );
      }
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        throw new Error(
          'No camera detected on this device.\n\nUse the "Upload Photo" option below to upload a face photo instead.'
        );
      }
      if (name === 'NotReadableError' || name === 'TrackStartError') {
        throw new Error(
          'Camera is already in use by another application.\n\nClose any apps using the camera (video calls, etc.) and try again.'
        );
      }
      if (name === 'SecurityError') {
        throw new Error(
          'Camera access blocked by browser security policy.\n\nThis usually means the page needs to be served over HTTPS.'
        );
      }

      // Soft fails — try next constraint set
      if (
        name === 'OverconstrainedError' ||
        name === 'ConstraintNotSatisfiedError' ||
        name === 'TypeError'
      ) {
        continue;
      }

      // Unknown error — try next constraint set but keep the error
      continue;
    }
  }

  // All constraint sets failed
  throw lastErr ?? new Error(
    'Could not start camera. Try using the "Upload Photo" option instead.'
  );
}

/** Convert a camera/getUserMedia error into a plain-English message for the user */
export function friendlyCameraError(e: unknown): string {
  if (!e) return 'Camera unavailable.';

  const err = e as Error;
  const name: string = (err as any)?.name ?? '';
  const msg: string = err?.message ?? String(e);

  // Named errors from the browser
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Camera permission denied. Click the camera icon in your address bar → Allow, then reload.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No camera found on this device. Use "Upload Photo" below.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Camera is busy (in use by another app). Close other apps and try again.';
  }
  if (name === 'SecurityError') {
    return 'Camera blocked by browser security. Open this site over HTTPS.';
  }
  if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError') {
    return 'Camera settings incompatible. Retrying with simpler settings…';
  }

  // Messages we threw ourselves — return them directly, they are already user-friendly
  if (
    msg.includes('HTTPS') ||
    msg.includes('https://') ||
    msg.includes('permission denied') ||
    msg.includes('No camera') ||
    msg.includes('already in use') ||
    msg.includes('security policy') ||
    msg.includes('secure connection')
  ) {
    return msg;
  }

  // Catch-all — show the raw message so the user can report it
  return msg || 'Camera unavailable. Use "Upload Photo" instead.';
}

/** Read a File as a base64 data URL */
export function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}
