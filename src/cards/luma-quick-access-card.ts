import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { ref } from "lit/directives/ref.js";
import { repeat } from "lit/directives/repeat.js";
import { favoriteLights } from "../favorite-lights";
import { activeEntities, entityAreaName } from "../helpers";
import { localized } from "../localize";
import { entityAvailable } from "../presentation";
import { lumaCardTitle, lumaHoverStyles, lumaTokens } from "../styles";
import type { HomeAssistant, LovelaceCard, LumaAction, LumaActiveConfig } from "../types";
import type { LumaControlGroupItem } from "./luma-control-group-card";
import "./luma-action-card";
import "./luma-control-card";
import "./luma-control-group-card";
import "./luma-layout-card";

interface SupportingSection { heading: string; icon?: string; cards: Record<string, unknown>[] }
interface Config {
  type: string;
  scenes?: LumaControlGroupItem[];
  scenes_heading?: string;
  active?: LumaActiveConfig;
  favorites?: { source_entity: string; exclude?: string[]; limit?: number; empty_text?: string };
  lights_off?: { tap_action: LumaAction; name?: string; confirmation?: string };
  sections?: SupportingSection[];
}
type ChildConfig = Record<string, unknown> & { type: string };
interface LightRow { entity: string; area?: string; action?: LumaAction }
const ACTIVE_PREVIEW_LIMIT = 4;

@customElement("luma-quick-access-card")
export class LumaQuickAccessCard extends LitElement implements LovelaceCard {
  @property({attribute:false}) hass?: HomeAssistant;
  @state() private config?: Config;
  @state() private view: "active" | "favorites" = "active";
  @state() private expanded = false;
  private childConfigs = new WeakMap<Element, string>();

  static styles = [lumaTokens, lumaHoverStyles, css`
    :host { display:block; min-width:0; }
    .section { min-width:0; padding-block:8px 12px; }
    .section + .section { border-top:1px solid var(--luma-border); padding-top:12px; }
    .section:first-child { padding-top:0; }
    .section:last-child { padding-bottom:0; }
    header {
      display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between;
      gap:6px 12px; margin-bottom:8px; padding-inline:4px;
    }
    h2 { display:flex; align-items:center; gap:8px; min-height:32px; margin:0; ${lumaCardTitle} }
    h2 ha-icon { color:var(--primary-color); --mdc-icon-size:18px; flex:none; }
    .light-views { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px; border-bottom:1px solid var(--luma-border); margin-bottom:5px; }
    .light-views button, .show-more {
      min-height:44px; border:0; background:transparent; color:var(--luma-muted); font:inherit;
      font-size:var(--luma-text-sm); font-weight:var(--luma-weight-strong); cursor:pointer;
    }
    .light-views button { border-radius:12px 12px 0 0; border-bottom:2px solid transparent; }
    .light-views button[aria-pressed=true] {
      border-bottom-color:var(--primary-color); color:var(--primary-color);
      background:color-mix(in srgb,var(--primary-color) 7%,transparent);
    }
    .show-more {
      display:flex; align-items:center; justify-content:space-between; gap:8px; width:100%;
      color:var(--primary-color); text-align:start;
    }
    .show-more ha-icon { --mdc-icon-size:17px; }
    button:focus-visible { outline:2px solid var(--primary-color); outline-offset:-2px; }
    .empty { margin:0; padding:12px 8px; color:var(--luma-muted); font-size:var(--luma-text-sm); }
  `];

  setConfig(config: Config) {
    if (!config || config.favorites && !config.favorites.source_entity) throw Error("A favorite lights source is required");
    if (config.sections?.some(section => !section.heading || !section.cards?.length)) throw Error("Each supporting section requires a heading and cards");
    this.config = config;
    this.view = "active";
    this.expanded = false;
  }
  getCardSize() { return 7; }

  private t(en: string, hu: string) { return localized(this.hass, en, hu); }

  private setChild(node: Element | undefined, config: ChildConfig) {
    if (!node) return;
    const signature = JSON.stringify(config);
    if (this.childConfigs.get(node) === signature) return;
    (node as LovelaceCard).setConfig(config);
    this.childConfigs.set(node, signature);
  }

  private heading(label: string, icon?: string) {
    return html`<h2>${icon ? html`<ha-icon icon=${icon} aria-hidden="true"></ha-icon>` : nothing}${label}</h2>`;
  }

