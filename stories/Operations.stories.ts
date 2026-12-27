import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, waitFor } from 'storybook/test';
import '../src/index';
import { createMockHass, type ServiceCall } from '../storybook/mock-hass';
import type { LumaOperationCard } from '../src/cards/luma-operation-card';
import type { OperationConfig } from '../src/operation';

const meta: Meta = { title: 'Patterns/Equipment operations', parameters: { layout: 'fullscreen' } };
export default meta;
type Story = StoryObj;

const cleaning: OperationConfig = {
  type: 'custom:luma-operation-card', name: 'Saros 10R', icon: 'mdi:robot-vacuum',
  states: [
    { label: 'Dokkolva', icon: 'mdi:home-battery-outline', when: [{ entity: 'vacuum.demo', state: 'docked' }] },
    { label: 'Takarítás folyamatban', icon: 'mdi:robot-vacuum', tone: 'active', moving: true, when: [{ entity: 'vacuum.demo', state: 'cleaning' }] },
    { label: 'A robot nem érhető el', icon: 'mdi:lan-disconnect', tone: 'error' },
  ],
  readings: [
    { label: 'Akkumulátor', entity: 'sensor.battery', decimals: 0 },
    { label: 'Tisztítás', entity: 'select.mode', control: 'select', state_map: { vacuum: 'Porszívózás', vac_and_mop: 'Porszívózás és felmosás' } },
  ],
  progress: { entity: 'sensor.progress', when: [{ entity: 'vacuum.demo', state: 'cleaning' }] },
  actions: [
    { label: 'Takarítás indítása', icon: 'mdi:play', primary: true, confirm: 'Indítod a takarítást?',
      when: [{ entity: 'vacuum.demo', state: 'docked' }],
      action: { action: 'perform-action', perform_action: 'vacuum.start', target: { entity_id: 'vacuum.demo' } } },
    { label: 'Szünet', icon: 'mdi:pause', primary: true, when: [{ entity: 'vacuum.demo', state: 'cleaning' }],
      action: { action: 'perform-action', perform_action: 'vacuum.pause', target: { entity_id: 'vacuum.demo' } } },
  ],
};

const winter: OperationConfig = {
  type: 'custom:luma-operation-card', name: 'Öntözés állapota', icon: 'mdi:sprinkler',
  states: [
    { label: 'Téli üzemmód', icon: 'mdi:snowflake', note: 'Az ütemezések és az értesítések szünetelnek.',
      when: [{ entity: 'input_boolean.winter', state: 'on' }] },
    { label: 'Beszivárgási szünet', icon: 'mdi:water-clock', tone: 'active' },
  ],
  actions: [
    { label: 'Öntözés indítása', when: [{ entity: 'input_boolean.winter', state: 'off' }], confirm: 'Elindítod az öntözést?',
      action: { action: 'perform-action', perform_action: 'button.press', target: { entity_id: 'button.irrigate' } } },
  ],
};

const entities = {
  'sensor.battery': { state: 100, attributes: { unit_of_measurement: '%' } },
  'vacuum.demo': { state: 'docked' },
  'sensor.progress': { state: 42, attributes: { unit_of_measurement: '%' } },
  'select.mode': { state: 'vac_and_mop', attributes: { options: ['vacuum', 'vac_and_mop'] } },
  'input_boolean.winter': { state: 'on' },
  'button.irrigate': { state: 'unknown' },
};

function page(config: OperationConfig, onCall?: (call: ServiceCall) => void) {
  return html`<div style="width:min(520px,calc(100% - 24px));margin:16px auto;">
    <luma-operation-card ${ref(node => {
      if (!node) return;
      const card = node as LumaOperationCard;
      card.setConfig(config);
      card.hass = createMockHass(entities, onCall);
      card.hass.locale = { language: 'hu' };
    })}></luma-operation-card></div>`;
}

export const Cleaning: Story = {
  render: () => page(cleaning, call => document.dispatchEvent(new CustomEvent('luma-operation-demo', { detail: call }))),
  play: async ({ canvasElement }) => {
    const card = await waitFor(() => {
      const match = canvasElement.querySelector<LumaOperationCard>('luma-operation-card');
      if (!match?.shadowRoot?.querySelector('select')) throw new Error('Waiting for operation card');
      return match;
    });
    const root = card.shadowRoot!;
    const calls: ServiceCall[] = [];
    const capture = (event: Event) => calls.push((event as CustomEvent<ServiceCall>).detail);
    document.addEventListener('luma-operation-demo', capture);
    try {
      await expect(root.querySelector('select')?.value).toBe('vac_and_mop');
      await expect(root.querySelector('progress')).toBeNull();
      root.querySelector<HTMLButtonElement>('.primary')!.click();
      await waitFor(() => expect(root.querySelector('.confirmation')).toBeVisible());
      await expect(calls).toHaveLength(0);
      root.querySelector<HTMLButtonElement>('.confirmation .primary')!.click();
      await waitFor(() => expect(calls[0]?.service).toBe('start'));
      const hass = card.hass!;
      const vacuum = hass.states['vacuum.demo'];
      card.hass = { ...hass, states: { ...hass.states, [vacuum.entity_id]: { ...vacuum, state: 'cleaning' } } };
      await waitFor(() => expect(root.querySelector('progress')?.value).toBe(42));
      await expect(root.querySelector('.primary')?.textContent?.trim()).toBe('Szünet');
      card.hass = { ...hass, states: { ...hass.states, [vacuum.entity_id]: { ...vacuum, state: 'unavailable' } } };
      await waitFor(() => expect(root.querySelector('.actions')).toBeNull());
      await expect(root.querySelector('progress')).toBeNull();
    } finally { document.removeEventListener('luma-operation-demo', capture); }
  },
};

export const WinterIrrigation: Story = { render: () => page(winter) };
