import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, waitFor } from "storybook/test";
import { renderCard } from "../storybook/render-card";
import { EvControl, EvOverviewCharging, EvOverviewWaiting, EvMode } from "./Catalogue.stories";
import { createMockHass, type EntityDefinition } from "../storybook/mock-hass";
import { energyPreviewTabs } from "../storybook/energy-routes";
import type { LovelaceCard } from "../src/types";

interface Args { config: Record<string, unknown>; entities: Record<string, EntityDefinition>; width: number }
const overview = { ...EvOverviewCharging.args!.config!, language:"hu", stop_entity:"button.ev_stop" };
const control = { ...EvControl.args!.config!, language:"hu", hide_stop:true };
const mode = { ...EvMode.args!.config!, language:"hu", title:"Automatikus alapmód" };
const entities = { ...EvControl.args!.entities!, ...EvOverviewCharging.args!.entities!, "number.ev_power":{state:4200,attributes:{min:4200,max:11000,step:100,unit_of_measurement:"W"}} };
const layout = {
  columns:2, tablet_columns:1, mobile_columns:1, gap:20,
  cards:[{type:"custom:luma-layout-card",columns:1,cards:[{type:"custom:luma-ev-overview-card",...overview},{type:"custom:luma-ev-mode-card",...mode}]},
    {type:"custom:luma-ev-control-card",...control}],
};
const meta:Meta<Args> = { title:"Charging/Quick charging", args:{config:layout,entities,width:1200},
  render:args=>renderCard("custom:luma-layout-card",args.config,args.entities,args.width),parameters:{controls:{disable:true}} };
export default meta;
type Story = StoryObj<Args>;
export const SolarCharging:Story = {};
export const Mobile:Story = {args:{width:358}};
export const Waiting:Story = {args:{entities:{...entities,...EvOverviewWaiting.args!.entities!}}};
export const Armed:Story = {args:{entities:{...entities,...EvOverviewWaiting.args!.entities!,"binary_sensor.ev_armed":{state:"on"},"binary_sensor.ev_charge_now_armed":{state:"on"}}}};
export const ChargeNow:Story = {args:{entities:{...entities,"sensor.ev_ownership":{state:"charge_now"},"binary_sensor.ev_active":{state:"on"},"binary_sensor.ev_charge_now_active":{state:"on"},"sensor.ev_remaining":{state:900},"sensor.ev_charge_now_remaining":{state:900}}}};
export const Unavailable:Story = {args:{entities:{...entities,"binary_sensor.ev_ocpp_connected":{state:"off"},"number.ev_power":{state:"unavailable"},"select.ev_mode":{state:"unavailable"},"select.ev_duration":{state:"unavailable"}}}};

const chargerStatus = "sensor.ev_charger_status";
const simpleOverview = { type: "custom:luma-ev-overview-card", ...overview,
  display: "simple", charger_status_entity: chargerStatus, mode_details_hash: "charging-mode" };
const simpleControl = { type: "custom:luma-ev-control-card", ...control,
  title: "Egyszeri töltés", display: "simple", charger_status_entity: chargerStatus,
  ocpp_connected_entity: "binary_sensor.ev_ocpp_connected" };
const simpleEntities: Record<string, EntityDefinition> = {
  ...entities,
  "select.ev_mode": { state: "Solar", attributes: { options: ["Off", "Solar", "Always"] } },
  "select.ev_duration": { state: "Until stopped", attributes: { options: ["Until stopped", "30 minutes", "1 hour", "2 hours"] } },
};

function simplePage(charger: string, patch: Record<string, EntityDefinition> = {}) {
  const page = document.createElement("luma-dashboard-grid-card") as LovelaceCard;
  page.style.width = "min(1150px, calc(100vw - 32px))";
  page.style.margin = "16px auto";
  const full = (card: Record<string, unknown>) => ({ card, span: 2, tablet_span: 2 });
  page.setConfig({
    type: "custom:luma-dashboard-grid-card",
    columns: 2, tablet_columns: 2, mobile_columns: 1, gap: 16, match_row_height: true,
    items: [
      full({ type: "custom:luma-hero-card", name: "Autótöltés", icon: "mdi:ev-station", accent_color: "var(--success-color)" }),
      full(energyPreviewTabs),
      { card: simpleOverview },
      { card: { ...simpleControl, details_path: "#charging-details" } },
      full({ type: "custom:luma-popup-card", hash: "charging-mode", name: "Automatikus töltés", icon: "mdi:calendar-clock",
        cards: [{ type: "custom:luma-ev-mode-card", ...mode, display: "plain", title: "Mikor töltsön magától?" }] }),
    ],
  });
  page.hass = { ...createMockHass({ ...simpleEntities, [chargerStatus]: { state: charger }, ...patch }), editMode: false };
  return page;
}

