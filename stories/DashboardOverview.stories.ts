import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, waitFor } from 'storybook/test';
import '../src/index';
import { renderCard } from '../storybook/render-card';
import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { createMockHass, type ServiceCall } from '../storybook/mock-hass';
import type { LovelaceCard } from '../src/types';
import type { LumaHomeHeroCard } from '../src/cards/luma-home-hero-card';
import type { LumaGateCard } from '../src/cards/luma-gate-card';
import type { LumaGateGroupCard } from '../src/cards/luma-gate-group-card';
import type { LumaBottomSheet } from '../src/components/luma-bottom-sheet';

const meta:Meta={title:'Design review/Dashboard overview'};
export default meta;
type Story=StoryObj;
const states={
 'weather.home':{state:'cloudy',attributes:{temperature:12,temperature_unit:'°C'}},
 'sensor.temperature':{state:21.5,attributes:{unit_of_measurement:'°C'}},
 'sensor.humidity':{state:48,attributes:{unit_of_measurement:'%'}},
 'sensor.solar':{state:4.8,attributes:{unit_of_measurement:'kWh'}},
 'sensor.forecast':{state:6,attributes:{unit_of_measurement:'kWh'}},
 'light.living_room':{state:'on'},
 'cover.blind':{state:'closed'},
 'cover.garage':{state:'closed'},
 'sensor.mower':{state:'Docked'},
 'sensor.irrigation':{state:'Idle'},
 'vacuum.robot':{state:'docked'},
 'sensor.robot_battery':{state:100,attributes:{unit_of_measurement:'%'}},
 'calendar.family':{state:'off',attributes:{message:'Family gathering',start_time:'2026-12-03 10:00:00'}},
 'todo.shopping':{state:3},
};
export const Overview:Story={render:()=>renderCard('custom:luma-dashboard-grid-card',{
 columns:4,tablet_columns:2,mobile_columns:1,items:[
  {span:4,tablet_span:2,card:{type:'custom:luma-home-heading-card',weather_entity:'weather.home',name:'Alex'}},
  {span:2,tablet_span:2,card:{type:'custom:luma-home-hero-card',weather_entity:'weather.home',display:'summary'}},
  {card:{type:'custom:luma-comfort-card',display:'dashboard',temperature_entity:'sensor.temperature',humidity_entity:'sensor.humidity'}},
  {card:{type:'custom:luma-gate-group-card',name:'Access',gates:[{entity:'cover.garage',name:'Garage',kind:'cover'}]}},
  {span:4,tablet_span:2,card:{type:'custom:luma-room-strip-card',name:'Rooms',rooms:[{name:'Living room',icon:'mdi:sofa',temperature_entity:'sensor.temperature',humidity_entity:'sensor.humidity',light_entity:'light.living_room',cover_entity:'cover.blind'}]}},
  {card:{type:'custom:luma-metric-group-card',name:'Garden and cleaning',items:[{entity:'sensor.mower',name:'Mower',icon:'mdi:robot-mower'},{entity:'sensor.irrigation',name:'Irrigation',icon:'mdi:sprinkler'},{entity:'vacuum.robot',name:'Robot vacuum',icon:'mdi:robot-vacuum',secondary_entity:'sensor.robot_battery',secondary_prefix:'Battery: ',secondary_suffix:'%'}]}},
  {card:{type:'custom:luma-metric-card',name:'Solar today',display:'dashboard',entity:'sensor.solar',secondary_entity:'sensor.forecast',secondary_prefix:'Forecast: ',comparison_visual:true,icon:'mdi:solar-panel'}},
  {card:{type:'custom:luma-agenda-card',calendar_entities:['calendar.family'],todo_entity:'todo.shopping',calendar_card:{type:'entities',entities:['calendar.family']},todo_card:{type:'entities',entities:['todo.shopping']}}},
 ]},states,1200)};

