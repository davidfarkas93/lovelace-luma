import type { Meta, StoryObj } from "@storybook/web-components-vite";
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
    "sensor.living_humidity": { state: 45, attributes: { unit_of_measurement: "%" } },
    "sensor.bed_humidity": { state: "unavailable" },
  }, 365),
};

export const AlignedClimatePage: StoryObj = {
  render: () => renderCard("custom:luma-layout-card", {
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
      { type: "custom:luma-thermostat-list-card", ...comfortConfig },
    ],
  }, entities, 1200),
};
