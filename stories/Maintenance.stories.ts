import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, waitFor } from 'storybook/test';
import '../src/index';
import { createMockHass, type EntityDefinition, type ServiceCall } from '../storybook/mock-hass';
import type { LumaMaintenanceCard } from '../src/cards/luma-maintenance-card';
import type { MaintenanceGroup } from '../src/maintenance';

const meta: Meta = { title: 'Patterns/Maintenance', parameters: { layout: 'fullscreen' } };
export default meta;
type Story = StoryObj;

const groups: MaintenanceGroup[] = [
  {
    id: 'home', title: 'Otthoni gondozás', icon: 'mdi:home-heart',
    waste: { hash: 'waste', acknowledgement_entity: 'input_boolean.bins_out', due_days: 1, items: [
      { entity: 'sensor.general_collection', name: 'Kommunális', icon: 'mdi:trash-can-outline' },
      { entity: 'sensor.plastic_collection', name: 'Műanyag', icon: 'mdi:bottle-soda-outline' },
      { entity: 'sensor.paper_collection', name: 'Papír', icon: 'mdi:newspaper-variant-outline' },
      { entity: 'sensor.organic_collection', name: 'Bio', icon: 'mdi:leaf' },
    ] },
    items: [
      { entity: 'sensor.pre_filter', name: 'Nappali előszűrő', format: 'number', unit: 'óra hátra', below: 24,
        task: 'Tisztítsd meg a nappali előszűrőt', summary: true },
      { entity: 'input_boolean.watering_due', name: 'Benti növények', summary: true,
        states: { on: 'Öntözés esedékes', off: 'Nincs emlékeztető' }, due_states: ['on'], task: 'Ellenőrizd a benti növényeket',
        action: { label: 'Megöntöztem', confirm: 'Rögzíted a mostani öntözést?', service: 'input_button.press', target: 'input_button.watered' } },
      { entity: 'input_button.watered', name: 'Utolsó öntözés', format: 'date', read_only: true },
      { entity: 'binary_sensor.tank_empty', name: 'Párásító víztartály', states: { on: 'Üres', off: 'Nincs vízhiányjelzés' },
        note: 'A vízhiányt párásítás közben figyeli.', due_states: ['on'], task: 'Töltsd fel a párásító víztartályát', url: '#room' },
      { entity: 'sensor.hepa_filter', name: 'HEPA-szűrő', format: 'number', unit: 'óra a cseréig' },
      { entity: 'sensor.carbon_filter', name: 'Aktívszénszűrő', format: 'number', unit: 'óra a cseréig' },
      { entity: 'sensor.humidifier_wick', name: 'Párásítóbetét', format: 'number', unit: 'óra a cseréig' },
    ],
  },
  {
    id: 'batteries', hash: 'battery', title: 'Elemek és akkumulátorok', icon: 'mdi:battery-outline',
    batteries: { warning_below: 60, critical_below: 25, exclude_platforms: ['mobile_app'], exclude: ['sensor.simulated_charge'] },
  },
  {
    id: 'mower', title: 'Fűnyíró', icon: 'mdi:robot-mower-outline',
    items: [
      { entity: 'sensor.blade_hours', name: 'Kések üzemideje', format: 'number', unit: 'óra', decimals: 1, summary: true, above: 49.999,
        note: '50 üzemóránál esedékes a kések megfordítása.', task: 'Fordítsd meg a fűnyíró késeit', url: '#mower' },
      { entity: 'update.mower', name: 'Firmware', states: { off: 'Naprakész', on: 'Frissítés elérhető' }, summary: true,
        due_states: ['on'], task: 'Nézd át a fűnyíró frissítését', priority: 'planned', url: '#mower' },
      { entity: 'sensor.work_hours', name: 'Összes munkaidő', format: 'number', unit: 'óra', decimals: 1 },
    ],
    links: [{ label: 'Fűnyíró szervizműveletei', url: '#mower' }],
  },
  {
    id: 'system', title: 'Rendszer', icon: 'mdi:shield-check-outline',
    items: [
      { entity: 'binary_sensor.backup_stale', name: 'Automatikus mentés', states: { off: 'Naprakész', on: 'Elavult' }, summary: true,
        due_states: ['on'], task: 'Ellenőrizd az automatikus mentést', priority: 'critical', url: '#backups' },
      { entity: 'sensor.backup_age', name: 'Utolsó sikeres mentés', format: 'number', unit: 'órája', decimals: 1 },
    ],
    list: { title: 'TLS tanúsítványok', items: [
      { entity: 'sensor.media_tls', name: 'Médiaszerver' },
      { entity: 'sensor.home_tls', name: 'Home Assistant' },
      { entity: 'sensor.storage_tls', name: 'Fájlszerver' },
      { entity: 'sensor.proxy_tls', name: 'Proxy' },
    ].map(item => ({ ...item, format: 'number', unit: 'nap', critical_below: 14, below: 30, priority: 'planned', task: 'Ellenőrizd a tanúsítvány lejáratát' })) },
    links: [
      { label: 'Rendszerfrissítések', url: '#updates' },
      { label: 'Értesítési lefedettség', url: '#coverage' }, { label: 'Aktív jelzések', url: '#notifications' },
    ],
  },
];

