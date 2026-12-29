import { html } from "lit";
import { ref } from "lit/directives/ref.js";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, waitFor } from "storybook/test";
import "../src/index";
import { createMockHass, type ServiceCall } from "../storybook/mock-hass";
import type { LumaVacuumAreaCard } from "../src/cards/luma-vacuum-area-card";

const meta: Meta = { title: "Patterns/Room cleaning", parameters: { layout: "fullscreen" } };
export default meta;
type Story = StoryObj;

const config: Parameters<LumaVacuumAreaCard["setConfig"]>[0] = {
  type: "custom:luma-vacuum-area-card",
  entity: "vacuum.robot",
  mode_entity: "select.cleaning_mode",
  areas: [
    { area_id: "living_room", name: "Living room", icon: "mdi:sofa-outline" },
    { area_id: "hallway", name: "Hallway", icon: "mdi:door" },
    { area_id: "bedroom", name: "Bedroom", icon: "mdi:bed-outline" },
  ],
  modes: [
    { value: "vacuum", label: "Vacuum" },
    { value: "mop", label: "Mop" },
    { value: "both", label: "Both", summary: "Vacuum and mop" },
  ],
  confirmation_readings: [
    { label: "Suction", entity: "vacuum.robot", attribute: "fan_speed", modes: ["vacuum", "both"],
      state_map: { max: "Maximum", balanced: "Balanced" } },
    { label: "Water level", entity: "select.mop_intensity", modes: ["mop", "both"],
      state_map: { moderate: "Moderate", low: "Low" } },
  ],
};

function page(state: string, changeWater = false) {
  return html`<div style="width:min(980px,calc(100% - 24px));margin:16px auto;">
    <luma-vacuum-area-card ${ref(node => {
      if (!node) return;
      const card = node as LumaVacuumAreaCard;
      const calls: ServiceCall[] = [];
      const hass = createMockHass({
        [config.entity]: { state, attributes: { supported_features: 16384, fan_speed: "max" } },
        [config.mode_entity]: { state: "both", attributes: { options: ["vacuum", "mop", "both"] } },
        "select.mop_intensity": { state: "moderate" },
      });
      const base = {
        ...hass,
        locale: { language: "en" },
        callWS: async <T,>() => ({ options: { vacuum: { area_mapping: {
          living_room: ["1"], hallway: ["2", "3"], bedroom: ["4"],
        } } } }) as T,
        callService: async (...[domain, service, data, target]: Parameters<typeof hass.callService>) => {
          calls.push({ domain, service, data, target });
          card.dataset.calls = JSON.stringify(calls);
          if (service === "select_option") window.setTimeout(() => {
            const current = card.hass!;
            const select = current.states[config.mode_entity];
            card.hass = { ...current, states: {
              ...current.states, [config.mode_entity]: { ...select, state: String(data?.option) },
              "select.mop_intensity": { ...current.states["select.mop_intensity"], state: changeWater ? "low" : "moderate" },
            } };
          }, 60);
        },
      };
      card.setConfig(config);
      card.hass = base;
    })}></luma-vacuum-area-card></div>`;
}

export const ReadyToStart: Story = {
  render: () => page("docked"),
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<LumaVacuumAreaCard>("luma-vacuum-area-card")!;
    await card.updateComplete;
    const root = card.shadowRoot!;
    root.querySelector<HTMLButtonElement>(".room")!.click();
    await card.updateComplete;
    await expect(root.querySelector(".start")).toBeEnabled();

    const icon = root.querySelector<HTMLElement>(".room[aria-pressed='true'] .mark ha-icon")!;
    const iconRoot = icon.shadowRoot!;
    const original = [...iconRoot.childNodes];
    const graphic = document.createElement("span");
    graphic.style.cssText = "display:inline-flex;vertical-align:middle;width:15px;height:15px";
    // Emulate the native icon's inline graphic inside the HA icon host.
    iconRoot.replaceChildren(graphic);
    try {
      const offset = graphic.getBoundingClientRect().top - icon.getBoundingClientRect().top;
      await expect(Math.abs(offset)).toBeLessThan(0.5);
    } finally {
      iconRoot.replaceChildren(...original);
    }
  },
};

export const SelectAndConfirm: Story = {
  render: () => page("docked"),
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<LumaVacuumAreaCard>("luma-vacuum-area-card")!;
    await card.updateComplete;
    const root = card.shadowRoot!;
    const start = () => root.querySelector<HTMLButtonElement>(".start")!;
    const calls = () => JSON.parse(card.dataset.calls ?? "[]") as ServiceCall[];
    await expect(start()).toBeDisabled();
    root.querySelectorAll<HTMLButtonElement>(".room").forEach((button, index) => {
      if (index < 2) button.click();
    });
    await card.updateComplete;
    start().click();
    await card.updateComplete;
    await expect(root.querySelector(".summary")?.textContent).toContain("Living room · Hallway");
    await expect(root.querySelector(".confirmation-readings")?.textContent).toContain("Maximum");
    await expect(root.querySelector(".confirmation-readings")?.textContent).toContain("Moderate");
    await expect(calls()).toEqual([]);
    start().click();
    await waitFor(() => expect(calls()[0]).toEqual({
      domain: "vacuum", service: "clean_area", data: { cleaning_area_id: ["living_room", "hallway"] },
      target: { entity_id: "vacuum.robot" },
    }));
  },
};

export const ReviewChangedSettings: Story = {
  render: () => page("docked", true),
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<LumaVacuumAreaCard>("luma-vacuum-area-card")!;
    await card.updateComplete;
    const root = card.shadowRoot!;
    const start = () => root.querySelector<HTMLButtonElement>(".start")!;
    const calls = () => JSON.parse(card.dataset.calls ?? "[]") as ServiceCall[];
    root.querySelector<HTMLButtonElement>(".room")!.click();
    root.querySelectorAll<HTMLButtonElement>(".mode")[1].click();
    await card.updateComplete;
    start().click();
    await card.updateComplete;
    await expect(root.querySelector(".confirmation-readings")?.textContent).toContain("Moderate");
    await expect(root.querySelector(".confirmation-readings")?.textContent).not.toContain("Suction");
    start().click();
    await waitFor(() => expect(root.querySelector(".confirmation-readings")?.textContent).toContain("Low"));
    await expect(root.querySelector(".settings-note")?.textContent).toContain("The robot reported new settings.");
    await expect(calls().map(call => call.service)).toEqual(["select_option"]);
    start().click();
    await waitFor(() => expect(calls().map(call => call.service)).toEqual(["select_option", "clean_area"]));
  },
};

export const AlreadyCleaning: Story = { render: () => page("cleaning") };