// Visual design study: the reminder is deliberately mocked and does not change HA data.
export const ReminderAsSeparateRow:Story={render:()=>html`
 <style>
  .reminder-demo{box-sizing:border-box;width:1380px;max-width:calc(100vw - 32px);padding:28px;background:#0d141c;color:#c1c8d3;font-family:system-ui,sans-serif;--primary-text-color:#c1c8d3;--secondary-text-color:#929eac;--ha-card-background:#17222e;--card-background-color:#17222e;--primary-background-color:#0d141c;--primary-color:#289dff;--success-color:#00ba83;--warning-color:#ffa456;--error-color:#f46b6b}
  .reminder-demo *{box-sizing:border-box}.reminder-heading{margin:0 0 18px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#929eac}.reminder-layout{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr);gap:14px}.reminder-layout>luma-home-hero-card,.reminder-layout>luma-comfort-card,.reminder-layout>luma-gate-group-card{display:block;min-width:0}.reminder-bar{grid-column:1/-1;display:flex;align-items:center;gap:14px;min-height:60px;padding:10px 14px;border:1px solid #554433;border-radius:16px;background:linear-gradient(100deg,#292723,#19212a);font-size:13px}.reminder-icon{display:grid;place-items:center;width:36px;height:36px;border-radius:11px;background:#493429;color:#ffad63;font-size:19px;flex:none}.reminder-copy{display:flex;align-items:baseline;gap:12px;flex:1;min-width:0}.reminder-title{font-weight:700;color:#ffad63}.reminder-detail{font-weight:550}.reminder-button{border:0;border-radius:10px;padding:10px 16px;background:#513d2d;color:#ffad63;font:inherit;font-weight:700;cursor:pointer}.reminder-note{margin:24px 0 0;color:#929eac;font-size:12px}
  @media(max-width:800px){.reminder-layout{grid-template-columns:1fr 1fr}.reminder-layout>luma-home-hero-card{grid-column:1/-1}.reminder-bar{grid-column:1/-1}}
  @media(max-width:520px){.reminder-layout{grid-template-columns:1fr}.reminder-layout>luma-home-hero-card,.reminder-bar{grid-column:1}.reminder-copy{align-items:flex-start;flex-direction:column;gap:2px}.reminder-bar{gap:10px}.reminder-button{padding:10px}}
 </style>
 <section class="reminder-demo">
  <div class="reminder-heading">Külön sáv · aktív emlékeztető</div>
  <div class="reminder-layout">
   <luma-home-hero-card ${ref(node=>{if(node){const c=node as HTMLElement&LovelaceCard;c.setConfig({type:'custom:luma-home-hero-card',weather_entity:'weather.home',display:'summary',alarm_entity:'alarm_control_panel.home',active_label:'aktív világítás',active:{include:[{domain:'light',state:'on'}]},active_action:{action:'none'}});c.hass=createMockHass({...states,'alarm_control_panel.home':{state:'armed_night'}});}})}></luma-home-hero-card>
   <luma-comfort-card ${ref(node=>{if(node){const c=node as HTMLElement&LovelaceCard;c.setConfig({type:'custom:luma-comfort-card',display:'dashboard',temperature_entity:'sensor.temperature',humidity_entity:'sensor.humidity'});c.hass=createMockHass(states);}})}></luma-comfort-card>
   <luma-gate-group-card ${ref(node=>{if(node){const c=node as HTMLElement&LovelaceCard;c.setConfig({type:'custom:luma-gate-group-card',name:'Bejutás',gates:[{entity:'cover.garage',name:'Garázs',kind:'cover'},{entity:'cover.gate',name:'Nagykapu',kind:'cover'}]});c.hass=createMockHass({...states,'cover.gate':{state:'closed'}});}})}></luma-gate-group-card>
   <div class="reminder-bar"><div class="reminder-icon" aria-hidden="true">♻</div><div class="reminder-copy"><span class="reminder-title">Hulladék</span><span class="reminder-detail">Holnap · Kommunális + Műanyag</span></div><button class="reminder-button" type="button" aria-label="Példa: kész">Kész</button></div>
  </div>
  <p class="reminder-note">Helyi látványterv · a gomb nem vezérel valódi eszközt</p>
 </section>`};

