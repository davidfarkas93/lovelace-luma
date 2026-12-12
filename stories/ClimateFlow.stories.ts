import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, waitFor } from "storybook/test";
import "../src/index";
import { createMockHass, type EntityDefinition } from "../storybook/mock-hass";
import type { LovelaceCard } from "../src/types";

const title = "Climate / Overview";
const meta: Meta = { title, parameters: { layout: "fullscreen" } };
export default meta;
type Story = StoryObj;
type Scenario = "heating" | "cooling" | "water" | "mixed" | "idle" | "unavailable";

const boiler = {
  connection_entity: "binary_sensor.boiler_connection",
  burner_entity: "binary_sensor.boiler_flame",
  heating_entity: "binary_sensor.boiler_heating",
  hot_water_entity: "binary_sensor.boiler_hot_water",
};
const ac = "climate.living_ac";
const rooms = [
  { entity: "climate.living", name: "Nappali", icon: "mdi:sofa", climate: { entity: ac, name: "Nappali klíma" } },
  { entity: "climate.bedroom", name: "Hálószoba", icon: "mdi:bed-king" },
  { entity: "climate.child", name: "Gyerekszoba", icon: "mdi:teddy-bear" },
  { entity: "climate.office", name: "Dolgozó", icon: "mdi:desk" },
];
const routes = ["Áttekintés", "Előzmények", "Kazán", "Melegvíz"].map((label, index) => ({
  label, url: `#${["overview", "history", "boiler", "water"][index]}`,
  icon: ["mdi:home-thermometer-outline", "mdi:chart-line", "mdi:water-boiler", "mdi:faucet"][index],
}));

function scenarioStates(scenario: Scenario): Record<string, EntityDefinition> {
  const cool = scenario === "cooling" || scenario === "mixed";
  const water = scenario === "water" || scenario === "mixed";
  return {
    [boiler.connection_entity]: { state: scenario === "unavailable" ? "off" : "on" },
    [boiler.burner_entity]: { state: scenario === "heating" || water ? "on" : "off" },
    [boiler.heating_entity]: { state: cool && !water ? "off" : "on" },
    [boiler.hot_water_entity]: { state: water ? "on" : "off" },
    [ac]: { state: scenario === "unavailable" ? "unavailable" : cool ? "cool" : "off",
      attributes: { hvac_action: cool ? "cooling" : "off", hvac_modes: ["off", "cool", "heat", "dry", "fan_only", "auto"], temperature: 24, current_temperature: cool ? 26.4 : 22.6 } },
  };
}

function overview(scenario: Scenario) {
  const cool = scenario === "cooling" || scenario === "mixed";
  const page = document.createElement("luma-dashboard-grid-card") as LovelaceCard;
  page.style.width = "min(1180px, calc(100vw - 24px))";
  page.style.margin = "16px auto";
  const item = (card: Record<string, unknown>, span = 6) => ({ span, tablet_span: span, mobile_span: 2, card });
  page.setConfig({
    type: "custom:luma-dashboard-grid-card", columns: 6, tablet_columns: 6, mobile_columns: 2, gap: 16, match_row_height: true,
    items: [
      item({ type: "custom:luma-hero-card", name: "Fűtés és hűtés", icon: "mdi:home-thermometer-outline", accent_color: "var(--primary-color)",
        badge: { entity: "sensor.outside", name: "Kint", icon: "mdi:thermometer" } }),
      item({ type: "custom:luma-route-tabs-card", name: "Fűtés és hűtés", routes, fit_on_mobile: true }),
      item({ type: "custom:luma-climate-flow-card", language: "hu", boiler, climate_entities: [ac], readings: [
        { entity: "sensor.indoor", name: "Benti átlag", icon: "mdi:thermometer", decimals: 1 },
        { entity: "sensor.humidity", name: "Páratartalom", icon: "mdi:water-percent" },
        { entity: "sensor.water_tank", name: "Melegvíztároló", icon: "mdi:water-boiler", decimals: 0 },
      ] }),
      item({ type: "custom:luma-thermostat-list-card", language: "hu", name: "Szobák", rooms, presentation: "comfort", surface: true }),
    ],
  });
  const units = (state: number, unit_of_measurement: string): EntityDefinition => ({ state, attributes: { unit_of_measurement } });
  page.hass = { ...createMockHass({
    "sensor.outside": units(cool ? 31 : 2, "°C"), "sensor.indoor": units(cool ? 25.7 : 21.5, "°C"),
    "sensor.humidity": units(50, "%"), "sensor.water_tank": units(scenario === "water" ? 48 : 56, "°C"),
    ...Object.fromEntries(rooms.map(({ entity }, index) => [entity, { state: cool ? "off" : "heat", attributes: {
      temperature: [22.5, 21, 22.5, 20][index], current_temperature: [22.6, 21.3, 21.5, 20.6][index],
      hvac_action: scenario === "heating" && index === 2 ? "heating" : "idle", hvac_modes: ["off", "heat"], min_temp: 8, max_temp: 30,
    } }])),
    ...scenarioStates(scenario),
  }), editMode: false };
  return page;
}

