import { searchProfile } from './perfil-growth.mjs';

export const demoListings = [
  { id: 'demo-01', label: 'Chacao', zone: 'chacao', type: 'apartamento', operation: 'compra', usd: 72000, rooms: 2, baths: 2, parking: 1, area: 84, features: ['estacionamiento', 'mascotas'], pets: ['perro', 'gato'] },
  { id: 'demo-02', label: 'Valencia', zone: 'valencia', type: 'apartamento', operation: 'compra', usd: 54000, rooms: 2, baths: 1, parking: 1, area: 70, features: ['estacionamiento'], pets: [] },
  { id: 'demo-03', label: 'Baruta', zone: 'baruta', type: 'casa', operation: 'compra', usd: 115000, rooms: 3, baths: 2, parking: 2, area: 148, features: ['jardin', 'mascotas', 'estacionamiento'], pets: ['perro', 'gato'] },
  { id: 'demo-04', label: 'Chacao', zone: 'chacao', type: 'apartamento', operation: 'alquiler', usd: 650, rooms: 2, baths: 1, parking: 1, area: 68, features: ['estacionamiento', 'mascotas'], pets: ['gato'] },
  { id: 'demo-05', label: 'Altamira', zone: 'altamira', type: 'apartamento', operation: 'compra', usd: 138000, rooms: 3, baths: 2, parking: 2, area: 112, features: ['estacionamiento', 'terraza', 'ascensor'], pets: [] },
  { id: 'demo-06', label: 'Valencia', zone: 'valencia', type: 'apartamento', operation: 'alquiler', usd: 520, rooms: 2, baths: 2, parking: 1, area: 76, features: ['estacionamiento', 'mascotas'], pets: ['perro', 'gato'] }
];

function budgetRange(budget, operation, supplied) {
  if (!supplied || budget?.unspecified) return [0, Infinity];
  if (budget?.currency !== 'USD' || (operation === 'alquiler' && budget.period !== 'mes')) return null;
  return [budget.min ?? 0, budget.max];
}

function preferenceMatches(listing, criteria) {
  return [
    ...criteria.amenities.map((amenity) => listing.features.includes(amenity)),
    ...(criteria.petTypes ?? []).map((pet) => listing.pets.includes(pet)),
    ...[['Bedrooms', 'rooms'], ['Bathrooms', 'baths'], ['Parking', 'parking']].flatMap(([field, property]) => [
      ...(criteria[`min${field}`] === undefined ? [] : [listing[property] >= criteria[`min${field}`]]),
      ...(criteria[`max${field}`] === undefined ? [] : [listing[property] <= criteria[`max${field}`]])
    ])
  ];
}

export function searchDemoListings(request, listings = demoListings) {
  const { operation, values } = request;
  const criteria = searchProfile(request);
  const { zone, alternativeZones, propertyType, budget, required, preferred, minAreaM2 } = criteria;
  const budgetLimits = budgetRange(budget, operation, values.presupuesto);
  if (!zone || !propertyType || !budgetLimits) return [];
  const [min, max] = budgetLimits;
  const zones = [zone, ...alternativeZones];
  const score = (listing) => preferenceMatches(listing, preferred).filter(Boolean).length;
  return listings.filter((listing) => listing.operation === operation && zones.includes(listing.zone)
      && listing.type === propertyType && listing.usd >= min && listing.usd <= max
      && listing.area >= (minAreaM2 ?? 0) && preferenceMatches(listing, required).every(Boolean))
    .sort((a, b) => zones.indexOf(a.zone) - zones.indexOf(b.zone) || score(b) - score(a) || a.usd - b.usd)
    .slice(0, 3)
    .map((listing) => ({ id: listing.id, label: listing.label,
      description: `${listing.id} · ${listing.type} en ${listing.label}${listing.zone === zone ? '' : ' (zona alternativa)'}, ${listing.rooms} habitaciones, ${listing.area} m², US$${listing.usd}${operation === 'alquiler' ? ' al mes' : ''}.` }));
}