const noticeHero={type:'custom:luma-home-hero-card',weather_entity:'weather.home',alarm_entity:'alarm_control_panel.home',active_label:'aktív világítás',active:{include:[{domain:'light',state:'on'}]},active_action:{action:'none'},waste_entity:'sensor.waste_days',waste_ack_entity:'input_boolean.waste_done',waste_items:[{entity:'sensor.general_waste',name:'Kommunális'},{entity:'sensor.plastic_waste',name:'Műanyag'}],waste_days:2,waste_path:'#waste'};
const noticeStates={...states,'alarm_control_panel.home':{state:'armed_night'},'sensor.waste_days':{state:1},'input_boolean.waste_done':{state:'off'},'sensor.general_waste':{state:1,attributes:{daysTo:1}},'sensor.plastic_waste':{state:1,attributes:{daysTo:1}}};
const overviewPolicy = 'storybook-home-overview';
window.lumaAttentionPolicies = {
  ...window.lumaAttentionPolicies,
  [overviewPolicy]: {
    version: 1, revision: 'Home overview fixture',
    rules: [{ id: 'demo-fault', entity: 'binary_sensor.demo_fault', state: 'on', message: 'Example home fault' }],
  },
};

const summaryStory = (width: number): Story => ({
  render: () => renderCard('custom:luma-home-hero-card', {
    ...noticeHero, display: 'summary', mobile_home: true, banners_location: 'separate', attention_policy: overviewPolicy,
  }, { ...noticeStates, 'binary_sensor.demo_fault': { state: 'off' } }, width),
  play: async ({ canvasElement }) => {
    const hero = await waitFor(() => {
      const card = canvasElement.querySelector('luma-story-host')?.shadowRoot?.querySelector<LumaHomeHeroCard>('luma-home-hero-card');
      if (!card?.shadowRoot?.querySelector('.attention')) throw Error('Waiting for the home overview');
      return card;
    });
    const root = hero.shadowRoot!;
    await expect(root.querySelector('h2.summary-title')).toBeVisible();
    const attention = root.querySelector<HTMLButtonElement>('.attention')!;
    const alertText = () => attention.getAttribute('aria-label');
    const clearLabel = /^(No alerts|Nincs jelzés)$/;
    await expect(alertText()).toMatch(clearLabel);
    await expect(root.querySelector('.top')?.textContent?.match(/No (?:system|active|alerts)|Nincs (?:aktív|rendszerjelzés|jelzés)/gi)).toHaveLength(1);

    const hass = hero.hass!;
    const state = hass.states['binary_sensor.demo_fault'];
    hero.hass = { ...hass, states: { ...hass.states, [state.entity_id]: { ...state, state: 'on' } } };
    await waitFor(() => expect(alertText()).toMatch(/^1 (issue|ügy)$/));
    attention.click();
    const sheet = () => root.querySelector('luma-attention-card')?.shadowRoot?.querySelector('luma-bottom-sheet')?.shadowRoot;
    const dialog = await waitFor(() => {
      const open = sheet()?.querySelector<HTMLDialogElement>('dialog[open]');
      if (!open) throw Error('Waiting for alert details');
      return open;
    });
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    await waitFor(() => expect(attention.getAttribute('aria-expanded')).toBe('false'));
    hero.hass = hass;
    await waitFor(() => expect(alertText()).toMatch(clearLabel));
  },
});
export const HomeOverviewStatus = summaryStory(620);
export const HomeOverviewStatusMobile = summaryStory(390);

