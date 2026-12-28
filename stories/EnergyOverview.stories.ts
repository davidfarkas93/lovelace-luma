import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, waitFor } from "storybook/test";
import "../src/index";
import { createMockHass, type EntityDefinition } from "../storybook/mock-hass";
import { energyPreviewTabs } from "../storybook/energy-routes";
import type { LovelaceCard } from "../src/types";

const type = "custom:luma-energy-overview-card";
const config = {
  type,
  solar_entity: "sensor.solar_power",
  load_entity: "sensor.house_power",
  grid_entity: "sensor.grid_power",
  grid_export_positive: false,
  production_today_entity: "sensor.solar_today",
  consumption_today_entity: "sensor.house_today",
  forecast_today_entity: "sensor.solar_forecast",
};

const value = (state: number | string, unit: string): EntityDefinition => ({
  state, attributes: { unit_of_measurement: unit },
});

const phases = ["sensor.grid_l1", "sensor.grid_l2", "sensor.grid_l3"];

function preview(pv: number, grid: number | string, home: number, phaseReadings?: (number | string)[], dashboard = false) {
  const hass = createMockHass({
    "sensor.solar_power": value(pv, "kW"),
    "sensor.house_power": value(home, "W"),
    "sensor.grid_power": value(grid, "W"),
    "sensor.solar_today": value(14.3, "kWh"),
    "sensor.house_today": value(27.6, "kWh"),
    "sensor.solar_forecast": value(10.0846, "kWh"),
    "sensor.inverter_power": value(pv * 1_000, "W"),
    ...Object.fromEntries((phaseReadings ?? []).map((reading, index) => [phases[index], value(reading, "W")])),
  });
  const overview = phaseReadings ? { ...config, grid_phase_entities: phases } : config;
  const page = document.createElement(dashboard ? "luma-dashboard-grid-card" : "luma-energy-overview-card") as LovelaceCard;
  page.style.width = "min(1032px, calc(100vw - 32px))";
  page.style.margin = "16px auto";
  page.setConfig(dashboard ? {
    type: "custom:luma-dashboard-grid-card",
    columns: 6, tablet_columns: 6, mobile_columns: 3, gap: 14, mobile_gap: 8, match_row_height: true,
    items: [
      { span: 6, mobile_span: 3, card: { type: "custom:luma-heading-card", display: "page", heading: "Energia",
        link: { label: "Diagnosztika", url: "#diagnostics", icon: "mdi:arrow-top-right" } } },
      { span: 6, mobile_span: 3, card: { type: "custom:luma-daily-report-card", energy_profile: "demo", title: "Reggeli energiaáttekintés", due_time: "08:00", presentation: "hero" } },
      { span: 6, mobile_span: 3, card: { ...energyPreviewTabs, display: "page", routes: energyPreviewTabs.routes.map((route, index) =>
        index === 0 ? { ...route, match_paths: [location.pathname] } : index === 4 ? { url: route.url, label: "Szimulátor" } : route) } },
      { span: 6, mobile_span: 3, card: { ...overview, display: "dashboard" } },
    ],
  } : overview);
  const fallback = hass.callWS!;
  page.hass = { ...hass, callWS: async message => {
    if (message.type !== "home_insights/report") return fallback(message);
    const now = Date.now() / 1000;
    const day = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const completed = { id: "reading", day, started: now - 60, finished: now - 30, status: "completed", ai_status: "success",
      facts: { day, scope: "energy_statistics", assessment: "no_anomaly_found", data_quality: "complete",
        coverage_seconds: 86_400, window_seconds: 86_400, coverage_percent: 100, metrics: [] },
      narrative: { headline: "A termelés az otthoni fogyasztás közel felét fedezte.",
        summary: "A tegnapi termelés az otthoni fogyasztás közel felét fedezte.", evidence_refs: [] } };
    return { schema_version: 1, policy_id: "energy:demo", energy_profile: "demo", timezone: "Europe/Budapest",
      expected_day: day, generated_at: now, due_at: now - 3600, state: "no_anomaly_found", attempt: completed, last_success: completed } as never;
  } };
  return page;
}

