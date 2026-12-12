import '../components/luma-climate-control';
import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { runAction } from "../helpers";
import { localize, localized, localizedMap } from "../localize";
import { lumaTokens } from "../styles";
import type { HomeAssistant, LovelaceCard } from "../types";
import { thermostatSummary } from "../climate";
interface Mode {
  mode: string;
  name?: string;
  icon?: string;
}
interface Config {
  type: string;
  entity: string;
  variant?: "default" | "thermostat" | "compact";
  name?: string;
  icon?: string;
  modes?: Mode[];
}
const labelsHu: Record<string, string> = {
  off: "Kikapcsolva",
  cool: "Hűtés",
  heat: "Fűtés",
  dry: "Párátlanítás",
  fan_only: "Ventiláció",
  auto: "Automata",
  unavailable: "Nem elérhető",
  unknown: "Ismeretlen",
};
const labelsEn: Record<string, string> = {off:"Off",cool:"Cooling",heat:"Heating",dry:"Dehumidifying",fan_only:"Fan",auto:"Auto",unavailable:"Unavailable",unknown:"Unknown"};
const icons: Record<string, string> = {
  off: "mdi:power",
  cool: "mdi:snowflake",
  heat: "mdi:fire",
  dry: "mdi:water-percent",
  fan_only: "mdi:fan",
  auto: "mdi:autorenew",
};
@customElement("luma-climate-card")
export class LumaClimateCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: Config;
  static styles = [
    lumaTokens,
    css`
      .thermostat-shell { container-type: inline-size; border: 0; background: transparent; box-shadow: none; overflow: visible; }
      .thermostat {
        display: grid;
        grid-template-columns: 44px minmax(0, 1fr) 16px;
        align-items: center;
        gap: 10px;
        width: 100%;
        min-height: 90px;
        padding: 12px;
        text-align: left;
        color: var(--primary-text-color);
        font: inherit;
        border: 1px solid var(--luma-border);
        border-radius: var(--luma-radius-card);
        background: linear-gradient(145deg, color-mix(in srgb, var(--tone) var(--mix), var(--luma-surface)), var(--luma-surface) 80%);
        cursor: pointer;
      }
      .thermostat:hover { border-color: color-mix(in srgb, var(--tone) 25%, var(--luma-border)); }
      .thermostat:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
      .thermostat-icon {
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        border-radius: var(--luma-radius-control);
        color: var(--tone);
        background: color-mix(in srgb, var(--tone) 12%, transparent);
      }
      .thermostat-icon ha-icon { --mdc-icon-size: 22px; }
      .thermostat-copy, .thermostat-header { min-width: 0; }
      .thermostat-header { display: flex; flex-wrap: wrap; align-items: baseline; gap: 3px 8px; }
      .thermostat-header .name { font-size: 14px; font-weight: 650; overflow-wrap: anywhere; }
      .temperatures {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        margin-top: 6px;
      }
      .temperatures > span { display: grid; gap: 2px; }
      .temperature-label { font-size: 10px; color: var(--luma-muted); }
      .temperature-value { font-size: 15px; line-height: 1.2; font-weight: 560; font-variant-numeric: tabular-nums; }
      .operation { display: inline-flex; align-items: center; gap: 4px; font-size: 10px; color: var(--luma-muted); }
      .operation::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--tone); flex: none; }
      .thermostat-arrow { --mdc-icon-size: 16px; color: var(--luma-muted); }
      @container (max-width: 240px) {
        .thermostat { grid-template-columns: 34px minmax(0, 1fr) 14px; gap: 8px; padding: 10px; }
        .thermostat-icon { width: 34px; height: 34px; }
      }
      @container (max-width: 180px) {
        .thermostat { grid-template-columns: minmax(0, 1fr) 14px; }
        .thermostat-icon { display: none; }
      }
      .standalone-climate { padding: 8px; border-radius: var(--luma-radius-card); }
      .card {
        display: grid;
        grid-template-columns: 44px minmax(110px, 1fr) auto;
        grid-template-areas: "icon copy actions";
        align-items: center;
        gap: 12px;
        min-height: 84px;
        padding: 16px 17px;
        border: 1px solid color-mix(in srgb, var(--tone) 16%, transparent);
        border-radius: 20px;
        background: linear-gradient(
          145deg,
          color-mix(in srgb, var(--tone) 9%, var(--luma-surface)),
          color-mix(in srgb, var(--tone) 3%, var(--luma-surface)) 55%,
          var(--luma-surface)
        );
        box-shadow: 0 12px 34px color-mix(in srgb, var(--tone) 6%, transparent);
      }
      .icon {
        grid-area: icon;
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        border-radius: 14px;
        color: var(--tone);
        background: color-mix(in srgb, var(--tone) 15%, transparent);
      }
      .icon ha-icon {
        --mdc-icon-size: 23px;
      }
      .copy {
        grid-area: copy;
        min-width: 0;
      }
      .name {
        font-size: 15px;
        font-weight: 700;
      }
      .subtitle {
        margin-top: 4px;
        color: var(--luma-muted);
        font-size: 11px;
      }
      .actions {
        grid-area: actions;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .action {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-height: 38px;
        padding: 0 13px;
        border: 1px solid
          color-mix(in srgb, var(--primary-text-color) 8%, transparent);
        border-radius: 999px;
        color: var(--primary-text-color);
        background: color-mix(
          in srgb,
          var(--primary-text-color) 5%,
          transparent
        );
        font: inherit;
        font-size: 11px;
        font-weight: 680;
        white-space: nowrap;
        transition: 0.16s ease;
      }
      .action ha-icon {
        --mdc-icon-size: 16px;
      }
      .action:hover {
        transform: translateY(-1px);
        background: color-mix(
          in srgb,
          var(--primary-text-color) 9%,
          transparent
        );
      }
      .action.active {
        border-color: color-mix(in srgb, var(--mode-tone) 20%, transparent);
        color: var(--mode-tone);
        background: color-mix(in srgb, var(--mode-tone) 13%, transparent);
      }
      @media (max-width: 599px) {
        .card {
          grid-template-columns: 40px minmax(0, 1fr);
          grid-template-areas: "icon copy" "actions actions";
          padding: 14px;
        }
        .icon {
          width: 40px;
          height: 40px;
          border-radius: 13px;
        }
        .actions {
          display: grid;
          grid-template-columns: repeat(var(--count), minmax(0, 1fr));
          gap: 6px;
          margin-top: 8px;
        }
        .action {
          min-width: 0;
          padding: 0 8px;
        }
        .action span {
          overflow: hidden;
          text-overflow: ellipsis;
        }
      }
    `,
  ];
  setConfig(c: Config) {
    if (!c?.entity) throw new Error("Luma climate requires entity.");
    this.config = c;
  }
  getCardSize() {
    return this.config?.variant === "thermostat" ? 2 : 1;
  }
  protected shouldUpdate(changed: PropertyValues<this>) {
    if ([...changed.keys()].some(key=>key!=="hass")) return true;
    const old = changed.get("hass") as HomeAssistant | undefined;
    return (
      !old || old.callService!==this.hass?.callService || old.locale!==this.hass?.locale || old.config!==this.hass?.config ||
      old.states[this.config!.entity] !== this.hass?.states[this.config!.entity]
    );
  }
  private async mode(mode: string) {
    if (!this.hass || !this.config) return;
    if (mode === "off")
      await this.hass.callService("climate", "turn_off", undefined, {
        entity_id: this.config.entity,
      });
    else
      await this.hass.callService(
        "climate",
        "set_hvac_mode",
        { hvac_mode: mode },
        { entity_id: this.config.entity },
      );
  }
  render() {
    if (!this.hass || !this.config) return nothing;
    if (this.config.variant === "compact") return html`<ha-card class="standalone-climate"><luma-climate-control .hass=${this.hass} .config=${this.config} .compact=${true} .alwaysVisible=${true}></luma-climate-control></ha-card>`;
    if (this.config.variant === "thermostat") return this.renderThermostat();
    const e = this.hass.states[this.config.entity],
      mode = e?.state || "unknown",
      target = e?.attributes.temperature,
      tone =
        mode === "heat"
          ? "var(--warning-color)"
          : mode === "cool"
            ? "var(--info-color, #65a9dc)"
            : mode === "dry"
              ? "#7b91cf"
              : mode === "off"
                ? "var(--secondary-text-color)"
                : "var(--primary-color)",
      subtitle = `${localizedMap(this.hass,labelsEn,labelsHu,mode)}${mode !== "off" && target != null ? ` · ${target}°C` : ""}`,
      modes = this.config.modes || [{mode:"off"},{mode:"cool"}];
    return html`<ha-card
      class="card"
      style=${`--tone:${tone};--count:${modes.length + 1}`}
      ><span class="icon"
        ><ha-icon
          icon=${this.config.icon || "mdi:air-conditioner"}
        ></ha-icon></span
      ><span class="copy"
        ><div class="name">${this.config.name || localized(this.hass,"Climate","Klíma")}</div>
        <div class="subtitle">${subtitle}</div></span
      ><span class="actions"
        >${modes.map(
          (m) =>
            html`<button
              class=${`action ${mode === m.mode ? "active" : ""}`}
              style=${`--mode-tone:${m.mode === "cool" ? "var(--info-color, #65a9dc)" : m.mode === "heat" ? "var(--warning-color)" : "var(--secondary-text-color)"}`}
              @click=${() => this.mode(m.mode)}
            >
              <ha-icon
                icon=${m.icon || icons[m.mode] || "mdi:circle-outline"}
              ></ha-icon
              ><span>${m.name || localizedMap(this.hass,labelsEn,labelsHu,m.mode)}</span>
            </button>`,
        )}<button
          class="action"
          @click=${() =>
            runAction(
              this,
              this.hass!,
              { action: "more-info" },
              this.config!.entity,
            )}
        >
          <ha-icon icon="mdi:tune-variant"></ha-icon
          ><span>${localize(this.hass, "details")}</span>
        </button></span
      ></ha-card
    >`;
  }

  private renderThermostat() {
    const hass = this.hass!, config = this.config!;
    const summary = thermostatSummary(hass.states[config.entity]);
    const tone = summary.active ? "var(--warning-color)" : "var(--secondary-text-color)";
    const format = (value: number | undefined) => value === undefined ? "—" : value.toLocaleString(hass.locale?.language || "en", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const unit = hass.config?.unit_system?.temperature || "°C";
    const name = config.name || localized(hass, "Heating", "Fűtés");
    const operation = summary.active
      ? localized(hass, "Requests heat", "Fűtést kér")
      : localized(hass, summary.en, summary.hu);
    return html`<ha-card class="thermostat-shell"><button class="thermostat" style=${`--tone:${tone};--mix:${summary.active?'8%':'1.5%'}`}
      aria-label=${`${name} · ${operation} · ${localized(hass, "Now", "Most")}: ${format(summary.current)} ${unit} · ${localized(hass, "Target", "Cél")}: ${format(summary.target)} ${unit} · ${localized(hass, "Settings", "Beállítások")}`}
      @click=${() => runAction(this, hass, { action: "more-info" }, config.entity)}>
      <span class="thermostat-icon"><ha-icon icon=${config.icon || "mdi:radiator"}></ha-icon></span>
      <span class="thermostat-copy">
        <span class="thermostat-header"><span class="name">${name}</span><span class="operation">${operation}</span></span>
        <span class="temperatures">
          <span><span class="temperature-label">${localized(hass, "Now", "Most")} · ${unit}</span><span class="temperature-value">${format(summary.current)}</span></span>
          <span><span class="temperature-label">${localized(hass, "Target", "Cél")} · ${unit}</span><span class="temperature-value">${format(summary.target)}</span></span>
        </span>
      </span>
      <ha-icon class="thermostat-arrow" icon="mdi:chevron-right" aria-hidden="true"></ha-icon>
    </button></ha-card>`;
  }
}