const realNoticeLayout=(mode:'active'|'clear'|'multiple')=>renderCard('custom:luma-dashboard-grid-card',{columns:4,tablet_columns:2,mobile_columns:1,items:[
 {span:2,tablet_span:2,card:{...noticeHero,display:'summary',banners_location:'separate'}},
 {card:{type:'custom:luma-comfort-card',display:'dashboard',temperature_entity:'sensor.temperature',humidity_entity:'sensor.humidity'}},
 {card:{type:'custom:luma-gate-group-card',name:'Bejutás',gates:[{entity:'cover.garage',name:'Garázs',kind:'cover'}]}},
 {span:4,tablet_span:2,card:{...noticeHero,display:'notices',...(mode==='multiple'?{banners:[{entity:'sensor.irrigation',label:'Öntözés',state:'Idle',state_label:'Aktív program',icon:'mdi:sprinkler',color:'var(--primary-color)',tap_action:{action:'more-info'}}]}:{})}},
 {span:4,tablet_span:2,card:{type:'custom:luma-room-strip-card',name:'Szobák',rooms:[{name:'Nappali',icon:'mdi:sofa',temperature_entity:'sensor.temperature',light_entity:'light.living_room',cover_entity:'cover.blind'}]}},
]},mode==='clear'?{...noticeStates,'input_boolean.waste_done':{state:'on'}}:noticeStates,1400);
export const WorkingNotice:Story={render:()=>realNoticeLayout('active')};
export const WorkingNoticeEmpty:Story={render:()=>realNoticeLayout('clear')};
export const WorkingNoticeMultiple:Story={render:()=>realNoticeLayout('multiple')};

const bareGrid=(config:Record<string,unknown>, entities:Parameters<typeof createMockHass>[0])=>html`<div style="width:min(1200px,calc(100vw - 32px));box-sizing:border-box"><luma-dashboard-grid-card ${ref(node=>{if(node){const c=node as HTMLElement&LovelaceCard;c.setConfig({type:'custom:luma-dashboard-grid-card',...config});c.hass=createMockHass(entities);}})}></luma-dashboard-grid-card></div>`;
export const ResponsiveMobileHome:Story={
 args:{mobileGap:8},
 argTypes:{mobileGap:{control:'radio',options:[8,14]}},
 globals:{locale:'hu'},
 render:({mobileGap})=>bareGrid({columns:4,tablet_columns:2,mobile_columns:2,gap:14,mobile_gap:mobileGap,items:[
 {span:4,tablet_span:2,mobile_span:2,mobile_order:1,card:{type:'custom:luma-home-heading-card',weather_entity:'weather.home',name:'Dávid'}},
 {span:2,tablet_span:2,mobile_span:2,mobile_order:2,card:{...noticeHero,display:'summary',banners_location:'separate',mobile_home:true}},
 {mobile_order:4,card:{type:'custom:luma-comfort-card',name:'Komfort',display:'dashboard',mobile_home:true,temperature_entity:'sensor.temperature',humidity_entity:'sensor.humidity',pm25_entity:'sensor.pm25',heating_entity:'sensor.heating',tap_action:{action:'navigate',navigation_path:'#comfort'}}},
 {mobile_order:5,card:{type:'custom:luma-gate-group-card',name:'Bejutás',mobile_home:true,gates:[{entity:'cover.garage',name:'Garázs',kind:'cover'},{entity:'cover.gate',name:'Nagykapu',kind:'cover'}]}},
 {span:4,tablet_span:2,mobile_span:2,mobile_order:3,card:{...noticeHero,display:'notices'}},
 {span:4,tablet_span:2,mobile_span:2,mobile_order:6,card:{type:'custom:luma-room-strip-card',name:'Szobák',mobile_home:true,tap_action:{action:'navigate',navigation_path:'#rooms'},rooms:[{name:'Nappali',icon:'mdi:sofa',temperature_entity:'sensor.temperature',humidity_entity:'sensor.humidity',light_entity:'light.living_room',cover_entity:'cover.blind',path:'#living'},{name:'Hálószoba',icon:'mdi:bed',temperature_entity:'sensor.bedroom',humidity_entity:'sensor.humidity',light_entity:'light.bedroom',cover_entity:'cover.blind',path:'#bedroom'},{name:'Zsombor szobája',icon:'mdi:teddy-bear',temperature_entity:'sensor.bedroom',light_entity:'light.bedroom',cover_entity:'cover.blind',path:'#child'},{name:'Dolgozó',icon:'mdi:desktop-tower',temperature_entity:'sensor.bedroom',light_entity:'light.bedroom',cover_entity:'cover.blind',path:'#office'}]}},
 {mobile_span:1,mobile_order:7,card:{type:'custom:luma-metric-group-card',name:'Kert és takarítás',items:[{entity:'sensor.mower',name:'Fűnyíró',icon:'mdi:robot-mower'},{entity:'sensor.irrigation',name:'Öntözés',icon:'mdi:sprinkler'},{entity:'vacuum.robot',name:'Robotporszívó',icon:'mdi:robot-vacuum'}]}},
 {mobile_span:1,mobile_order:8,card:{type:'custom:luma-metric-card',name:'Napenergia',display:'dashboard',entity:'sensor.solar',secondary_entity:'sensor.forecast',comparison_visual:true,icon:'mdi:solar-panel'}},
 {mobile_span:2,mobile_order:9,card:{type:'custom:luma-agenda-card',name:'Napirend',calendar_entities:['calendar.family'],todo_entity:'todo.shopping',calendar_card:{type:'entities',entities:['calendar.family']},todo_card:{type:'entities',entities:['todo.shopping']}}}
]},{...noticeStates,'sensor.heating':{state:'heating'},'sensor.pm25':{state:10,attributes:{unit_of_measurement:'µg/m³'}},'sensor.bedroom':{state:21.6,attributes:{unit_of_measurement:'°C'}},'light.bedroom':{state:'off'},'cover.gate':{state:'closed'}})};
const compactPair=(entities:Parameters<typeof createMockHass>[0])=>bareGrid({columns:2,tablet_columns:2,mobile_columns:2,items:[
 {card:{type:'custom:luma-comfort-card',name:'Komfort',display:'dashboard',mobile_home:true,temperature_entity:'sensor.temperature',humidity_entity:'sensor.humidity',pm25_entity:'sensor.pm25',heating_entity:'sensor.heating',tap_action:{action:'navigate',navigation_path:'#comfort'}}},
 {card:{type:'custom:luma-gate-group-card',name:'Bejutás',mobile_home:true,gates:[{entity:'cover.garage',name:'Garázs',kind:'cover'},{entity:'cover.gate',name:'Nagykapu',kind:'cover'}]}}
]},entities);
export const MobileCardsWarning:Story={render:()=>compactPair({...states,'sensor.temperature':{state:27,attributes:{unit_of_measurement:'°C'}},'sensor.pm25':{state:28,attributes:{unit_of_measurement:'µg/m³'}},'sensor.heating':{state:'heating'},'cover.gate':{state:'opening'}})};
export const MobileCardsUnavailable:Story={render:()=>compactPair({...states,'sensor.temperature':{state:'unavailable'},'sensor.pm25':{state:'unavailable'},'cover.gate':{state:'unavailable'}})};