const meta: Meta = { title: "Cards/Energy Overview", component: "luma-energy-overview-card", parameters: { layout: "fullscreen" } };
export default meta;
type Story = StoryObj;
const dashboardRows = async (canvasElement: HTMLElement) => {
  const page = canvasElement.querySelector("luma-dashboard-grid-card")!;
  const root = (name: string) => page.shadowRoot?.querySelector(name)?.shadowRoot;
  await waitFor(async () => {
    const layout = page.shadowRoot?.querySelector('.grid');
    const headingLink = root("luma-heading-card")?.querySelector("a");
    const reportLink = root("luma-daily-report-card")?.querySelector(".hero-details");
    const grid = root("luma-energy-overview-card")?.querySelector(".content");
    if (!layout || !headingLink || !reportLink || !grid) throw Error("Waiting for the heading, report and energy readings");
    await expect(getComputedStyle(layout).gap).toBe(page.clientWidth <= 599 ? "8px" : "14px");
    await expect(grid.querySelectorAll(".day .reading")).toHaveLength(3);
    await expect(root("luma-route-tabs-card")?.querySelector('[aria-current="page"]')?.textContent).toContain("Áttekintés");
    if (page.clientWidth > 540) {
      await expect(reportLink.getBoundingClientRect().right).toBeCloseTo(headingLink.getBoundingClientRect().right);
    }
  });
};
export const Dashboard: Story = {
  render: () => preview(2.4, -240, 2_160, [540, -500, -280], true),
  play: async ({ canvasElement }) => {
    await dashboardRows(canvasElement);
    const root = canvasElement.querySelector("luma-dashboard-grid-card")?.shadowRoot?.querySelector("luma-energy-overview-card")?.shadowRoot;
    const incoming = root?.querySelector('[data-flow="import"] .flow-particle');
    const outgoing = root?.querySelector('[data-flow="export"] .flow-particle');
    if (!incoming || !outgoing) throw Error("Both directions must have a particle path");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animation = getComputedStyle(incoming);
    const opposite = getComputedStyle(outgoing);
    await expect(animation.animationName).toBe(reduced ? "none" : "luma-flow-packets");
    if (!reduced) {
      await expect(animation.animationIterationCount).toBe("infinite");
      await expect(animation.animationDirection).toBe("normal");
      await expect(opposite.animationDirection).toBe("reverse");
      const pause = root?.querySelector<HTMLButtonElement>(".flow-motion");
      if (!pause) throw Error("The running illustration must offer pause");
      pause.click();
      await waitFor(() => expect(getComputedStyle(incoming).animationPlayState).toBe("paused"));
      pause.click();
      await waitFor(() => expect(getComputedStyle(incoming).animationPlayState).toBe("running"));
    }
  },
};
export const DashboardGridOnly: Story = {
  render: () => preview(0, 424, 425, [212, 176, 34], true),
  play: async ({ canvasElement }) => {
    await dashboardRows(canvasElement);
    const overview = canvasElement.querySelector("luma-dashboard-grid-card")?.shadowRoot?.querySelector("luma-energy-overview-card")?.shadowRoot;
    await expect(overview?.querySelector(".flow-value")?.getAttribute("aria-label")).toContain("424 W");
    await expect(overview?.querySelectorAll(".flow-value")).toHaveLength(1);
    await expect(overview?.querySelector('[data-flow="export"]')).toBeNull();
    await expect(overview?.querySelector(".flow-readings")).toBeNull();
  },
};
export const DashboardExport: Story = {
  render: () => preview(2.4, -750, 1_650, [-300, -225, -225], true),
  play: async ({ canvasElement }) => {
    await dashboardRows(canvasElement);
    const overview = canvasElement.querySelector("luma-dashboard-grid-card")?.shadowRoot?.querySelector("luma-energy-overview-card")?.shadowRoot;
    await expect(overview?.querySelector(".flow-value")?.getAttribute("aria-label")).toContain("750 W");
    await expect(overview?.querySelector('[data-flow="import"]')).toBeNull();
  },
};
export const DashboardIdle: Story = {
  render: () => preview(0, 0, 0, [0, 0, 0], true),
  play: async ({ canvasElement }) => {
    await dashboardRows(canvasElement);
    const overview = canvasElement.querySelector("luma-dashboard-grid-card")?.shadowRoot?.querySelector("luma-energy-overview-card")?.shadowRoot;
    await expect(overview?.querySelector(".flow-quiet")).not.toBeNull();
    await expect(overview?.querySelector("[data-flow]")).toBeNull();
  },
};
export const GridImport: Story = { render: () => preview(0.7, 535, 1_235, [135, 250, 150]) };
export const GridExport: Story = { render: () => preview(2.4, -750, 1_650, [-300, -225, -225]) };
export const GridBothDirections: Story = { render: () => preview(2.4, -240, 2_160, [540, -500, -280]) };
export const MissingPhaseData: Story = { render: () => preview(0.7, 535, 1_235, [135, 250, "unavailable"]) };
export const MissingGridData: Story = { render: () => preview(0.7, "unavailable", 1_235) };
export const Idle: Story = { render: () => preview(0, 0, 0) };