const battery = (state: number, name: string, area: string, platform = 'matter'): EntityDefinition =>
  ({ state, area, platform, attributes: { device_class: 'battery', unit_of_measurement: '%', friendly_name: name } });
const states: Record<string, EntityDefinition> = {
  'sensor.pre_filter': { state: 0 },
  'sensor.general_collection': { state: '2 days', attributes: { daysTo: 2 } },
  'sensor.plastic_collection': { state: '2 days', attributes: { daysTo: 2 } },
  'sensor.paper_collection': { state: 'unknown' },
  'sensor.organic_collection': { state: 'unknown' },
  'input_boolean.bins_out': { state: 'off' },
  'input_boolean.watering_due': { state: 'on' },
  'input_button.watered': { state: '2026-12-22T15:42:39Z' },
  'binary_sensor.tank_empty': { state: 'off' },
  'sensor.hepa_filter': { state: 3897 },
  'sensor.carbon_filter': { state: 3897 },
  'sensor.humidifier_wick': { state: 3897 },
  'sensor.blade_hours': { state: 39.3 },
  'update.mower': { state: 'off' },
  'sensor.work_hours': { state: 373.9 },
  'binary_sensor.backup_stale': { state: 'off' },
  'sensor.backup_age': { state: 15.8 },
  'sensor.media_tls': { state: 77 },
  'sensor.home_tls': { state: 48 },
  'sensor.storage_tls': { state: 'unavailable' },
  'sensor.proxy_tls': { state: 77 },
  'sensor.kitchen_remote': battery(30, 'Konyhai távirányító', 'Konyha'),
  'sensor.desk_remote': battery(42, 'Dolgozói távirányító', 'Dolgozó'),
  'sensor.hall_motion': battery(86, 'Előszobai mozgásérzékelő', 'Előszoba'),
  'sensor.phone': battery(8, 'Telefon', '', 'mobile_app'),
  'sensor.simulated_charge': battery(3, 'Szimulált akkumulátor', ''),
};

const many = { ...states, 'binary_sensor.backup_stale': { state: 'on' }, 'sensor.home_tls': { state: 8 },
  'sensor.blade_hours': { state: 51 }, 'update.mower': { state: 'on' }, 'sensor.desk_remote': battery(11, 'Dolgozói távirányító', 'Dolgozó') };

function page(definitions: Record<string, EntityDefinition>, width: number, onCall?: (call: ServiceCall) => void) {
  return html`<style>
    .maintenance-demo { box-sizing:border-box; width:100%; min-height:100vh; padding:16px 8px 48px;
      color:#e4ebf3;background:#0c131b;font-family:system-ui,sans-serif;
      --primary-text-color:#e4ebf3;--secondary-text-color:#a6b0bd;--primary-background-color:#0c131b;
      --ha-card-background:#162431;--card-background-color:#162431;--primary-color:#299eff;
      --warning-color:#ffbc76;--error-color:#ff858a;--success-color:#4dccaa;
    }
    .maintenance-demo > luma-maintenance-card { max-width:${width}px; margin-inline:auto; }
  </style><div class="maintenance-demo"><luma-maintenance-card ${ref(node => {
    if (!node) return;
    const card = node as LumaMaintenanceCard;
    card.setConfig({ type: 'custom:luma-maintenance-card', groups });
    card.hass = createMockHass(definitions, onCall);
    card.hass.locale = { language: 'hu' };
    card.hass.config = { time_zone: 'Europe/Budapest' };
  })}></luma-maintenance-card></div>`;
}

export const Overview: Story = { render: () => page(states, 1100) };
export const Mobile: Story = { render: () => page(states, 390) };
export const Busy: Story = { render: () => page(many, 1100) };
export const DataPending: Story = { render: () => page({}, 390) };

