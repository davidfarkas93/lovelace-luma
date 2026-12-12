import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, waitFor } from "storybook/test";
import { renderCard } from "../storybook/render-card";
import { EvOverviewCharging, SessionBrowser, PeriodStats, DailyHistory } from "./Catalogue.stories";
import { createMockHass, type EntityDefinition } from "../storybook/mock-hass";
import type { LumaEvOverviewCard } from "../src/cards/luma-ev-overview-card";
import { energyPreviewTabs } from "../storybook/energy-routes";
import type { LovelaceCard } from "../src/types";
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

const dashboardEntities: Record<string, EntityDefinition> = {
  ...activeEntities,
  "sensor.ev_session_energy": { state: 7.08, attributes: { unit_of_measurement: "kWh" } },
  "sensor.ev_session_pv": { state: 3.5, attributes: { unit_of_measurement: "kWh" } },
  "sensor.ev_session_grid": { state: 3.43, attributes: { unit_of_measurement: "kWh" } },
  "sensor.ev_controller_reason": { state: "Kézi töltés aktív" },
  "button.ev_stop": { state: "unknown" },
};
const idleDashboard: Record<string, EntityDefinition> = {
  "sensor.ev_controller_state": { state: "IDLE" },
  "sensor.ev_ownership": { state: "unknown" },
  "sensor.ev_charging_power": { state: 0, attributes: { unit_of_measurement: "W" } },
  "binary_sensor.ev_charge_now_active": { state: "off" },
  "sensor.ev_solar_readiness": { state: "too_late_today" },
  "sensor.ev_controller_reason": { state: "A mai napos időablak lezárult" },
  "sensor.ev_window_start": { state: new Date(Date.now() - 3 * 3_600_000).toISOString() },
  "sensor.ev_window_end": { state: new Date(Date.now() - 2 * 3_600_000).toISOString() },
};
const detailOverview = {
  ...activeOverview, display: "details",
  session_energy: { total_entity: "sensor.ev_session_energy", pv_entity: "sensor.ev_session_pv", grid_entity: "sensor.ev_session_grid" },
};

function detailsDashboard(width: number, patch: Record<string, EntityDefinition> = {}) {
  const page = document.createElement("luma-dashboard-grid-card") as LovelaceCard;
  page.style.width = `min(${width}px, calc(100vw - 24px))`;
  page.style.margin = "16px auto";
  const item = (card: Record<string, unknown>, span = 3) => ({ span, tablet_span: span, mobile_span: 2, card });
  const heading = (title: string, icon: string) => item({ type: "custom:luma-heading-card", heading: title, icon }, 6);
  const link = (name: string, subtitle: string, icon: string, path: string) => item({
    type: "custom:luma-navigation-card", name, subtitle, icon, tap_action: { action: "navigate", navigation_path: path },
  });
  page.setConfig({
    type: "custom:luma-dashboard-grid-card",
    columns: 6, tablet_columns: 6, mobile_columns: 2, gap: 16, match_row_height: true,
    items: [
      item({ type: "custom:luma-hero-card", name: "Autótöltés részletesen", subtitle: "Töltési előzmények, energia és költség", icon: "mdi:ev-station", accent_color: "var(--success-color)" }, 6),
      item(energyPreviewTabs, 6),
      item(detailOverview),
      item({ type: "custom:luma-session-browser-card", ...browser, display: "dashboard" }),
      item({ type: "custom:luma-control-card", name: "A töltés feltétele", subtitle: "A pillanatnyi töltési feltételek alapján",
        entity: "sensor.ev_controller_reason", icon: "mdi:text-box-search-outline", wrap_value: true, tap_action: { action: "more-info" } }),
      link("Töltésvezérlés", "Alapmód, egyszeri töltés és teljesítmény", "mdi:ev-station", "#charging"),
      heading("Energia és költség", "mdi:chart-donut"),
      item({ type: "custom:luma-period-stats-card", ...period }),
      item({ type: "custom:luma-history-card", ...DailyHistory.args!.config!, title: "Autótöltési energia",
        ranges: [{ label: "14 nap", days_to_show: 14, period: "day", statistic: "change", chart_type: "bar" },
          { label: "12 hónap", days_to_show: 365, period: "month", statistic: "change", chart_type: "bar" }],
        series: [{ entity: "sensor.ev_day_energy", name: "Betöltött energia", color: "var(--primary-color)" }] }),
      item({ type: "custom:luma-disclosure-card", name: "Költségszámítás részletei",
        icon: "mdi:calculator", summary: "Díjszabás és becslés",
        cards: [{ type: "custom:luma-control-card", entity: "sensor.ev_cost_rate", name: "Egységár" }] }, 6),
      item({ type: "custom:luma-history-card", title: "Teljesítménykövetés", hours_to_show: 24, unit: "W", decimals: 0,
        series: [{ entity: "sensor.ev_charging_power", name: "Töltés", color: "var(--success-color)" }] }, 6),
      heading("Diagnosztika", "mdi:tune-variant"),
      link("Napelemes döntés és tanulás", "", "mdi:solar-power", "#solar-diagnostics"),
      link("Kapcsolat és vezérlő", "", "mdi:connection", "#controller-diagnostics"),
      link("Solar intelligencia", "", "mdi:solar-power-variant-outline", "#solar-policy"),
      link("Runtime policy", "", "mdi:tune-variant", "#runtime-policy"),
    ],
  });
  page.hass = { ...createMockHass({ ...dashboardEntities, ...patch }), editMode: false };
  return page;
}

