import type { Meta, StoryObj } from "@storybook/web-components-vite";
import "../src/index";
import { createMockHass, type EntityDefinition } from "../storybook/mock-hass";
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
  page.style.width = "min(1180px, calc(100vw - 32px))";
  page.style.margin = "16px auto";
  page.setConfig(dashboard ? {
    type: "custom:luma-dashboard-grid-card",
    columns: 4, tablet_columns: 2, mobile_columns: 2, gap: 14,
    items: [
      { span: 4, tablet_span: 2, mobile_span: 2, card: { type: "custom:luma-heading-card", heading: "Energia", icon: "mdi:lightning-bolt-outline" } },
      { span: 4, tablet_span: 2, mobile_span: 2, card: overview },
      { span: 4, tablet_span: 2, mobile_span: 2, card: { type: "custom:luma-route-tabs-card", name: "Energia", routes: [
        { url: "#overview", label: "Áttekintés", icon: "mdi:lightning-bolt-outline" },
        { url: "#solar", label: "Napenergia", icon: "mdi:solar-power" },
        { url: "#grid", label: "Hálózat", icon: "mdi:transmission-tower" },
        { url: "#charging", label: "Autótöltés", icon: "mdi:ev-station" },
        { url: "#simulation", label: "Akkuszimulátor", icon: "mdi:solar-battery" },
      ] } },
      { span: 2, tablet_span: 1, mobile_span: 2, card: { type: "custom:luma-metric-card", entity: "sensor.inverter_power", display: "line", name: "Inverterkimenet", icon: "mdi:solar-power", tap_action: { action: "more-info" } } },
      { span: 2, tablet_span: 1, mobile_span: 2, card: { type: "custom:luma-navigation-card", name: "Diagnosztika", subtitle: "Inverterállapot és műszaki adatok", icon: "mdi:tune-variant", tap_action: { action: "navigate", navigation_path: "#diagnostics" } } },
    ],
  } : overview);
  page.hass = hass;
  return page;
}

const meta: Meta = { title: "Cards/Energy Overview", component: "luma-energy-overview-card", parameters: { layout: "fullscreen" } };
export default meta;
type Story = StoryObj;
export const Dashboard: Story = { render: () => preview(2.4, -240, 2_160, [540, -500, -280], true) };
export const GridImport: Story = { render: () => preview(0.7, 535, 1_235, [135, 250, 150]) };
export const GridExport: Story = { render: () => preview(2.4, -750, 1_650, [-300, -225, -225]) };
export const GridBothDirections: Story = { render: () => preview(2.4, -240, 2_160, [540, -500, -280]) };
export const MissingPhaseData: Story = { render: () => preview(0.7, 535, 1_235, [135, 250, "unavailable"]) };
export const MissingGridData: Story = { render: () => preview(0.7, "unavailable", 1_235) };
export const Idle: Story = { render: () => preview(0, 0, 0) };