const accessGroup = (width: number): Story => {
  const calls = new WeakMap<LumaGateGroupCard, ServiceCall[]>();
  const gateId = 'cover.driveway';
  return {
    render: () => {
      const card = document.createElement('luma-gate-group-card') as LumaGateGroupCard;
      card.style.width = `min(${width}px, calc(100vw - 32px))`;
      card.setConfig({ type: 'custom:luma-gate-group-card', mobile_home: true, gates: [
        { entity: 'switch.garage_impulse', state_entity: 'binary_sensor.garage_open', kind: 'switch', name: 'Garázs' },
        { entity: gateId, name: 'Nagykapu', pedestrian_entity: 'button.pedestrian' },
      ] });
      const log: ServiceCall[] = [];
      calls.set(card, log);
      card.hass = createMockHass({
        'switch.garage_impulse': { state: 'off' },
        'binary_sensor.garage_open': { state: 'off' },
        [gateId]: { state: 'closed', attributes: { supported_features: 11, current_position: 0 } },
        'button.pedestrian': { state: 'unknown' },
      }, call => log.push(call));
      return card;
    },
    play: async ({ canvasElement }) => {
      const group = canvasElement.querySelector<LumaGateGroupCard>('luma-gate-group-card')!;
      const gates = await waitFor(() => {
        const cards = group.shadowRoot?.querySelectorAll<LumaGateCard>('luma-gate-card');
        if (!cards?.[1]?.shadowRoot?.querySelector('.quick-control')) throw Error('Waiting for gate controls');
        return cards;
      });
      const log = calls.get(group)!;
      await expect(group.getBoundingClientRect().width).toBeCloseTo(Math.min(width, window.innerWidth - 32));
      const [garage, gate] = gates;
      const root = gate.shadowRoot!;
      const button = (selector: string) => root.querySelector<HTMLButtonElement>(selector)!;
      const quick = button('.quick-control');
      const details = button('.gate-details');
      const sheet = root.querySelector<LumaBottomSheet>('luma-bottom-sheet')!;
      const initial = group.hass!;
      const refresh = async (state: string) => {
        group.hass = { ...initial, states: { ...initial.states, [gateId]: { ...initial.states[gateId], state } } };
        await group.updateComplete;
        await gate.updateComplete;
      };
      const tap = async (control: HTMLButtonElement, card = gate) => {
        control.click();
        await card.updateComplete;
      };
      const service = () => log.at(-1)?.service;

      await tap(quick);
      await expect(log).toHaveLength(0);
      await expect(quick.getAttribute('aria-label')).toMatch(/(Open|Nyitás)\?$/);
      await expect(sheet.open).toBe(false);
      await tap(quick);
      await expect(service()).toBe('open_cover');
      await expect(log).toHaveLength(1);

      await tap(quick);
      await refresh('opening');
      await tap(quick);
      await expect(log).toHaveLength(1);
      await expect(quick.getAttribute('aria-label')).toMatch(/(Close|Zárás)\?$/);
      await tap(quick);
      await expect(service()).toBe('close_cover');
      await expect(log).toHaveLength(2);

      await tap(details);
      await waitFor(() => expect(sheet.shadowRoot?.querySelector('dialog[open]')).not.toBeNull());
      await tap(button('[data-command="stop"]'));
      await expect(service()).toBe('stop_cover');
      await expect(log).toHaveLength(3);
      const pedestrian = button('[data-command="walk"]');
      await tap(pedestrian);
      await expect(log).toHaveLength(3);
      await tap(pedestrian);
      await expect(log.at(-1)).toMatchObject({ domain: 'button', service: 'press', target: { entity_id: 'button.pedestrian' } });
      sheet.shadowRoot!.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
      await waitFor(() => expect(details.getAttribute('aria-expanded')).toBe('false'));

      await refresh('unavailable');
      await expect(quick.disabled).toBe(true);
      await expect(details.disabled).toBe(false);
      await refresh('closed');
      const garageControl = garage.shadowRoot!.querySelector<HTMLButtonElement>('.quick-control')!;
      await tap(garageControl, garage);
      await expect(log).toHaveLength(4);
      await tap(garageControl, garage);
      await expect(log.at(-1)).toMatchObject({ domain: 'switch', service: 'toggle', target: { entity_id: 'switch.garage_impulse' } });
    },
  };
};
export const AccessQuickControls = accessGroup(390);
export const AccessQuickControlsMobile = accessGroup(172);

