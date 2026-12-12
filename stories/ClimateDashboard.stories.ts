import type { Meta, StoryObj } from '@storybook/web-components-vite';
import '../src/index';
import { createMockHass } from '../storybook/mock-hass';
import type { LovelaceCard } from '../src/types';
import type { EntityDefinition } from '../storybook/mock-hass';

const meta: Meta = { title: 'Design review/Climate dashboard' };
export default meta;

const heading = (heading: string, icon: string, description?: string) =>
  ({ type: 'custom:luma-heading-card', heading, icon, description });
const metric = (entity: string, name: string, icon: string) =>
  ({ type: 'custom:luma-metric-card', display: 'compact', entity, name, icon });
const layout = (cards: Record<string, unknown>[], columns = 1, tablet_columns = 1, mobile_columns = 1) =>
  ({ type: 'custom:luma-layout-card', cards, columns, tablet_columns, mobile_columns });

const rooms = [
  ['living', 'Nappali', 'mdi:sofa', 21.7, 22],
  ['bedroom', 'Hálószoba', 'mdi:bed-king', 21.5, 21],
  ['child', 'Gyerekszoba', 'mdi:teddy-bear', 21, 21.5],
  ['office', 'Dolgozó', 'mdi:desk', 21.2, 21],
] as const;
const hvac_modes = ['off', 'cool', 'heat', 'dry', 'fan_only', 'auto'];

function preview(active: boolean, missing = false) {
  const entities: Record<string, EntityDefinition> = {
    'sensor.indoor': { state: 21.4, attributes: { unit_of_measurement: '°C' } },
    'sensor.outdoor': { state: 3, attributes: { unit_of_measurement: '°C' } },
    'sensor.humidity': { state: 49, attributes: { unit_of_measurement: '%' } },
    'binary_sensor.burner': { state: missing ? 'unavailable' : active ? 'on' : 'off' },
    'binary_sensor.heating': { state: active ? 'on' : 'off' },
    'binary_sensor.connection': { state: missing ? 'off' : 'on' },
    'binary_sensor.pump': { state: 'off' },
    'sensor.tank': { state: 52, attributes: { unit_of_measurement: '°C' } },
    'climate.ac': {
      state: missing ? 'unavailable' : 'off',
      attributes: { hvac_modes, current_temperature: 21.7, temperature: 23 },
    },
  };
  for (const [id, , , current_temperature, temperature] of rooms) {
    entities[`climate.${id}`] = {
      state: missing && id === 'child' ? 'unavailable' : 'heat',
      attributes: { current_temperature, temperature, hvac_action: active && id === 'living' ? 'heating' : 'idle' },
    };
  }
  const history = {
    type: 'custom:luma-history-card', title: 'Benti átlag és időjárás',
    series: [{ entity: 'sensor.indoor', name: 'Benti átlag' }, { entity: 'sensor.outdoor', name: 'Kint' }],
  };
  const cards = [
    {
      type: 'custom:luma-hero-card', name: 'Fűtés és hűtés', icon: 'mdi:home-thermometer-outline',
      subtitle: 'Szobahőmérséklet és aktuális rendszerállapot',
      chips: [
        { entity: 'binary_sensor.burner', name: 'Kazánégő', icon: 'mdi:gas-burner', state_map: { on: 'Működik', off: 'Áll', unavailable: 'Nincs adat' } },
        { entity: 'binary_sensor.heating', state: 'on', name: 'Fűtési kör aktív', icon: 'mdi:radiator', show_state: false },
      ],
      banners: [{ entity: 'binary_sensor.connection', state: 'off', name: 'Ellenőrizd az OpenTherm kapcsolatot', icon: 'mdi:lan-disconnect', show_state: false }],
    },
    layout([metric('sensor.indoor', 'Benti átlag', 'mdi:home-thermometer'), metric('sensor.outdoor', 'Kint', 'mdi:thermometer'), metric('sensor.humidity', 'Benti pára', 'mdi:water-percent')], 3, 3, 3),
    layout([
      layout([
        heading('Szobai fűtés', 'mdi:radiator', 'A termosztát jelzi, melyik szoba kér fűtést.'),
        layout(rooms.map(([id, name, icon]) => ({ type: 'custom:luma-climate-card', variant: 'thermostat', entity: `climate.${id}`, name, icon })), 2, 2),
      ]),
      layout([
        heading('Klíma', 'mdi:air-conditioner', 'Mód és célhőmérséklet.'),
        { type: 'custom:luma-climate-card', variant: 'compact', entity: 'climate.ac', name: 'Nappali klíma', modes: hvac_modes.map(mode => ({ mode })) },
      ]),
    ], 2),
    heading('Részletek', 'mdi:chart-box-outline', 'Trendek, kazánüzem és melegvíz.'),
    {
      type: 'custom:luma-tab-card',
      tabs: [
        { name: 'Trendek', icon: 'mdi:chart-line', card: history },
        { name: 'Kazán', icon: 'mdi:water-boiler', card: layout([metric('binary_sensor.burner', 'Égő', 'mdi:gas-burner'), metric('binary_sensor.connection', 'OpenTherm', 'mdi:lan-connect')], 2, 2) },
        { name: 'Melegvíz', icon: 'mdi:faucet', card: layout([metric('binary_sensor.pump', 'Cirkulációs pumpa', 'mdi:pump'), metric('sensor.tank', 'HMV-tároló', 'mdi:water-thermometer')], 2, 2) },
      ],
    },
  ];
  const page = document.createElement('luma-layout-card') as LovelaceCard;
  page.style.width = 'min(1180px, calc(100vw - 32px))';
  page.setConfig({ ...layout(cards), gap: 12 });
  page.hass = createMockHass(entities);
  return page;
}

export const Standby: StoryObj = { render: () => preview(false) };
export const Heating: StoryObj = { render: () => preview(true) };
export const MissingData: StoryObj = { render: () => preview(false, true) };
