import type { HomeAssistant } from "./types";

interface FavoriteLight {
  entity_id: string;
  count?: number;
}

export function favoriteLights(hass: HomeAssistant, source: string, excluded: string[] = [], limit = 5): FavoriteLight[] {
  const lights = hass.states[source]?.attributes.lights;
  if (!Array.isArray(lights)) return [];
  return lights.filter((item): item is FavoriteLight => {
    if (typeof item?.entity_id !== "string" || excluded.includes(item.entity_id) || !hass.states[item.entity_id]) return false;
    const registry = hass.entities?.[item.entity_id];
    return !(registry?.hidden || registry?.hidden_by || registry?.disabled || registry?.disabled_by);
  }).slice(0, limit);
}
