let registrationRequest: Promise<ServiceWorkerRegistration> | undefined;

export function registerAppWorker() {
  if (!window.isSecureContext || !('serviceWorker' in navigator)) {
    return Promise.reject(new Error('This browser cannot run the app service worker here.'));
  }
  return registrationRequest ??= navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(error => {
    registrationRequest = undefined;
    throw error;
  });
}

export async function getActiveAppWorker() {
  const registration = await registerAppWorker();
  if (registration.active) return registration;

  let timer: number | undefined;
  try {
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => reject(new Error('Device alerts took too long to start.')), 8_000);
      }),
    ]);
  } finally {
    window.clearTimeout(timer);
  }
}
