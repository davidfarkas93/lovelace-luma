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
