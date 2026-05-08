// ===== Location Manager =====

export function requestLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      err => reject(err),
      { timeout: 10000 }
    );
  });
}

export async function handleLocationCheck() {
  try {
    const loc = await requestLocation();
    sessionStorage.setItem('ammin_location', JSON.stringify(loc));
    return true;
  } catch (e) {
    window.location.href = 'location-required.html';
    return false;
  }
}
