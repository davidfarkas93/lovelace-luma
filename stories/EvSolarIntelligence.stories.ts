import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, waitFor } from "storybook/test";
import { renderCard } from "../storybook/render-card";
import type { EntityDefinition } from "../storybook/mock-hass";

const config = {
  readiness_entity: "sensor.solar_decision",
  window_start_entity: "sensor.solar_window_start",
  window_end_entity: "sensor.solar_window_end",
  expected_charge_entity: "sensor.solar_energy",
  pv_threshold_entity: "sensor.solar_threshold",
  start_confidence_entity: "sensor.solar_signal",
  start_confidence_threshold_entity: "sensor.solar_signal_threshold",
  ocpp_connected_entity: "binary_sensor.charger_connected",
  telemetry_stale_entity: "binary_sensor.telemetry_stale",
  charging_power_entity: "sensor.charger_power",
  ownership_entity: "sensor.charger_owner",
  history: {
    title: "Teljesítmény idővonala", unit: "W", hours_to_show: 12, include_zero: true,
    series: [
      { entity: "sensor.solar_power", name: "PV-átlag", color: "var(--warning-color)" },
      { entity: "sensor.charger_power", name: "Tényleges töltés", color: "var(--success-color)" },
    ],
  },
  diagnostics: [
    { name: "Indítás", readings: [{ entity: "sensor.solar_signal", label: "Indítási jel" }] },
    { name: "Tanulás", readings: [{ entity: "sensor.solar_days", label: "Tanulási napok" }] },
  ],
};

interface Args { width: number; scenario: "waiting" | "charging" | "missing" }
const meta: Meta<Args> = {
  title: "Charging/Solar Intelligence",
  parameters: { layout: "fullscreen", controls: { disable: true } },
  args: { width: 1060, scenario: "waiting" },
  render: ({ width, scenario }) => {
    const start = new Date();
    start.setHours(12, 10, 0, 0);
    const end = new Date(start);
    end.setHours(14, 40);
    const states: Record<string, EntityDefinition> = {
      "sensor.solar_decision": { state: "connect_and_wait" },
      "sensor.solar_window_start": { state: start.toISOString() },
      "sensor.solar_window_end": { state: end.toISOString() },
      "sensor.solar_energy": { state: 3.2 },
      "sensor.solar_threshold": { state: 1750 },
      "sensor.solar_signal": { state: 43 },
      "sensor.solar_signal_threshold": { state: 55 },
      "sensor.solar_days": { state: 21, attributes: { unit_of_measurement: "d" } },
      "binary_sensor.charger_connected": { state: "on" },
      "binary_sensor.telemetry_stale": { state: scenario === "missing" ? "on" : "off" },
      "sensor.charger_power": { state: scenario === "charging" ? 2310 : 0 },
      "sensor.charger_owner": { state: scenario === "charging" ? "solar" : "unknown" },
    };
    return renderCard("custom:luma-ev-solar-intelligence-card", config, states, width);
  },
};
export default meta;
type Story = StoryObj<Args>;
export const Desktop: Story = {};
export const Mobile: Story = { args: { width: 390, scenario: "charging" } };
export const MissingTelemetry: Story = {
  args: { width: 390, scenario: "missing" },
  play: async ({ canvasElement }) => {
    const getCard = () => canvasElement.querySelector("luma-story-host")?.shadowRoot?.querySelector("luma-ev-solar-intelligence-card")?.shadowRoot;
    const root = await waitFor(() => {
      const current = getCard();
      if (!current?.querySelector(".technical button")) throw Error("Waiting for solar diagnostic controls");
      return current;
    });
    await expect(root.querySelector(".today")?.getAttribute("data-tone")).toBe("missing");
    await expect(root.querySelector(".window-band")).toBeNull();
    root.querySelector<HTMLButtonElement>(".technical button")!.click();
    await waitFor(() => expect(root.querySelector(".filters button[aria-pressed=true]")?.textContent?.trim()).toBe("Indítás"));
    root.querySelectorAll<HTMLButtonElement>(".filters button")[1].click();
    await waitFor(() => expect(root.querySelector(".diagnostic-label")?.textContent?.trim()).toBe("Tanulási napok"));
  },
};
