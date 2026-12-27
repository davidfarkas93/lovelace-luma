import { localized } from './localize';
import { entityAvailable, finiteMeasurement } from './presentation';
import type { HassEntity, HomeAssistant } from './types';

export function wasteDays(entity?: HassEntity): number | undefined {
  if (!entityAvailable(entity)) return;
  const days = finiteMeasurement(entity.attributes.daysTo);
  return days !== null && Number.isInteger(days) && days >= 0 ? days : undefined;
}

export function wasteDayLabel(hass: HomeAssistant | undefined, days?: number): string {
  if (days === undefined) return localized(hass, 'No date', 'Nincs dátum');
  if (days === 0) return localized(hass, 'Today', 'Ma');
  if (days === 1) return localized(hass, 'Tomorrow', 'Holnap');
  return localized(hass, `In ${days} days`, `${days} nap múlva`);
}

export function wasteDateLabel(hass: HomeAssistant, days: number, now = new Date()): string {
  const localDay = new Intl.DateTimeFormat('sv-SE', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone: hass.config?.time_zone,
  }).format(now);
  const collection = new Date(`${localDay}T12:00:00Z`);
  collection.setUTCDate(collection.getUTCDate() + days);
  return Number.isFinite(collection.getTime()) ? new Intl.DateTimeFormat(hass.locale?.language, {
    weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC',
  }).format(collection) : '';
}