  private lighting(hass: HomeAssistant, config: Config) {
    const active: LightRow[] = activeEntities(hass, config.active ?? {
      include: [{domain:"light",state:"on",exclude_groups:true}],
    }).filter(({entity}) => entityAvailable(entity) && entity.state === "on" && /^(light|switch)\./.test(entity.entity_id))
      .map(({entity, rule}) => ({entity:entity.entity_id, area:rule.area_name, action:rule.tap_action}));
    const favorites = config.favorites;
    const favoriteSource = favorites ? hass.states[favorites.source_entity] : undefined;
    const favoriteRows: LightRow[] = favorites && entityAvailable(favoriteSource)
      ? favoriteLights(hass, favorites.source_entity, favorites.exclude, favorites.limit).map(row => ({entity:row.entity_id}))
      : [];
    const showActive = this.view === "active" || !favorites;
    const rows = showActive ? active.slice(0, this.expanded ? active.length : ACTIVE_PREVIEW_LIMIT) : favoriteRows;
    const remainder = active.length - ACTIVE_PREVIEW_LIMIT;
    const empty = showActive ? this.t("No lights are on", "Nincs aktív lámpa")
      : !entityAvailable(favoriteSource) ? this.t("Favorite lights are unavailable", "A gyakori lámpák listája nem érhető el")
      : favorites?.empty_text || this.t("Favorites appear as you use your lights", "A lista használat közben automatikusan feltöltődik");
    const off = config.lights_off;
    return html`<section class="section">
      <header>
        ${this.heading(this.t("Lighting", "Világítás"), "mdi:lightbulb-multiple-outline")}
        ${off ? html`<luma-action-card .hass=${hass} ${ref(node => this.setChild(node, {
          type:"custom:luma-action-card", variant:"inline", name:off.name || this.t("All lights off", "Minden lámpa le"),
          icon:"mdi:lightbulb-group-off-outline", color:"var(--warning-color)", tap_action:off.tap_action,
          confirmation:off.confirmation || this.t("Confirm turning off all lights", "Minden lámpa lekapcsolásának megerősítése"),
        }))}></luma-action-card>` : nothing}
      </header>
      ${favorites ? html`<div class="light-views" role="group" aria-label=${this.t("Lighting view", "Világítás nézete")}>
        <button type="button" class="hover-surface" aria-pressed=${String(showActive)} @click=${() => this.view = "active"}>
          ${this.t("Active", "Aktív")} · ${active.length}
        </button>
        <button type="button" class="hover-surface" aria-pressed=${String(!showActive)} @click=${() => this.view = "favorites"}>
          ${this.t("Frequent", "Gyakori")}
        </button>
      </div>` : nothing}
      ${rows.length ? html`<div id="light-rows">${repeat(rows, row => row.entity, row => {
        const area = row.area || entityAreaName(hass, row.entity);
        const link = row.action && row.action.action !== "toggle";
        const child: ChildConfig = {
          type:"custom:luma-control-card", variant:link ? "link" : "row", display_as:"light", entity:row.entity,
          subtitle:area, icon:hass.states[row.entity]?.attributes.icon || "mdi:lightbulb-outline",
          tap_action:row.action, ...(link ? {hold_action:{action:"more-info"}} : {}),
        };
        return html`<luma-control-card .hass=${hass} ${ref(node => this.setChild(node, child))}></luma-control-card>`;
      })}</div>` : html`<p class="empty" role="status">${empty}</p>`}
      ${showActive && remainder > 0 ? html`<button type="button" class="show-more hover-surface"
        aria-expanded=${String(this.expanded)} aria-controls="light-rows" @click=${() => this.expanded = !this.expanded}>
        ${this.expanded ? this.t("Show fewer", "Kevesebb") : this.t(`Show more (${remainder})`, `További aktív lámpák (${remainder})`)}
        <ha-icon icon=${this.expanded ? "mdi:chevron-up" : "mdi:chevron-down"} aria-hidden="true"></ha-icon>
      </button>` : nothing}
    </section>`;
  }

  render() {
    const { config, hass } = this;
    if (!config || !hass) return nothing;
    return html`
      ${config.scenes?.length ? html`<section class="section">
        <header>${this.heading(config.scenes_heading || this.t("Scenes", "Fényhangulatok"), "mdi:palette-outline")}</header>
        <luma-control-group-card .hass=${hass} ${ref(node => this.setChild(node, {
          type:"custom:luma-control-group-card", items:config.scenes, columns:3, layout:"stacked", embedded:true,
        }))}></luma-control-group-card>
      </section>` : nothing}
      ${this.lighting(hass, config)}
      ${config.sections?.map(section => html`<section class="section">
        <header>${this.heading(section.heading, section.icon)}</header>
        <luma-layout-card .hass=${hass} ${ref(node => this.setChild(node, {
          type:"custom:luma-layout-card", columns:1, tablet_columns:1, mobile_columns:1, gap:0, cards:section.cards,
        }))}></luma-layout-card>
      </section>`)}
    `;
  }
}
