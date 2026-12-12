import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, waitFor } from "storybook/test";
import { renderCard } from "../storybook/render-card";
import { EvOverviewCharging, SessionBrowser, PeriodStats } from "./Catalogue.stories";
import { createMockHass, type EntityDefinition } from "../storybook/mock-hass";
import type { LumaEvOverviewCard } from "../src/cards/luma-ev-overview-card";
import type { LumaLayoutCard } from "../src/cards/luma-layout-card";

interface Args { config:Record<string,unknown>; entities:Record<string,EntityDefinition>; width:number }
const sample={session_id:"finished",transaction_id:53,started_at:"2026-11-01T08:14:14Z",ended_at:"2026-11-01T10:00:00Z",energy_kwh:7.08,pv_energy_kwh:3.497,grid_energy_kwh:3.433,unclassified_energy_kwh:0.15,duration_s:6346,mode:"Solar",stop_reason:"Remote"};
const entities={...PeriodStats.args!.entities!,"sensor.ev_session_history":{state:3,attributes:{sessions:[{...sample,session_id:"active",ended_at:null},sample,{...sample,session_id:"earlier",transaction_id:52,started_at:"2026-10-28T12:00:00Z",ended_at:"2026-10-28T14:00:00Z"}]}},"sensor.ev_session_energy":{state:7.08},"sensor.ev_session_pv":{state:3.497},"sensor.ev_session_grid":{state:3.433},"sensor.ev_day_energy":{state:7.08},"sensor.ev_day_pv":{state:3.497},"sensor.ev_day_grid":{state:3.433}};
const browser={...SessionBrowser.args!.config!,language:"hu",completed_only:true,title:"Töltési előzmények",subtitle:"Legutóbbi lezárt töltés · nyilakkal lapozható"};
const period={...PeriodStats.args!.config!,language:"hu",title:"Energia és becsült költség",subtitle:"Napenergia és hálózat · választható időszak",periods:(PeriodStats.args!.config!.periods as Array<Record<string,unknown>>).map((p,i)=>({...p,label:["Ma","Hónap","Év"][i]}))};
const mix={type:"custom:luma-energy-mix-card",title:"Aktuális töltés energiája",language:"hu",total_entity:"sensor.ev_session_energy",unit:"kWh",decimals:2,sources:[{entity:"sensor.ev_session_pv",name:"Napenergia",color:"#58b984"},{entity:"sensor.ev_session_grid",name:"Hálózat",color:"#f4a62a"}]};
const config={columns:2,tablet_columns:1,mobile_columns:1,gap:20,cards:[{type:"custom:luma-session-browser-card",...browser},{type:"custom:luma-period-stats-card",...period},mix]};
const meta:Meta<Args>={title:"Charging/Charging details",args:{config,entities,width:1200},render:args=>renderCard("custom:luma-layout-card",args.config,args.entities,args.width),parameters:{controls:{disable:true}}};
export default meta;
type Story=StoryObj<Args>;
export const SourceBreakdown:Story={};
export const Mobile:Story={args:{width:358}};
export const MissingMeasurements:Story={args:{width:358,entities:{...entities,"sensor.ev_session_pv":{state:"unavailable"},"sensor.ev_session_grid":{state:"unknown"},"sensor.ev_day_pv":{state:"unavailable"},"sensor.ev_day_grid":{state:"unknown"},"sensor.ev_day_share":{state:"unknown"}}}};
export const EmptyHistory:Story={args:{entities:{...entities,"sensor.ev_session_history":{state:0,attributes:{sessions:[]}}}}};

const activeOverview = {
  type: "custom:luma-ev-overview-card", ...EvOverviewCharging.args!.config!,
  title: "Aktuális töltés", language: "hu", stop_entity: "button.ev_stop",
};
const activeEntities = {
  ...entities, ...EvOverviewCharging.args!.entities!,
  "sensor.ev_ownership": { state: "charge_now" },
  "binary_sensor.ev_charge_now_active": { state: "on" },
  "sensor.ev_charge_now_remaining": { state: 3660 },
};

export const StableDuringCharging: Story = {
  args: { width: 358 },
  render: ({ width }) => {
    const layout = document.createElement("luma-layout-card") as LumaLayoutCard;
    layout.style.width = `min(${width}px, 100%)`;
    layout.setConfig({ type: "custom:luma-layout-card", columns: 1, cards: [activeOverview, mix] });
    layout.hass = createMockHass(activeEntities);
    return layout;
  },
  play: async ({ canvasElement }) => {
    const layout = canvasElement.querySelector<LumaLayoutCard>("luma-layout-card")!;
    const card = await waitFor(() => {
      const overview = layout.shadowRoot?.querySelector<LumaEvOverviewCard>("luma-ev-overview-card");
      if (!overview?.shadowRoot?.querySelector(".power")) throw Error("Waiting for the active charging card");
      return overview;
    });
    const root = card.shadowRoot!;
    const nextCard = layout.shadowRoot!.querySelector("luma-energy-mix-card")!;
    await document.fonts.ready;
    const power = root.querySelector(".power")!;
    const source = root.querySelector(".visual")!;
    const timer = root.querySelector(".facts strong")!;
    const stop = root.querySelector<HTMLButtonElement>(".stop")!;
    const height = card.getBoundingClientRect().height;
    const nextTop = nextCard.getBoundingClientRect().top;

    const refresh = async (updates: Record<string, EntityDefinition>, value: string) => {
      const current = layout.hass!;
      layout.hass = { ...current, states: { ...current.states, ...createMockHass(updates).states } };
      await layout.updateComplete;
      await card.updateComplete;
      await expect(root.querySelector(".power")).toBe(power);
      await expect(power.textContent).toBe(value);
      await expect(root.querySelector(".visual")).toBe(source);
      await expect(root.querySelector(".facts strong")).toBe(timer);
      await expect(root.querySelector(".stop")).toBe(stop);
      await expect(card.getBoundingClientRect().height).toBe(height);
      await expect(nextCard.getBoundingClientRect().top).toBe(nextTop);
    };

    await refresh({
      "sensor.ev_charging_power": { state: 10990 },
      "sensor.ev_pv_power": { state: 1100 },
      "sensor.ev_grid_power": { state: 9890 },
      "sensor.ev_charge_now_remaining": { state: 3540 },
    }, "11,0 kW");
    await refresh({ "sensor.ev_pv_power": { state: "unavailable" } }, "11,0 kW");
    await expect(source.querySelector(".visual-note")?.textContent).toBe("—");
    await expect(source.querySelector(".segment")).toBeNull();
    await expect(source.querySelectorAll(".source-power")[1]?.textContent).toBe("9,9 kW");
    await refresh({
      "sensor.ev_charging_power": { state: "unavailable" },
      "sensor.ev_charge_now_remaining": { state: "unknown" },
      "sensor.ev_ownership": { state: "unavailable" },
    }, "—");
    await expect(timer.textContent).toBe("—");
    await expect(stop.disabled).toBe(true);
    await refresh({
      "sensor.ev_charging_power": { state: 987 },
      "sensor.ev_pv_power": { state: 387 },
      "sensor.ev_grid_power": { state: 600 },
      "sensor.ev_charge_now_remaining": { state: 3480 },
      "sensor.ev_ownership": { state: "charge_now" },
    }, "987 W");
    await expect(source.querySelector(".visual-note")?.textContent).toBe("39% napenergia");
    await expect(stop.disabled).toBe(false);
  },
};

export const StableDuringChargingWide: Story = {
  ...StableDuringCharging,
  args: { width: 720 },
};