export const Heating: Story = {
  render: () => overview("heating"),
  play: async ({ canvasElement }) => {
    const grid = canvasElement.querySelector<HTMLElement & LovelaceCard>("luma-dashboard-grid-card")!;
    const root = await waitFor(() => {
      const flow = grid.shadowRoot?.querySelector("luma-climate-flow-card")?.shadowRoot;
      if (!flow?.querySelector(".status")) throw Error("Waiting for the climate flow");
      return flow;
    });
    const litRoutes = () => Array.from(root.querySelectorAll(".route[data-tone]"), route => route.getAttribute("data-route"));
    const status = root.querySelector(".status strong")!;
    await expect(root.querySelectorAll(".reading")).toHaveLength(3);
    const roomSurface = grid.shadowRoot?.querySelector("luma-thermostat-list-card")?.shadowRoot?.querySelector('[part="surface"]');
    await expect(roomSurface?.querySelectorAll(".room-group")).toHaveLength(rooms.length);
    const apply = async (scenario: Scenario, text: string, routes: string[]) => {
      const current = grid.hass!;
      grid.hass = { ...current, states: { ...current.states, ...createMockHass(scenarioStates(scenario)).states } };
      await waitFor(() => expect(status).toHaveTextContent(text));
      await expect(litRoutes()).toEqual(routes);
    };
    await expect(litRoutes()).toEqual(["boiler"]);
    const particles = root.querySelector(".flow-particle")!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      await expect(getComputedStyle(particles).display).toBe("none");
    } else {
      await expect(getComputedStyle(particles).animationIterationCount).toBe("infinite");
      const pause = root.querySelector<HTMLButtonElement>(".flow-motion")!;
      pause.click();
      await waitFor(() => expect(getComputedStyle(particles).animationPlayState).toBe("paused"));
      pause.click();
      await waitFor(() => expect(getComputedStyle(particles).animationPlayState).toBe("running"));
    }
    await apply("idle", "Készenlét", []);
    await expect(root.querySelector(".status")).toHaveTextContent("az égő áll");
    await apply("cooling", "Hűt a klíma", ["air"]);
    await apply("water", "Melegvíz készül", ["water"]);
    await apply("mixed", "Hűtés + Melegvíz", ["air", "water"]);
    await apply("unavailable", "Hiányos állapotadat", []);
    await apply("heating", "Fűt a rendszer", ["boiler"]);
  },
};
export const Cooling: Story = { render: () => overview("cooling") };
export const HotWater: Story = { render: () => overview("water") };
export const Concurrent: Story = { render: () => overview("mixed") };
export const Standby: Story = { render: () => overview("idle") };
export const Unavailable: Story = { render: () => overview("unavailable") };
