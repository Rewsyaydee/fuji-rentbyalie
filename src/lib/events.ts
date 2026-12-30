/**
 * Tiny cross-section bus so the Rates studio and the Availability calendar
 * stay in sync without lifting booking state into a global store.
 */
export const CAMERA_SELECT_EVENT = "fuji:select-camera";

export function requestCamera(cameraId: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<string>(CAMERA_SELECT_EVENT, { detail: cameraId }),
  );
}

export function onCameraRequest(handler: (cameraId: string) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<string>).detail;
    if (typeof detail === "string") handler(detail);
  };
  window.addEventListener(CAMERA_SELECT_EVENT, listener);
  return () => window.removeEventListener(CAMERA_SELECT_EVENT, listener);
}