export const WeatherMotion: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => {
    const params = new URLSearchParams(location.search);
    const scenario = params.get('scenario') ?? 'heating';
    const hot = scenario === 'cooling';
    const warning = scenario === 'warning';
    const outside = scenario === 'night' ? 'clear-night' : warning ? 'rainy' : hot ? 'sunny' : 'partlycloudy';
    const date = new Date();
    const day = new Intl.DateTimeFormat('sv-SE', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
    const page = document.createElement('luma-dashboard-grid-card') as LovelaceCard;
    page.style.width = 'min(1200px, calc(100vw - 24px))';
    page.style.margin = '24px auto';
    page.setConfig({
      type: 'custom:luma-dashboard-grid-card', columns: 4, tablet_columns: 2, mobile_columns: 2, gap: 16,
      items: [
        { span: 4, tablet_span: 2, mobile_span: 2, card: { type: 'custom:luma-home-heading-card', weather_entity: 'weather.home',
          name: 'Dávid', animate_weather: true, weather_advice_entity: 'sensor.weather_advice' } },
        { span: 2, tablet_span: 2, mobile_span: 2, card: {
          ...noticeHero, display: 'summary', mobile_home: true, banners_location: 'separate', attention_policy: overviewPolicy,
        } },
        { card: { type: 'custom:luma-comfort-card', name: 'Komfort', display: 'dashboard', mobile_home: true,
          temperature_entity: 'sensor.temperature', humidity_entity: 'sensor.humidity', pm25_entity: 'sensor.pm25',
          heating_entity: 'sensor.heating',
        } },
        { card: { type: 'custom:luma-gate-group-card', name: 'Bejutás', mobile_home: true,
          gates: [{ entity: 'cover.garage', name: 'Garázs', kind: 'cover' }, { entity: 'cover.gate', name: 'Nagykapu', kind: 'cover' }] } },
        { span: 4, tablet_span: 2, mobile_span: 2, card: { type: 'custom:luma-room-strip-card', name: 'Szobák', mobile_home: true,
          rooms: [
            { name: 'Nappali', icon: 'mdi:sofa', temperature_entity: 'sensor.temperature', light_entity: 'light.living_room', cover_entity: 'cover.blind' },
            { name: 'Hálószoba', icon: 'mdi:bed', temperature_entity: 'sensor.bedroom', light_entity: 'light.bedroom' },
            { name: 'Gyerekszoba', icon: 'mdi:teddy-bear', temperature_entity: 'sensor.child' },
            { name: 'Dolgozó', icon: 'mdi:desk', temperature_entity: 'sensor.office' },
          ] } },
      ],
    });
    page.hass = { ...createMockHass({
      ...noticeStates,
      'sensor.weather_advice': {
        state: 'Meleg felsőt és kabátot vegyél fel. Esőkabátot vagy esernyőt is vigyél.',
        attributes: { status: 'ready', weather_entity: 'weather.home', day,
          generated_at: date.getTime() / 1000, valid_until: date.getTime() / 1000 + 3600 },
      },
      'weather.home': { state: outside, attributes: { temperature: hot ? 31 : warning ? 9 : 2, temperature_unit: '°C' } },
      'sensor.temperature': { state: hot ? 24.7 : 21.5, attributes: { unit_of_measurement: '°C' } },
      'sensor.heating': { state: hot ? 'off' : 'heat' },
      'sensor.pm25': { state: warning ? 30 : 6, attributes: { unit_of_measurement: 'µg/m³' } },
      'binary_sensor.demo_fault': { state: warning ? 'on' : 'off' },
      'cover.gate': { state: 'closed' },
      'sensor.bedroom': { state: 21.3 },
      'sensor.child': { state: 22.1 },
      'sensor.office': { state: 20.8 },
      'light.bedroom': { state: 'off' },
    }), editMode: false };
    return page;
  },
  play: async ({ canvasElement }) => {
    const grid = canvasElement.querySelector<HTMLElement & LovelaceCard>('luma-dashboard-grid-card')!;
    const root = await waitFor(() => {
      const current = grid.shadowRoot?.querySelector('luma-home-heading-card')?.shadowRoot;
      if (!current?.querySelector('.home-sky')) throw Error('Waiting for the selected animation');
      return current;
    });
    const illustration = root.querySelector('.home-sky');
    const animated = illustration?.querySelector('.sun, .moon, .cloud');
    if (animated && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      await expect(getComputedStyle(animated).animationIterationCount).toBe('infinite');
    }
    const before = grid.hass!;
    grid.hass = { ...before, states: { ...before.states, 'sensor.unrelated': createMockHass({ 'sensor.unrelated': { state: 1 } }).states['sensor.unrelated'] } };
    await new Promise(resolve => requestAnimationFrame(resolve));
    await expect(root.querySelector('.home-sky')).toBe(illustration);
  },
};