const idle = { "sensor.ev_controller_state": { state: "IDLE" }, "sensor.ev_charging_power": { state: 0, attributes: { unit_of_measurement: "W" } }, "sensor.ev_ownership": { state: "unknown" } };
const pageParameters = { layout: "fullscreen" };
function chargeDrawing(canvas: HTMLElement) {
  return waitFor(() => {
    const drawing = canvas.querySelector("luma-dashboard-grid-card")?.shadowRoot
      ?.querySelector("luma-ev-overview-card")?.shadowRoot?.querySelector(".charge-drawing");
    if (!drawing) throw Error("Waiting for the charging drawing");
    return drawing;
  });
}
export const SimpleUnplugged: Story = {
  parameters: pageParameters,
  render: () => simplePage("Available", { ...idle, "sensor.ev_solar_readiness": { state: "too_late_today" } }),
  play: async ({ canvasElement }) => {
    const page = canvasElement.querySelector("luma-dashboard-grid-card")!;
    const status = () => page.shadowRoot?.querySelector("luma-ev-overview-card")?.shadowRoot?.querySelector('[part="surface"]')?.getBoundingClientRect();
    const control = await waitFor(() => {
      const card = page.shadowRoot?.querySelector("luma-ev-control-card")?.shadowRoot?.querySelector('[part="surface"]');
      if (!card || !status()) throw Error("Waiting for charging grid surfaces");
      return card;
    });
    const check = async () => {
      const state = status()!;
      const action = control.getBoundingClientRect();
      if (page.clientWidth <= 599) {
        await expect(action.top).toBeGreaterThan(state.bottom);
      } else {
        await expect(action.top).toBeCloseTo(state.top);
        await expect(action.bottom).toBeCloseTo(state.bottom);
      }
    };
    await check();
    const drawing = await chargeDrawing(canvasElement);
    await expect(drawing).toHaveAttribute("data-cable", "unplugged");
    await expect(drawing.querySelector(".charge-plug")?.namespaceURI).toBe("http://www.w3.org/2000/svg");
    await expect(drawing.querySelector(".flow-particle")).toBeNull();
    const settings = control.querySelector<HTMLDetailsElement>("details")!;
    settings.open = true;
    await check();
    settings.open = false;
  },
};
export const SimpleSolarLater: Story = { parameters: pageParameters, render: () => simplePage("Available", {
  ...idle, "sensor.ev_solar_readiness": { state: "connect_and_wait" },
  "sensor.ev_window_start": { state: new Date(Date.now() + 30 * 60_000).toISOString() },
  "sensor.ev_window_end": { state: new Date(Date.now() + 90 * 60_000).toISOString() },
}) };
export const SimpleWaiting: Story = {
  parameters: pageParameters,
  render: () => simplePage("Preparing", { ...idle, "sensor.ev_solar_readiness": { state: "connect_and_wait" } }),
  play: async ({ canvasElement }) => {
    const drawing = await chargeDrawing(canvasElement);
    await expect(drawing).toHaveAttribute("data-cable", "connected");
    await expect(drawing.querySelector(".charge-connected")).toHaveTextContent("Kábel csatlakoztatva");
    await expect(drawing.querySelector(".charge-socket-pin")?.namespaceURI).toBe("http://www.w3.org/2000/svg");
    await expect(drawing.querySelector(".flow-particle")).toBeNull();
  },
};
const chargingSession = {
  "sensor.ev_ownership": { state: "charge_now" },
  "binary_sensor.ev_active": { state: "on" },
  "binary_sensor.ev_charge_now_active": { state: "on" },
  "sensor.ev_charge_now_remaining": { state: 900 },
};
export const SimpleCharging: Story = {
  parameters: pageParameters,
  render: () => simplePage("Charging", chargingSession),
  play: async ({ canvasElement }) => {
    const drawing = await chargeDrawing(canvasElement);
    await expect(drawing).toHaveAttribute("data-cable", "connected");
    await expect(drawing.querySelector(".charge-reading")?.textContent).toMatch(/4[,.]6\s*kW/);
    const particle = drawing.querySelector(".flow-particle")!;
    await expect(particle.namespaceURI).toBe("http://www.w3.org/2000/svg");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      await expect(getComputedStyle(particle).display).toBe("none");
      return;
    }
    await expect(getComputedStyle(particle).animationIterationCount).toBe("infinite");
    const toggle = drawing.parentElement!.querySelector<HTMLButtonElement>(".flow-motion")!;
    toggle.click();
    await waitFor(() => expect(getComputedStyle(particle).animationPlayState).toBe("paused"));
    toggle.click();
    await waitFor(() => expect(getComputedStyle(particle).animationPlayState).toBe("running"));
  },
};
export const SimpleChargingWithoutPower: Story = {
  parameters: pageParameters,
  render: () => simplePage("Charging", { ...chargingSession, "sensor.ev_charging_power": { state: "unavailable" } }),
  play: async ({ canvasElement }) => {
    const drawing = await chargeDrawing(canvasElement);
    await expect(drawing).toHaveAttribute("data-cable", "connected");
    await expect(drawing.querySelector(".charge-reading")?.textContent).toContain("Teljesítményadatra vár");
    await expect(drawing.querySelector(".flow-particle")).toBeNull();
  },
};
export const SimpleArmed: Story = { parameters: pageParameters, render: () => simplePage("Available", {
  ...idle, "binary_sensor.ev_armed": { state: "on" }, "binary_sensor.ev_charge_now_armed": { state: "on" },
}) };
export const SimpleUnavailable: Story = { parameters: pageParameters, render: () => simplePage("Unavailable", {
  ...idle, "binary_sensor.ev_ocpp_connected": { state: "off" },
}) };
export const SimpleControlOnly: Story = { render: () => renderCard("custom:luma-ev-control-card", simpleControl, {
  ...simpleEntities, ...idle, [chargerStatus]: { state: "Available" },
}, 480) };
