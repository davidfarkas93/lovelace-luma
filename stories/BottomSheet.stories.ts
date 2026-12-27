import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../src/index';
import type { LumaBottomSheet } from '../src/components/luma-bottom-sheet';
import { renderCard } from '../storybook/render-card';
import { createMockHass } from '../storybook/mock-hass';

interface Args { count: number; heading: string }
const meta: Meta<Args> = {
  title: 'Luma/Bottom sheet',
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  args: { count: 16, heading: 'Gyors hozzáférés' },
  render: ({ count, heading }) => html`
    <div>
      <button style="margin:24px;padding:12px" @click=${(event: Event) => {
        event.currentTarget instanceof HTMLElement &&
          ((event.currentTarget.parentElement!.querySelector('luma-bottom-sheet') as LumaBottomSheet).open = true);
      }}>Panel megnyitása</button>
      <luma-bottom-sheet .open=${true} .heading=${heading}
        subtitle="Aktív eszközök és gyakori vezérlők" closeLabel="Bezárás"
        @sheet-dismiss=${(event: Event) => { (event.currentTarget as LumaBottomSheet).open = false; }}>
        ${renderCard('custom:luma-layout-card', {
          columns: 1, tablet_columns: 1, mobile_columns: 1,
          cards: Array.from({ length: count }, (_, index) => ({
            type: 'custom:luma-control-card', entity: `light.demo_${index}`,
            name: ['Nappali mennyezeti világítás', 'Konyhasziget', 'Dolgozószoba'][index % 3],
            tap_action: { action: 'toggle' },
          })),
        }, Object.fromEntries(Array.from({ length: count }, (_, index) =>
          [`light.demo_${index}`, { state: index % 2 ? 'off' : 'on' }])), 620)}
      </luma-bottom-sheet>
    </div>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Scrollable: Story = {};
export const Compact: Story = { args: { count: 1 } };
export const LongHeading: Story = { args: { heading: 'Aktív eszközök és a leggyakrabban használt otthoni vezérlők' } };

const sceneNames = ["Film", "Esti pihenés", "Vendégek", "Főzés", "Teljes fény", "Összes le"];
const lightNames = ["Mennyezet", "Konyhasziget", "Tükörvilágítás", "Dolgozószoba", "Terasz", "Olvasólámpa", "Udvari világítás"];
const lightAreas = ["Nappali", "Konyha", "Fürdőszoba", "Dolgozó", "Udvar", "Hálószoba", "Udvar"];
const sceneIcons = ["mdi:movie-open-outline", "mdi:weather-night", "mdi:account-group-outline", "mdi:chef-hat", "mdi:brightness-7", "mdi:lightbulb-group-off-outline"];
const frequentStory = (quiet = false) => {
  const lamps = lightNames.map((name, index) => [
    `light.demo_${index}`, {state:quiet || index === 6 ? "off" : "on", area:lightAreas[index], attributes:{friendly_name:name}},
  ] as const);
  const entities = {
    ...Object.fromEntries(lamps),
    "switch.demo_pantry": {state:"off", area:"Kamra", attributes:{friendly_name:"Kamra fénye"}},
    "switch.demo_technical": {state:"off", area:"Kamra", attributes:{friendly_name:"Technikai relé"}},
    "light.demo_entry": {state:"unavailable", area:"Előtér", attributes:{friendly_name:"Előszobai lámpa"}},
    "light.demo_hidden": {state:"off", area:"Előtér", hidden:true, attributes:{friendly_name:"Rejtett relé"}},
    "light.demo_all": {state:"off", attributes:{friendly_name:"Lámpacsoport",entity_id:lamps.map(([id]) => id)}},
    ...Object.fromEntries(sceneNames.map((name, index) => [`scene.demo_${index}`, {state:"2026-01-01", attributes:{friendly_name:name}}])),
    "sensor.demo_favorites": { state:"ready", attributes:{lights:[6,0,2,4,5].map(index => ({entity_id:lamps[index][0]}))} },
    "cover.demo_covers": {state:"open", attributes:{current_position:65,supported_features:15}},
    "sensor.demo_open": {state:3},
    "media_player.demo_living": {state:"playing", attributes:{media_title:"Élő adás"}},
    "media_player.demo_bedroom": {state:"off"},
  };
  const config = {
    type:"custom:luma-quick-access-card",
    scenes_heading:"Nappali fényhangulatok",
    scenes:sceneNames.map((name, index) => {
      const entity = `scene.demo_${index}`;
      return {entity,name,icon:sceneIcons[index],color:["#ac9fe4","#d6ae77","#d6ae77","#8cc0a5","#92b7cd","#a5b2bf"][index],
        tap_action:{action:"perform-action",perform_action:"scene.turn_on",target:{entity_id:entity},data:{transition:2}},hold_action:{action:"more-info"}};
    }),
    active:{include:[{entity:"switch.demo_pantry",state:"on"},{domain:"light",state:"on",exclude_groups:true}]},
    favorites:{source_entity:"sensor.demo_favorites"},
    lights_off:{tap_action:{action:"perform-action",perform_action:"homeassistant.turn_off",target:{entity_id:lamps.map(([id]) => id)}}},
    sections:[
      {heading:"Redőnyök",icon:"mdi:window-shutter",cards:[{type:"custom:luma-cover-group-card",variant:"row",entity:"cover.demo_covers",
        open_count_entity:"sensor.demo_open",name:"Összes redőny",confirm_open:true,confirm_close:true}]},
      {heading:"Média",icon:"mdi:play-circle-outline",cards:[
        {type:"custom:luma-control-card",variant:"link",entity:"media_player.demo_living",name:"Nappali TV",icon:"mdi:television",
          tap_action:{action:"navigate",navigation_path:"#demo-remote"},hold_action:{action:"more-info"}},
        {type:"custom:luma-control-card",variant:"link",entity:"media_player.demo_bedroom",name:"Hálószoba TV",icon:"mdi:television",
          tap_action:{action:"navigate",navigation_path:"#demo-remote"},hold_action:{action:"more-info"}},
      ]},
    ],
  };
  return html`
    <style>.frequent-preview luma-story-host::part(stage) { padding:0; border:0; box-shadow:none; background:none }</style>
    <div class="frequent-preview" style="min-height:100vh;background:#0d141d;color:#e7edf4;color-scheme:dark;--primary-background-color:#0d141d;
      --primary-text-color:#e7edf4;--secondary-text-color:#a6b5c5;--ha-card-background:#162431;
      --card-background-color:#162431;--primary-color:#5bb7ff;--warning-color:#e7ba6c;--error-color:#f19496">
      <a style="display:inline-block;margin:24px;color:var(--primary-color)" href="#frequent">Gyors hozzáférés</a>
      <luma-story-host .cardType=${"custom:luma-popup-card"} .editMode=${false} .entities=${entities}
        .config=${{hash:"#frequent",name:"Gyors hozzáférés",icon:"mdi:lightning-bolt-outline",max_width:760,cards:[config]}}></luma-story-host>
      <luma-story-host .cardType=${"custom:luma-popup-card"} .editMode=${false} .entities=${entities}
        .config=${{hash:"#demo-remote",name:"TV távirányító",cards:[
        {type:"custom:luma-heading-card",heading:"Távirányító",tap_action:{action:"navigate",navigation_path:"#frequent"}},
      ]}}></luma-story-host>
    </div>`;
};
export const FrequentControls: Story = { globals:{locale:"hu"}, render:() => frequentStory() };
export const FrequentQuiet: Story = { globals:{locale:"hu"}, render:() => frequentStory(true) };

// The exact controls used by favorites/active devices, plus grouped controls.
export const ScrollAndHold: Story = { render: () => {
  const hass = createMockHass(Object.fromEntries(Array.from({length:16}, (_, i) =>
    [`light.demo_${i}`, {state:'off',attributes:{friendly_name:`Lámpa ${i + 1}`}}])));
  const layout = document.createElement('luma-layout-card') as HTMLElement & {hass:typeof hass;setConfig(config:Record<string,unknown>):void};
  layout.setConfig({type:'custom:luma-layout-card',columns:1,tablet_columns:1,mobile_columns:1,cards:[
    {type:'custom:luma-control-group-card',columns:2,items:[0,1].map(i=>({entity:`light.demo_${i}`,name:`Csoport ${i + 1}`,tap_action:{action:'toggle'},hold_action:{action:'more-info'}}))},
    ...Array.from({length:16},(_,i)=>({type:'custom:luma-control-card',entity:`light.demo_${i}`,name:`Lámpa ${i + 1}`,embedded_details:true,tap_action:{action:'toggle'}})),
  ]});
  layout.hass=hass;
  return html`<luma-bottom-sheet .open=${true} heading="Gyors hozzáférés" closeLabel="Bezárás"
    @sheet-dismiss=${(event:Event)=>{(event.currentTarget as LumaBottomSheet).open=false}}>
    <div style="padding-bottom:8px">${layout}</div>
  </luma-bottom-sheet>`;
}};