export const Interactions: Story = {
  render: () => page(states, 650, call => document.dispatchEvent(new CustomEvent('maintenance-demo-call', { detail: call }))),
  play: async ({ canvasElement }) => {
    const root = await waitFor(() => {
      const shadow = canvasElement.querySelector('luma-maintenance-card')?.shadowRoot;
      if (!shadow?.querySelector('.group')) throw new Error('Waiting for maintenance overview');
      return shadow;
    });
    const check = () => root.querySelector<HTMLButtonElement>('.task-row button.solid:enabled')!;
    const calls: ServiceCall[] = [];
    const capture = (event: Event) => calls.push((event as CustomEvent<ServiceCall>).detail);
    document.addEventListener('maintenance-demo-call', capture);
    try {
      check().click();
      await waitFor(() => expect(root.querySelector('.confirm')).toBeVisible());
      await expect(calls).toHaveLength(0);
      root.querySelector<HTMLButtonElement>('.confirm button')!.click();
      await waitFor(() => expect(root.querySelector('.confirm')).toBeNull());
      check().click();
      const confirm = await waitFor(() => {
        const button = root.querySelector<HTMLButtonElement>('.confirm button.solid');
        if (!button) throw new Error('Waiting for confirmation');
        return button;
      });
      confirm.click();
      await waitFor(() => expect(root.querySelector('.feedback')?.textContent).toBe('Rögzítve'));
      await expect(calls).toEqual([{ domain: 'input_button', service: 'press', data: undefined, target: { entity_id: 'input_button.watered' } }]);
      const trigger = root.querySelectorAll<HTMLButtonElement>('.group-button')[3];
      trigger.click();
      const sheet = root.querySelector('luma-bottom-sheet')!;
      const dialog = await waitFor(() => {
        const open = sheet.shadowRoot?.querySelector('dialog[open]');
        if (!open) throw new Error('Waiting for system details');
        return open;
      });
      const names = [...sheet.querySelectorAll('.detail-row .name')].map(row => row.textContent);
      await expect(names.indexOf('Home Assistant')).toBeLessThan(names.indexOf('Médiaszerver'));
      await expect(names.at(-1)).toBe('Fájlszerver');
      dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
      await waitFor(() => expect(root.activeElement).toBe(trigger));
    } finally {
      document.removeEventListener('maintenance-demo-call', capture);
    }
  },
};

const binsDue = {
  ...states,
  'input_boolean.watering_due': { state: 'off' },
  'sensor.general_collection': { state: '1 day', attributes: { daysTo: 1 } },
  'sensor.plastic_collection': { state: '1 day', attributes: { daysTo: 1 } },
};

export const WasteDue: Story = {
  render: () => page(binsDue, 1100, call => document.dispatchEvent(new CustomEvent('maintenance-demo-call', { detail: call }))),
};

export const CollectionAndBatteryLinks: Story = {
  ...WasteDue,
  play: async ({ canvasElement }) => {
    const card = await waitFor(() => {
      const element = canvasElement.querySelector<LumaMaintenanceCard>('luma-maintenance-card');
      if (!element?.shadowRoot?.querySelector('.waste-link')) throw new Error('Waiting for maintenance overview');
      return element;
    });
    const root = card.shadowRoot!;
    const calls: ServiceCall[] = [];
    const capture = (event: Event) => calls.push((event as CustomEvent<ServiceCall>).detail);
    document.addEventListener('maintenance-demo-call', capture);
    const sheet = root.querySelector('luma-bottom-sheet')!;
    const dialog = () => sheet.shadowRoot?.querySelector<HTMLDialogElement>('dialog[open]');
    const before = window.location.href;
    try {
      root.querySelector<HTMLButtonElement>('.waste-link')!.click();
      await waitFor(() => expect(dialog()).toBeVisible());
      await expect(window.location.hash).toBe('#waste');
      await expect(sheet.querySelector('.waste-main')?.textContent).toContain('Kommunális · Műanyag');
      await expect(sheet.querySelector('.waste-list')?.textContent?.match(/Nincs dátum/g)).toHaveLength(2);
      sheet.querySelector<HTMLButtonElement>('.waste-main .solid')!.click();
      await waitFor(() => expect(sheet.querySelector('.confirm')).toBeVisible());
      await expect(calls).toHaveLength(0);
      sheet.querySelector<HTMLButtonElement>('.confirm .solid')!.click();
      await waitFor(() => expect(sheet.querySelector('.feedback')?.textContent).toBe('Rögzítve'));
      await expect(calls).toEqual([{ domain: 'input_boolean', service: 'turn_on', data: undefined, target: { entity_id: 'input_boolean.bins_out' } }]);
      const hass = card.hass!;
      const helper = hass.states['input_boolean.bins_out'];
      card.hass = { ...hass, states: { ...hass.states, [helper.entity_id]: { ...helper, state: 'on' } } };
      await waitFor(() => expect(sheet.querySelector('.done')?.textContent).toBe('Kukák kihelyezve'));
      await expect(root.querySelector('.task-list')?.textContent).not.toContain('Kiraktam');
      dialog()?.dispatchEvent(new Event('cancel', { cancelable: true }));
      await waitFor(() => expect(dialog()).toBeNull());
      await expect(window.location.hash).toBe('');
      history.replaceState(history.state, '', '#battery');
      window.dispatchEvent(new Event('location-changed'));
      await waitFor(() => expect(dialog()).toBeVisible());
      await expect(sheet.querySelector('.sheet-list')?.textContent).not.toMatch(/Szimulált|Telefon/);
      await expect(sheet.querySelector('.sheet-list')?.textContent).toContain('Konyhai távirányító');
      dialog()?.dispatchEvent(new Event('cancel', { cancelable: true }));
      await waitFor(() => expect(dialog()).toBeNull());
    } finally {
      history.replaceState(history.state, '', before);
      document.removeEventListener('maintenance-demo-call', capture);
    }
  },
};
