// Where home is: {lat, lon, street, zip, city}. Set on the Profile tab or on the board. It is stored on its own and never goes to the LLM.
export const HOME = 'jobx-home';
export function getHome(){ try { return JSON.parse(localStorage.getItem(HOME)) } catch { return null } }

/** Looks an address up once with OpenStreetMap. null if it is not known, an error if the lookup itself failed. */
export async function findAddress(q){
  const answer = await fetch('https://nominatim.openstreetmap.org/search?' + new URLSearchParams({q, format:'jsonv2', limit:'1', countrycodes:'de', addressdetails:'1'}));
  if (!answer.ok) throw new Error('lookup');
  const [hit] = await answer.json(), a = hit?.address || {};
  return hit ? {lat: +(+hit.lat).toFixed(6), lon: +(+hit.lon).toFixed(6), street: [a.road, a.house_number].filter(Boolean).join(' '), zip: a.postcode || '', city: a.city || a.town || a.village || ''} : null;
}
