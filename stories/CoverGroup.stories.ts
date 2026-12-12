import type { Meta, StoryObj } from "@storybook/web-components-vite";
import "../src/cards/luma-cover-group-card";
import "../src/cards/luma-dashboard-grid-card";
import "../src/cards/luma-layout-card";
import "../src/cards/luma-popup-card";
import type { LovelaceCard } from "../src/types";
import { renderCard } from "../storybook/render-card";
import { createMockHass, type EntityDefinition } from "../storybook/mock-hass";

const type = "custom:luma-cover-group-card";
const room = { entity: "cover.study", name: "Study", icon: "mdi:desk" };
const master = { entity: "cover.all", name: "All shades", icon: "mdi:home-outline", variant: "master",
  open_count_entity: "sensor.shades_open", confirm_open: true, confirm_close: true };
const attributes = (current_position: number) => ({ current_position, supported_features: 15 });

const meta: Meta = { title: "Cards/Cover Group", component: "luma-cover-group-card" };
export default meta;
type Story = StoryObj;

export const Closing: Story = {
  render: () => renderCard(type, room, { "cover.study": { state: "closing", attributes: attributes(42) } }, 420),
};

export const WholeHome: Story = {
  render: () => renderCard(type, master, {
    "cover.all": { state: "open", attributes: attributes(64) },
    "sensor.shades_open": { state: 4 },
  }, 420),
};

export const Unavailable: Story = {
  render: () => renderCard(type, room, {
    "cover.study": { state: "unavailable", attributes: attributes(0) },
  }, 420),
};

export const DetailRow: Story = {
  render: () => renderCard(type, { ...room, variant: "row", automation_entity: "automation.study_shade" }, {
    "cover.study": { state: "closing", attributes: attributes(42) },
    "automation.study_shade": { state: "on" },
  }, 720),
};

export const Dashboard: Story = {
  render: () => {
    const rooms = [
      { entity: "cover.lounge", name: "Living room", icon: "mdi:sofa" },
      room,
      { entity: "cover.kitchen", name: "Kitchen", icon: "mdi:countertop" },
      { entity: "cover.bedroom", name: "Bedroom", icon: "mdi:bed-king" },
      { entity: "cover.bathroom", name: "Bathroom", icon: "mdi:shower" },
    ];
    const states: Record<string, EntityDefinition> = {
      "cover.all": { state: "open", attributes: attributes(25) },
      "sensor.shades_open": { state: 2 },
    };
    for (const [index, shade] of rooms.entries()) {
      const position = index % 2 === 0 ? 0 : 55;
      states[shade.entity] = { state: position === 0 ? "closed" : "open", attributes: attributes(position) };
    }
    states["cover.lounge_left"] = { state: "open", attributes: attributes(70) };
    states["cover.lounge_right"] = { state: "closed", attributes: attributes(0) };
    states["automation.lounge_left"] = { state: "on" };
    states["automation.lounge_right"] = { state: "off" };
    const page = document.createElement("luma-layout-card") as LovelaceCard;
    page.style.width = "min(1180px, calc(100vw - 32px))";
    page.setConfig({
      type: "custom:luma-layout-card",
      columns: 1, gap: 0,
      cards: [
        {
          type: "custom:luma-dashboard-grid-card", columns: 3, tablet_columns: 2, mobile_columns: 2,
          items: [
            { card: { type, ...master } },
            ...rooms.map((shade, index) => ({ card: { type, ...shade, details_hash: `shade-${index}` } })),
          ],
        },
        ...rooms.map((shade, index) => ({
          type: "custom:luma-popup-card", hash: `shade-${index}`, name: shade.name, icon: shade.icon,
          cards: index === 0 ? [{
            type: "custom:luma-layout-card", columns: 1, gap: 0,
            cards: [
              { type, variant: "row", entity: "cover.lounge_left", name: "Left window", automation_entity: "automation.lounge_left" },
              { type, variant: "row", entity: "cover.lounge_right", name: "Right window", automation_entity: "automation.lounge_right" },
            ],
          }] : [{ type, variant: "row", entity: shade.entity, name: "Window shade" }],
        })),
      ],
    });
    page.hass = { ...createMockHass(states), editMode: false };
    return page;
  },
};
