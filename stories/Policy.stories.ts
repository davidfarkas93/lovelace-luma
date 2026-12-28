import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, waitFor } from "storybook/test";
import { createMockHass, type EntityDefinition } from "../storybook/mock-hass";
import type { LumaPolicyCard } from "../src/cards/luma-policy-card";

const policyEntity = "sensor.charger_policy";
const resetEntity = "button.charger_policy_reset";
const defaults = { low: 180, high: 420, adaptive: true };
const config = {
  type: "custom:luma-policy-card",
  policy_entity: policyEntity,
  reset_entity: resetEntity,
  status: {
    entity: "sensor.charger_policy_state",
    states: { winter: { label: "Téli hibrid", detail: "A működési görbe rövid napelemes ablakot jelez.", tone: "warning" as const } },
  },
  summary: [
    { entity: "sensor.charger_effective_import", label: "Hálózati limit indításkor" },
    { entity: "sensor.charger_active_import", label: "Hálózati limit töltéskor" },
    { entity: "sensor.charger_solar_minimum", label: "Hasznos PV-küszöb" },
  ],
  details: [{ entity: "sensor.charger_solar_days", label: "Tanulási napok" }],
  limits: [{ lower: "low", upper: "high", strict: true }],
  groups: [
    {
      name: "Szezonális tanulás", description: "Napelemes időablak és rásegítés", icon: "mdi:solar-power",
      sections: [{ title: "Határok", fields: [
        { key: "low", entity: "number.charger_low", label: "Rövid napelemes ablak" },
        { key: "high", entity: "number.charger_high", label: "Hosszú napelemes ablak" },
        { key: "adaptive", entity: "switch.charger_adaptive", label: "Adaptív rásegítés" },
      ] }],
    },
  ],
};

interface Args { width: number; unavailable: boolean }
function example({ width, unavailable }: Args) {
  const page = document.createElement("section");
  page.style.width = `min(${width}px, calc(100vw - 24px))`;
  page.style.margin = "16px auto";
  const card = document.createElement("luma-policy-card") as LumaPolicyCard;
  card.setConfig(config);
  const calls: string[] = [];
  let effective = { ...defaults, low: 240 };
  let revision = 1;
  const refresh = () => {
    const overrides = Object.fromEntries((Object.keys(defaults) as Array<keyof typeof defaults>)
      .filter(key => effective[key] !== defaults[key]).map(key => [key, effective[key]]));
    const entities: Record<string, EntityDefinition> = {
      [policyEntity]: {
        state: unavailable ? "unavailable" : Object.keys(overrides).length,
        attributes: { deploy: defaults, effective, overrides, revision },
      },
      [resetEntity]: { state: "unknown" },
      "sensor.charger_policy_state": { state: unavailable ? "unavailable" : "winter" },
      "sensor.charger_effective_import": { state: unavailable ? "unknown" : 2500, attributes: { unit_of_measurement: "W" } },
      "sensor.charger_active_import": { state: 2300, attributes: { unit_of_measurement: "W" } },
      "sensor.charger_solar_minimum": { state: 1750, attributes: { unit_of_measurement: "W" } },
      "sensor.charger_solar_days": { state: 21, attributes: { unit_of_measurement: "d" } },
      "number.charger_low": { state: effective.low, attributes: { min: 0, max: 720, step: 15, unit_of_measurement: "min" } },
      "number.charger_high": { state: effective.high, attributes: { min: 15, max: 900, step: 15, unit_of_measurement: "min" } },
      "switch.charger_adaptive": { state: effective.adaptive ? "on" : "off" },
    };
    card.hass = createMockHass(entities, call => {
      const entity = String(call.target?.entity_id);
      calls.push(entity);
      if (entity === resetEntity) effective = { ...defaults };
      else if (entity === "number.charger_low") effective = { ...effective, low: Number(call.data?.value) };
      else if (entity === "number.charger_high") effective = { ...effective, high: Number(call.data?.value) };
      else if (entity === "switch.charger_adaptive") effective = { ...effective, adaptive: call.service === "turn_on" };
      revision++;
      queueMicrotask(refresh);
    });
    card.hass.locale = { language: "hu" };
    page.dataset.calls = calls.join(",");
  };
  refresh();
  page.append(card);
  return page;
}

const meta: Meta<Args> = {
  title: "Charging/Policy",
  args: { width: 1060, unavailable: false },
  parameters: { layout: "fullscreen" },
  render: example,
};
export default meta;
type Story = StoryObj<Args>;
export const Desktop: Story = {};
export const Unavailable: Story = { args: { width: 374, unavailable: true } };
export const MobileEditor: Story = {
  args: { width: 374 },
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<LumaPolicyCard>("luma-policy-card")!;
    await card.updateComplete;
    const root = card.shadowRoot!;
    root.querySelector<HTMLButtonElement>(".group-entry")!.click();
    await card.updateComplete;
    for (const [key, value] of [["low", "450"], ["high", "540"]]) {
      const input = root.querySelector<HTMLInputElement>(`#field-${key}`)!;
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    await card.updateComplete;
    root.querySelector<HTMLFormElement>("form")!.requestSubmit();
    await waitFor(() => expect(card.parentElement?.dataset.calls).toBe("number.charger_high,number.charger_low"));
    await waitFor(() => expect(root.querySelector(".status-card .badge")?.textContent?.trim()).toBe("2 aktív"));
    root.querySelector<HTMLButtonElement>(".status-card .secondary")!.click();
    await card.updateComplete;
    await expect(card.parentElement?.dataset.calls).toBe("number.charger_high,number.charger_low");
    root.querySelector<HTMLButtonElement>(".confirmation .danger")!.click();
    await waitFor(() => expect(root.querySelector(".status-card .badge")?.textContent?.trim()).toBe("0 aktív"));
  },
};
