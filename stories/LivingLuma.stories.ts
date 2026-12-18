import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, render } from "lit";
import "../src/index";
import { lumaTokens } from "../src/styles";
import { createMockHass, type EntityDefinition, type ServiceCall } from "../storybook/mock-hass";
import type { LovelaceCard } from "../src/types";

const meta: Meta = { title: "Rooms / Living Luma", parameters: { layout: "fullscreen" } };
export default meta;
type Story = StoryObj;
type Card = Record<string, unknown>;

const lights = [
  ["light.sofa", "Kanapé", "mdi:floor-lamp-outline"],
  ["light.living_spot", "Nappali spot", "mdi:track-light"],
  ["light.island", "Konyhasziget", "mdi:ceiling-light-outline"],
  ["light.counter", "Munkapult", "mdi:led-strip-variant"],
  ["light.kitchen_spot", "Konyhai spot", "mdi:track-light"],
] as const;
const scenes = [
  ["film", "Film", "mdi:movie-open-outline", "#8f79c9", ["light.sofa"]],
  ["relax", "Esti pihenés", "mdi:weather-night", "#bd925b", ["light.sofa", "light.living_spot"]],
  ["guests", "Vendégek", "mdi:account-group-outline", "#b88c5d", ["light.sofa", "light.island", "light.living_spot"]],
  ["cooking", "Főzés", "mdi:chef-hat", "#6f9e8c", ["light.island", "light.counter", "light.kitchen_spot"]],
  ["bright", "Teljes fény", "mdi:brightness-7", "#7195b6", lights.map(([id]) => id)],
  ["off", "Összes le", "mdi:lightbulb-multiple-off-outline", "var(--secondary-text-color)", []],
] as const;
const shades = [
  ["back_l", "Hátsó bal"], ["back_r", "Hátsó jobb"],
  ["terrace_l", "Terasz bal"], ["terrace_r", "Terasz jobb"], ["kitchen", "Konyha"],
] as const;

const styles = `
  .luma-living-page {
    width: min(1120px, calc(100% - 28px)); margin: 14px auto 24px;
    container: living-page / inline-size;
  }
  .luma-living-page .page-heading {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 4px 2px 6px; margin-bottom: 12px;
  }
  .luma-living-page h1 {
    margin: 0; color: var(--primary-text-color); font-size: clamp(24px, 3.2cqi, 36px);
    line-height: 1.18; letter-spacing: -.035em;
  }
  .luma-living-page .room-tv { width: min(100%, 240px); }
  .luma-living-page .page-heading.tv-idle .room-tv { width: auto; flex: none; }
  .luma-living-page .canvas { display: grid; gap: 14px; }
  .luma-living-page .panels { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; align-items: stretch; }
  .luma-living-page .light-panel::part(surface) { height: 100%; }
  .luma-living-page .utilities { display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 14px; min-width: 0; }
  .luma-living-page .utilities > * { min-width: 0; }
  @container living-page (max-width: 660px) {
    .luma-living-page .panels { grid-template-columns: minmax(0, 1fr); }
    .luma-living-page .utilities { grid-template-rows: auto auto; }
  }
  @container living-page (max-width: 490px) {
    .luma-living-page .page-heading { flex-direction: column; align-items: flex-start; gap: 9px; margin-bottom: 9px; }
    .luma-living-page .room-tv { width: 100%; }
    .luma-living-page .page-heading.tv-idle { flex-direction: row; align-items: center; }
    .luma-living-page h1 { font-size: 24px; }
    .luma-living-page .canvas, .luma-living-page .panels, .luma-living-page .utilities { gap: 11px; }
  }
`;