export const DetailDashboard: Story = {
  parameters: { layout: "fullscreen" },
  render: ({ width }) => detailsDashboard(width),
  play: async ({ canvasElement }) => {
    const grid = canvasElement.querySelector<HTMLElement & LovelaceCard>("luma-dashboard-grid-card")!;
    const surface = (name: string) => grid.shadowRoot?.querySelector(name)?.shadowRoot?.querySelector('[part~="surface"]');
    const card = await waitFor(() => {
      const current = surface("luma-ev-overview-card");
      if (!current || !surface("luma-session-browser-card")?.querySelector(".session")) throw Error("Waiting for both charging surfaces");
      return current;
    });
    await document.fonts.ready;
    const power = card.querySelector(".details-power")!;
    const energy = card.querySelector(".details-energy")!;
    const next = surface("luma-control-card")!;
    const history = surface("luma-session-browser-card")!;
    const edge = (element: Element) => element.getBoundingClientRect();
    const height = edge(card).height, nextTop = edge(next).top;
    await expect(energy).toHaveTextContent("7,08 kWh");
    if (grid.clientWidth <= 599) await expect(edge(history).top).toBeGreaterThan(edge(card).bottom);
    else await expect(edge(history).bottom).toBeCloseTo(edge(card).bottom);

    const refresh = async (updates: Record<string, EntityDefinition>, value: string) => {
      const current = grid.hass!;
      grid.hass = { ...current, states: { ...current.states, ...createMockHass(updates).states } };
      await waitFor(() => expect(power).toHaveTextContent(value));
      await expect(card.querySelector(".details-energy")).toBe(energy);
      await expect(edge(card).height).toBeCloseTo(height);
      await expect(edge(next).top).toBeCloseTo(nextTop);
    };
    await refresh({ "sensor.ev_charging_power": { state: 10990, attributes: { unit_of_measurement: "W" } } }, "11,0 kW");
    await refresh({ "sensor.ev_charging_power": { state: "unavailable" } }, "—");
    await expect(energy).toHaveTextContent("7,08 kWh");
    await refresh({ "binary_sensor.ev_telemetry_stale": { state: "on" }, "sensor.ev_ownership": { state: "unavailable" } }, "—");
    await expect(energy).toHaveTextContent("—");
    await refresh({ ...idleDashboard, "binary_sensor.ev_telemetry_stale": { state: "off" } }, "—");
    await waitFor(() => expect(card.querySelector(".details-status")).toHaveTextContent("Ma már nem várható"));
    await refresh(dashboardEntities, "4,6 kW");
  },
};

export const DetailDashboardMobile: Story = { ...DetailDashboard, args: { width: 390 } };
export const DetailDashboardIdle: Story = {
  parameters: { layout: "fullscreen" },
  render: ({ width }) => detailsDashboard(width, idleDashboard),
};
