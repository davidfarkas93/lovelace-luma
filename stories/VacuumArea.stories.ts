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

const config = {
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
};

function page(state: string) {
  return html`<div style="width:min(980px,calc(100% - 24px));margin:16px auto;">
    <luma-vacuum-area-card ${ref(node => {
      if (!node) return;
      const card = node as LumaVacuumAreaCard;
      const calls: ServiceCall[] = [];
      const hass = createMockHass({
        [config.entity]: { state, attributes: { supported_features: 16384 } },
        [config.mode_entity]: { state: "vacuum", attributes: { options: ["vacuum", "mop", "both"] } },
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
            } };
          }, 60);
        },
      };
      card.setConfig(config);
      card.hass = base;
    })}></luma-vacuum-area-card></div>`;
}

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
    root.querySelectorAll<HTMLButtonElement>(".mode")[1].click();
    await card.updateComplete;
    start().click();
    await card.updateComplete;
    await expect(root.querySelector(".summary")?.textContent).toContain("Living room · Hallway");
    await expect(calls()).toEqual([]);
    start().click();
    await waitFor(() => expect(calls()[0]?.service).toBe("select_option"));
    await waitFor(() => expect(calls()[1]).toEqual({
      domain: "vacuum", service: "clean_area", data: { cleaning_area_id: ["living_room", "hallway"] },
      target: { entity_id: "vacuum.robot" },
    }));
  },
};

export const AlreadyCleaning: Story = { render: () => page("cleaning") };