function livingLuma(playing: boolean, inlineLightsOff = false) {
  const page = document.createElement("main");
  page.className = "luma-living-page";
  const stylesheet = document.createElement("style");
  stylesheet.textContent = lumaTokens.cssText.replaceAll(":host", ".luma-living-page") + styles;
  const content = document.createElement("div");
  page.append(stylesheet, content);

  const coverState = (position: number): EntityDefinition => ({
    state: position > 0 ? "open" : "closed",
    attributes: { current_position: position, supported_features: 11 },
  });
  const lampState = (on: boolean, brightness = 180): EntityDefinition => ({
    state: on ? "on" : "off", attributes: {
      supported_color_modes: ["brightness"], color_mode: "brightness", brightness,
    },
  });
  const definitions: Record<string, EntityDefinition> = {
    "sensor.temperature": { state: 22.4, attributes: { unit_of_measurement: "°C" } },
    "sensor.humidity": { state: 46, attributes: { unit_of_measurement: "%" } },
    "sensor.pm25": { state: 8, attributes: { unit_of_measurement: "µg/m³" } },
    "climate.heating": { state: "heat", attributes: {
      current_temperature: 22.4, temperature: 22.5, hvac_action: "heating", hvac_modes: ["heat", "off"],
      min_temp: 16, max_temp: 28, target_temp_step: 0.5,
    } },
    "climate.ac": { state: "off", attributes: {
      current_temperature: 22.4, temperature: 23, hvac_action: "off", hvac_modes: ["cool", "heat", "dry", "off"],
      min_temp: 16, max_temp: 30, target_temp_step: 0.5,
    } },
    "fan.purifier": { state: "on" },
    "humidifier.room": { state: "off" },
    "remote.tv": { state: playing ? "on" : "off" },
    "media_player.tv": { state: playing ? "playing" : "off", attributes: {
      app_name: "YouTube", media_title: "Planet Earth", volume_level: 0.28,
    } },
    "media_player.shield": { state: "off" },
    "media_player.smartbox": { state: "off" },
    "cover.room": coverState(60),
    "sensor.open_shades": { state: 5 },
    ...Object.fromEntries(shades.flatMap(([id]) => [
      [`cover.${id}`, coverState(60)], [`automation.${id}`, { state: "on" }],
    ])),
    ...Object.fromEntries(lights.map(([id], index) => [id, lampState(index === 0 || index === 3)])),
    ...Object.fromEntries(scenes.map(([id]) => [`scene.${id}`, { state: "2026-12-17T17:00:00Z" }])),
  };
  let motion: ReturnType<typeof setTimeout> | undefined;
  let lightName = "";
  let lampOpen = false;
  const cards: LovelaceCard[] = [];

  function card(config: Card, className = "") {
    const element = document.createElement(String(config.type).replace("custom:", "")) as LovelaceCard;
    element.setConfig(config);
    if (className) element.className = className;
    cards.push(element);
    return element;
  }
  const link = (hash: string) => ({ action: "navigate", navigation_path: `#${hash}` });
  const heading = (title: string, icon: string) => ({ type: "custom:luma-heading-card", heading: title, icon });
  const layout = (cards: Card[], surface = false) => ({
    type: "custom:luma-layout-card", cards, surface, columns: 1, tablet_columns: 1, mobile_columns: 1, gap: 0,
  });
  const row = (entity: string, name: string, icon: string) => ({ type: "custom:luma-control-card", variant: "row", entity, name, icon });
  const popup = (hash: string, name: string, icon: string, cards: Card[]) => card({
    type: "custom:luma-popup-card", hash, name, icon, cards,
  });

  const roomTV = card({
    type: "custom:luma-control-card", compact: true, entity: "media_player.tv", name: "TCL TV", icon: "mdi:television",
    artwork: false, tap_action: link("living-tv"),
    off_action: { action: "perform-action", perform_action: "media_player.turn_on", target: { entity_id: "media_player.tv" } },
  }, "room-tv");
  const visibleScenes = inlineLightsOff ? scenes.filter(([id]) => id !== "off") : scenes;
  const sceneCard = card({
    type: "custom:luma-control-group-card", compact: true, layout: "stacked", columns: visibleScenes.length, mobile_columns: 3,
    heading: "Fényhangulatok", heading_icon: "mdi:palette-outline",
    items: visibleScenes.map(([id, name, icon, color]) => ({
      entity: `scene.${id}`, name, icon, color,
      tap_action: { action: "perform-action", perform_action: "scene.turn_on", data: { transition: 2 }, target: { entity_id: `scene.${id}` } },
      hold_action: { action: "more-info" },
    })),
  });
  const lightPanel = card(layout([
    { ...heading("Világítás", "mdi:lightbulb-group-outline"), active_entities: lights.map(([id]) => id), lights_off: inlineLightsOff },
    ...lights.map(([entity, name, icon]) => row(entity, name, icon)),
  ], true), "light-panel");
  const comfort = {
    type: "custom:luma-comfort-card", temperature_entity: "sensor.temperature", humidity_entity: "sensor.humidity",
    pm25_entity: "sensor.pm25", heating_entity: "climate.heating", air_conditioner_entity: "climate.ac",
    temperature_label: "Hőmérséklet", humidity_label: "Páratartalom", pm25_label: "PM2.5",
  };
  const heating = { type: "custom:luma-climate-card", entity: "climate.heating", name: "Fűtés", variant: "compact",
    icon: "mdi:radiator", modes: [{ mode: "heat" }, { mode: "off" }] };
  const comfortCard = card({ ...comfort, display: "dashboard", tap_action: link("living-comfort") });
  const shadeCard = card({
    type: "custom:luma-cover-group-card", name: "Árnyékolás", entity: "cover.room",
    open_count_entity: "sensor.open_shades", details_hash: "living-shades",
  });
  const comfortSheet = popup("living-comfort", "Komfort", "mdi:home-thermometer-outline", [
    { ...comfort, display: "details", climate: { entity: "climate.ac", name: "Klíma" } },
    heating,
    layout([
      row("fan.purifier", "Légtisztító", "mdi:air-purifier"),
      row("humidifier.room", "Párásító", "mdi:water-percent"),
    ]),
  ]);
  const shadeSheet = popup("living-shades", "Redőnyök és automatika", "mdi:window-shutter", [
    layout(shades.map(([id, name]) => ({
      type: "custom:luma-cover-group-card", entity: `cover.${id}`, name, variant: "row", automation_entity: `automation.${id}`,
    }))),
  ]);
  const tvSheet = popup("living-tv", "TCL TV", "mdi:television", [
    { type: "custom:luma-remote-card", name: "TCL TV", media_entity: "media_player.tv", remote_entity: "remote.tv" },
    layout([
      heading("Egyéb lejátszók", "mdi:television"),
      row("media_player.shield", "Shield", "mdi:television"),
      row("media_player.smartbox", "SmartBox", "mdi:television"),
    ]),
  ]);
  const fader = document.createElement("luma-light-fader-card") as LovelaceCard;
  cards.push(fader);

  page.addEventListener("hass-more-info", event => {
    const entity = (event as CustomEvent<{ entityId: string }>).detail.entityId;
    const light = lights.find(([id]) => id === entity);
    if (!light) return;
    lightName = light[1];
    fader.setConfig({ type: "custom:luma-light-fader-card", entity, name: lightName, icon: light[2],
      orientation: "horizontal", touch_controls: true, show_color: false, details: "none" });
    lampOpen = true;
    refresh();
  });

  function reconcileShades() {
    const members = shades.map(([id]) => definitions[`cover.${id}`]);
    definitions["sensor.open_shades"].state = members.filter(item => item.state === "open").length;
    const average = members.reduce((sum, item) => sum + Number(item.attributes?.current_position), 0) / members.length;
    definitions["cover.room"] = coverState(Math.round(average));
  }
  function toggleTV() {
    const on = definitions["media_player.tv"].state !== "off";
    definitions["media_player.tv"].state = on ? "off" : "playing";
    definitions["remote.tv"].state = on ? "off" : "on";
  }
  function command({ domain, service, data, target }: ServiceCall) {
    if (domain === "homeassistant" && service === "turn_off" && Array.isArray(target?.entity_id)) {
      for (const [lightId] of lights) {
        if (target.entity_id.includes(lightId)) definitions[lightId] = lampState(false);
      }
      refresh();
      return;
    }
    const id = String(target?.entity_id ?? data?.entity_id ?? "");
    const entity = definitions[id];
    if (!entity) return;
    if (domain === "scene" && service === "turn_on") {
      const scene = scenes.find(([key]) => `scene.${key}` === id);
      if (scene) for (const [lightId] of lights) {
        definitions[lightId] = lampState(scene[4].some(member => member === lightId));
      }
    } else if (id === "media_player.tv" && service === "turn_on") {
      if (entity.state === "off") toggleTV();
    } else if (domain === "remote" && service === "send_command") {
      if (data?.command === "KEYCODE_POWER") toggleTV();
      const tv = definitions["media_player.tv"];
      if (data?.command === "KEYCODE_MEDIA_PLAY_PAUSE" && tv.state !== "off") {
        tv.state = tv.state === "playing" ? "paused" : "playing";
      }
      if (data?.command === "KEYCODE_VOLUME_UP" || data?.command === "KEYCODE_VOLUME_DOWN") {
        const step = data.command === "KEYCODE_VOLUME_UP" ? 0.02 : -0.02;
        const volume = Number(tv.attributes?.volume_level ?? 0);
        tv.attributes = { ...tv.attributes, volume_level: Math.max(0, Math.min(1, volume + step)) };
      }
    } else if (domain === "cover" && service === "stop_cover") {
      clearTimeout(motion);
      for (const [key] of shades) {
        definitions[`cover.${key}`] = coverState(Number(definitions[`cover.${key}`].attributes?.current_position));
      }
      reconcileShades();
    } else if (domain === "cover" && (service === "open_cover" || service === "close_cover")) {
      clearTimeout(motion);
      const next = service === "open_cover" ? 100 : 0;
      const keys = id === "cover.room" ? shades.map(([key]) => `cover.${key}`) : [id];
      for (const [key] of shades) {
        const member = `cover.${key}`;
        definitions[member] = coverState(Number(definitions[member].attributes?.current_position));
      }
      entity.state = next ? "opening" : "closing";
      motion = setTimeout(() => {
        for (const key of keys) definitions[key] = coverState(next);
        reconcileShades();
        refresh();
      }, 1100);
    } else if (domain === "climate" && (service === "set_hvac_mode" || service === "turn_off")) {
      const mode = service === "turn_off" ? "off" : String(data?.hvac_mode);
      entity.state = mode;
      entity.attributes = { ...entity.attributes, hvac_action: mode === "off" ? "off" : mode === "heat" ? "heating" : mode === "cool" ? "cooling" : "drying" };
    } else if (domain === "climate" && service === "set_temperature") {
      entity.attributes = { ...entity.attributes, temperature: data?.temperature };
    } else if (domain === "light" && service === "turn_on" && typeof data?.brightness_pct === "number") {
      definitions[id] = lampState(true, Math.round(data.brightness_pct * 2.55));
    } else if (["toggle", "turn_on", "turn_off"].includes(service)) {
      entity.state = service === "toggle" ? entity.state === "on" ? "off" : "on" : service === "turn_on" ? "on" : "off";
    }
    refresh();
  }

  function refresh() {
    const hass = { ...createMockHass(definitions, command), editMode: false };
    for (const item of cards) item.hass = hass;
    render(html`
      <header class=${definitions["media_player.tv"].state === "off" ? "page-heading tv-idle" : "page-heading"}>
        <h1>Nappali és konyha</h1>${roomTV}
      </header>
      <div class="canvas">
        ${sceneCard}
        <div class="panels">
          ${lightPanel}
          <div class="utilities">${comfortCard}${shadeCard}</div>
        </div>
      </div>
      ${comfortSheet}${shadeSheet}${tvSheet}
      <luma-bottom-sheet .open=${lampOpen} .heading=${lightName} .icon=${"mdi:lightbulb-outline"}
        .closeLabel=${"Bezárás"} @sheet-dismiss=${() => { lampOpen = false; refresh(); }}>
        ${fader}
      </luma-bottom-sheet>
    `, content);
  }

  refresh();
  return page;
}

export const Everyday: Story = { render: () => livingLuma(false) };
export const Watching: Story = { render: () => livingLuma(true) };

export const InlineLightsOff: Story = { render: () => livingLuma(false,true) };
export const InlineLightsOffWatching: Story = { render: () => livingLuma(true,true) };
