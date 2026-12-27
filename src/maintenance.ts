import { entityName } from './helpers';
import { localized } from './localize';
import { entityAvailable, entityMeasurement, formatNumber, missingLabel, presentedState } from './presentation';
import { wasteDateLabel, wasteDayLabel, wasteDays } from './waste';
import type { HomeAssistant } from './types';

export type MaintenanceStatus = 'critical' | 'due' | 'planned' | 'normal' | 'missing';

export interface MaintenanceItem {
  entity: string;
  name: string;
  note?: string;
  summary?: boolean;
  format?: 'number' | 'date';
  unit?: string;
  decimals?: number;
  states?: Record<string, string>;
  due_states?: string[];
  below?: number;
  above?: number;
  critical_below?: number;
  task?: string;
  priority?: 'critical' | 'due' | 'planned';
  url?: string;
  read_only?: boolean;
  icon?: string;
  action?: { label: string; confirm: string; service: string; target: string };
}

export interface MaintenanceWaste {
  hash: string;
  acknowledgement_entity: string;
  items: { entity: string; name: string; icon?: string }[];
  due_days?: number;
}

export interface MaintenanceGroup {
  id: string;
  hash?: string;
  title: string;
  icon: string;
  items?: MaintenanceItem[];
  list?: { title: string; items: MaintenanceItem[] };
  batteries?: { warning_below: number; critical_below: number; exclude?: string[]; exclude_platforms?: string[] };
  links?: { label: string; url: string }[];
  waste?: MaintenanceWaste;
}

export interface MaintenanceReading {
  item: MaintenanceItem;
  status: MaintenanceStatus;
  value: string;
  amount: number | null;
  actionAvailable?: boolean;
}

function read(hass: HomeAssistant, item: MaintenanceItem): MaintenanceReading {
  const entity = hass.states[item.entity];
  const amount = entityMeasurement(entity);
  let status: MaintenanceStatus = 'normal';
  let value: string;
  if (!entityAvailable(entity)) {
    status = 'missing';
    value = missingLabel(hass, entity);
  } else if (item.format === 'number') {
    if (amount === null) {
      status = 'missing';
      value = localized(hass, 'Unknown', 'Ismeretlen');
    } else {
      const unit = item.unit ?? entity.attributes.unit_of_measurement;
      value = [formatNumber(hass, amount, item.decimals), unit].filter(Boolean).join(unit === '%' ? '' : ' ');
    }
  } else if (item.format === 'date') {
    const timestamp = Date.parse(entity.state);
    if (!Number.isFinite(timestamp)) {
      status = 'missing';
      value = localized(hass, 'Unknown', 'Ismeretlen');
    } else {
      value = new Intl.DateTimeFormat(hass.locale?.language, {
        dateStyle: 'medium', timeStyle: 'short', timeZone: hass.config?.time_zone,
      }).format(timestamp);
    }
  } else {
    value = presentedState(hass, entity, item.states);
  }
  if (status !== 'missing') {
    if (amount !== null && item.critical_below !== undefined && amount < item.critical_below) {
      status = 'critical';
    } else if (
      item.due_states?.includes(entity.state) ||
      (amount !== null && item.below !== undefined && amount < item.below) ||
      (amount !== null && item.above !== undefined && amount > item.above)
    ) {
      status = item.priority ?? 'due';
    }
  }
  return { item, status, value, amount };
}

function readWaste(hass: HomeAssistant, config: MaintenanceWaste) {
  const now = new Date();
  const rows = config.items.map<MaintenanceReading>(item => {
    const entity = hass.states[item.entity];
    const days = wasteDays(entity);
    return {
      item: { ...item, note: days === undefined ? undefined : wasteDateLabel(hass, days, now) },
      amount: days ?? null,
      status: days === undefined ? 'missing' : 'normal',
      value: !entity || entity.state === 'unavailable' || entity.attributes.restored === true
        ? missingLabel(hass, entity) : wasteDayLabel(hass, days),
    };
  }).sort((a, b) => (a.amount ?? Infinity) - (b.amount ?? Infinity));
  const nearest = rows[0]?.amount ?? null;
  const types = nearest === null ? '' : rows.filter(row => row.amount === nearest).map(row => row.item.name).join(' · ');
  const acknowledgement = hass.states[config.acknowledgement_entity];
  const ackState = entityAvailable(acknowledgement) ? acknowledgement.state : undefined;
  const due = nearest !== null && nearest <= (config.due_days ?? 1);
  const done = due && ackState === 'on';
  const when = wasteDayLabel(hass, nearest ?? undefined);
  const task: MaintenanceReading | undefined = due && !done ? {
    item: {
      entity: config.acknowledgement_entity, name: types,
      task: localized(hass, 'Put the bins out', 'Kukák kihelyezése'),
      icon: 'mdi:trash-can-outline',
      action: {
        label: localized(hass, 'Bins out', 'Kiraktam'),
        confirm: localized(hass, 'Confirm the bins are outside?', 'Rögzíted, hogy a kukák kint vannak?'),
        service: 'input_boolean.turn_on',
        target: config.acknowledgement_entity,
      },
    },
    amount: nearest, status: 'due', value: when, actionAvailable: ackState === 'off',
  } : undefined;
  return { rows, nearest, types, when, date: rows[0]?.item.note ?? '',
    due, done, task };
}

const nearestFirst = (a: MaintenanceReading, b: MaintenanceReading) =>
  (a.amount ?? Infinity) - (b.amount ?? Infinity) || a.item.name.localeCompare(b.item.name);

export function readMaintenanceGroup(hass: HomeAssistant, group: MaintenanceGroup) {
  const items = (group.items ?? []).map(item => read(hass, item));
  const list = (group.list?.items ?? []).map(item => read(hass, item)).sort(nearestFirst);
  const battery = group.batteries;
  const batteries = battery ? Object.values(hass.states).flatMap(entity => {
    const id = entity.entity_id;
    const registry = hass.entities?.[id];
    if (!id.startsWith('sensor.') || entity.attributes.device_class !== 'battery' ||
        entity.attributes.unit_of_measurement !== '%' || registry?.hidden || registry?.hidden_by ||
        registry?.disabled || registry?.disabled_by || battery.exclude?.includes(id) ||
        battery.exclude_platforms?.includes(registry?.platform ?? '')) return [];
    const amount = entityMeasurement(entity);
    const area = registry?.area_id ?? hass.devices?.[registry?.device_id ?? '']?.area_id;
    const item: MaintenanceItem = {
      entity: id, name: entityName(entity, id), note: area ? hass.areas?.[area]?.name : undefined,
      format: 'number', unit: '%', decimals: 0, critical_below: battery.critical_below,
      below: battery.warning_below, priority: 'planned',
      task: amount !== null && amount < battery.critical_below
        ? localized(hass, 'Check the battery', 'Ellenőrizd az elemet') : undefined,
    };
    return amount !== null && (amount < 0 || amount > 100)
      ? [{ item, amount: null, status: 'missing' as const, value: localized(hass, 'Unknown', 'Ismeretlen') }]
      : [read(hass, item)];
  }).sort(nearestFirst) : [];
  const low = battery ? batteries.filter(row => row.amount !== null && row.amount < battery.warning_below) : [];
  return { group, items, list, batteries, low, waste: group.waste ? readWaste(hass, group.waste) : undefined };
}

const priorities = { critical: 0, due: 1, planned: 2, normal: 3, missing: 4 };
export function compareMaintenanceTasks(a: MaintenanceReading, b: MaintenanceReading) {
  return priorities[a.status] - priorities[b.status];
}
