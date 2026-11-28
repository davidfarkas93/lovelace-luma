import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, waitFor } from "storybook/test";
import "../src/index";
import { renderCard } from "../storybook/render-card";

export default { title: "Cards/Thermostat List" } satisfies Meta;

const config = {
  language: "hu",
  rooms: [
    { entity: "climate.living", name: "Nappali", icon: "mdi:sofa", climate: {
      entity: "climate.cooling", name: "Nappali klíma",
      modes: [{ mode: "off" }, { mode: "cool" }, { mode: "dry" }],
    } },
    { entity: "climate.bed", name: "Hálószoba", icon: "mdi:bed-king" },
    { entity: "climate.child", name: "Gyerekszoba", icon: "mdi:teddy-bear" },
    { entity: "climate.office", name: "Dolgozó", icon: "mdi:desk" },
  ],
};

const entities = {
  "climate.living": { state: "heat", attributes: { current_temperature: 21.5, temperature: 21.5, hvac_action: "idle" } },
  "climate.bed": { state: "heat", attributes: { current_temperature: 21.3, temperature: 21, hvac_action: "idle" } },
  "climate.child": { state: "heat", attributes: { current_temperature: 20.8, temperature: 21, hvac_action: "heating" } },
  "climate.office": { state: "off", attributes: { current_temperature: 21, temperature: 21 } },
  "climate.cooling": { state: "off", attributes: { hvac_modes: ["off", "cool", "dry"], temperature: 24 } },
};

export const Desktop: StoryObj = {
  render: () => renderCard("custom:luma-thermostat-list-card", config, entities, 830),
};
export const Phone: StoryObj = {
  render: () => renderCard("custom:luma-thermostat-list-card", config, entities, 365),
};
export const NoTelemetry: StoryObj = {
  render: () => renderCard("custom:luma-thermostat-list-card", config, {
    ...entities,
    "climate.living": { state: "unavailable" },
    "climate.child": { state: "heat", attributes: { restored: true, hvac_action: "heating", current_temperature: 20.8 } },
    "climate.cooling": { state: "unknown" },
  }, 365),
};

const comfortConfig = {
  ...config,
  name: "Szobák",
  presentation: "comfort",
  rooms: config.rooms.map((room, index) => index < 2
    ? { ...room, humidity_entity: index === 0 ? "sensor.living_humidity" : "sensor.bed_humidity" }
    : room),
};

export const PhoneComfortRows: StoryObj = {
  render: () => renderCard("custom:luma-thermostat-list-card", comfortConfig, {
    ...entities,
    "climate.office": { state: "heat", attributes: { current_temperature: 20.9, temperature: 21, hvac_action: "heating" } },
    "sensor.living_humidity": { state: 45, attributes: { unit_of_measurement: "%" } },
    "sensor.bed_humidity": { state: "unavailable" },
  }, 365),
  play: async ({ canvasElement }) => {
    const active = await waitFor(() => {
      const list = canvasElement.querySelector("luma-story-host")?.shadowRoot?.querySelector("luma-thermostat-list-card");
      const rows = list?.shadowRoot?.querySelectorAll(".room[data-heating]");
      if (rows?.length !== 2) throw Error("Waiting for the two heat requests");
      return rows;
    });
    const gap = active[1].getBoundingClientRect().top - active[0].getBoundingClientRect().bottom;
    await expect(gap).toBeGreaterThanOrEqual(4);
  },
};

const climatePage = (width: number) => renderCard("custom:luma-layout-card", {
    columns: 1,
    max_width: 860,
    gap: 16,
    cards: [
      { type: "custom:luma-hero-card", name: "Fűtés és hűtés", icon: "mdi:home-thermometer-outline" },
      { type: "custom:luma-route-tabs-card", name: "Fűtés és hűtés", fit_on_mobile: true, routes: [
        { url: "/demo/rooms", label: "Szobák" },
        { url: "/demo/history", label: "Előzmények" },
        { url: "/demo/boiler", label: "Kazán" },
        { url: "/demo/hot-water", label: "Melegvíz" },
      ] },
      { type: "custom:luma-heading-card", heading: "Szobák", icon: "mdi:floor-plan" },
      { type: "custom:luma-layout-card", columns: 1, surface: true, gap: 8, cards: [
        { type: "custom:luma-sensor-grid-card", items: [
          { entity: "sensor.indoor_temperature", name: "Benti átlag", icon: "mdi:home-thermometer-outline" },
          { entity: "sensor.indoor_humidity", name: "Benti pára", icon: "mdi:water-percent" },
        ] },
        { type: "custom:luma-thermostat-list-card", ...comfortConfig, show_heading: false },
      ] },
    ],
  }, {
    ...entities,
    "sensor.indoor_temperature": { state: 21.1, attributes: { unit_of_measurement: "°C" } },
    "sensor.indoor_humidity": { state: 49, attributes: { unit_of_measurement: "%" } },
    "sensor.living_humidity": { state: 45, attributes: { unit_of_measurement: "%" } },
  }, width);

export const AlignedClimatePage: StoryObj = {
  render: () => climatePage(1200),
};

export const AlignedClimatePagePhone: StoryObj = {
  render: () => climatePage(365),
};
