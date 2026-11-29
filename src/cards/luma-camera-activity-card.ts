import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { runAction } from "../helpers";
import { localize, localized } from "../localize";
import {entityAvailable} from "../presentation";
import { lumaTokens,lumaSurfaceStyles,lumaInteractionStyles } from "../styles";
import type { HomeAssistant, LovelaceCard } from "../types";
interface CameraItem {
  name: string;
  camera_entity: string;
  timeline_entity: string;
  timeline_path?: string;
  icon?: string;
}
interface CameraEvent {
  id?: string;
  timestamp?: string;
  snapshot?: string;
  url?: string;
  type?: string;
}
interface Config {
  type: string;
  display?: "default" | "dashboard";
  name?: string;
  cameras: CameraItem[];
  events_attribute?: string;
  security_path?: string;
}
type Child = HTMLElement & { hass?: HomeAssistant };
const meta: Record<string, { label: string; icon: string; color: string }> = {
  person: {
    label: "Személy",
    icon: "mdi:account",
    color: "var(--warning-color)",
  },
  vehicle: {
    label: "Jármű",
    icon: "mdi:car",
    color: "var(--info-color,var(--primary-color))",
  },
  animal: { label: "Állat", icon: "mdi:paw", color: "#8b5cf6" },
  package: {
    label: "Csomag",
    icon: "mdi:package-variant",
    color: "var(--success-color)",
  },
  ring: {
    label: "Csengetés",
    icon: "mdi:doorbell-video",
    color: "var(--error-color)",
  },
  motion: {
    label: "Mozgás",
    icon: "mdi:motion-sensor",
    color: "var(--primary-color)",
  },
};
@customElement("luma-camera-activity-card")
export class LumaCameraActivityCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: Config;
  @state() private live?: CameraItem;
  @state() private selected?: CameraEvent;
  @state() private signed = "";
  @state() private loaded = false;
  @state() private playerLoading = false;
  @state() private playerError = false;
  @query(".live-host") private liveHost?: HTMLElement;
  private child?: Child;
  private signingKey = "";
  static styles = [
    lumaTokens,
    css`
      :host {
        display: block;
      }
      ha-card {
        display: grid;
        grid-template-columns: minmax(220px, 36%) minmax(0, 1fr);
        min-height: 150px;
        overflow: hidden;
        border: 1px solid color-mix(in srgb, var(--tone) 16%, transparent);
        border-radius: var(--luma-radius-card);
        background: linear-gradient(
          145deg,
          color-mix(in srgb, var(--tone) 7%, var(--luma-surface)),
          var(--luma-surface) 70%
        );
        box-shadow: var(--luma-shadow);
      }
      .media {
        position: relative;
        min-height: 150px;
        padding: 0;
        border: 0;
        overflow: hidden;
        color: inherit;
        background: color-mix(in srgb, var(--tone) 8%, var(--luma-surface));
        font: inherit;
        cursor: pointer;
      }
      .media:disabled {
        cursor: default;
      }
      .media img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        opacity: 0;
        transition:
          opacity 0.2s,
          transform 0.22s ease;
      }
      .media img.ready {
        opacity: 1;
      }
      .media:not(:disabled):hover img {
        transform: scale(1.025);
      }
      .media-play {
        position: absolute;
        right: 12px;
        bottom: 12px;
        z-index: 2;
        display: grid;
        place-items: center;
        width: 34px;
        height: 34px;
        border-radius: 50%;
        color: white;
        background: rgba(8, 10, 14, 0.5);
        box-shadow: 0 7px 20px rgba(0, 0, 0, 0.22);
        backdrop-filter: blur(8px);
        transition:
          transform 0.18s ease,
          background 0.18s ease;
      }
      .media:hover .media-play,
      .media:focus-visible .media-play {
        transform: scale(1.08);
        background: var(--tone);
      }
      .media-play ha-icon {
        --mdc-icon-size: 19px;
      }
      .placeholder {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        color: var(--luma-muted);
        background: linear-gradient(
          145deg,
          color-mix(in srgb, var(--tone) 10%, var(--luma-surface)),
          var(--luma-surface)
        );
      }
      .placeholder::after {
        content: "";
        position: absolute;
        inset: 0;
        transform: translateX(-100%);
        background: linear-gradient(
          100deg,
          transparent 30%,
          color-mix(in srgb, var(--primary-text-color) 10%, transparent),
          transparent 70%
        );
        animation: shimmer 1.5s infinite;
      }
      .content {
        display: grid;
        grid-template-rows: 1fr auto;
        gap: 12px;
        padding: 17px;
      }
      .copy {
        display: grid;
        align-content: center;
      }
      .eyebrow {
        display: flex;
        align-items: center;
        gap: 6px;
        color: var(--tone);
        font-size: 10px;
        font-weight: 780;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }
      .eyebrow ha-icon {
        --mdc-icon-size: 16px;
      }
      .title {
        margin-top: 7px;
        font-size: 17px;
        font-weight: var(--luma-weight-title);
      }
      .time {
        margin-top: 4px;
        color: var(--luma-muted);
        font-size: 11px;
      }
      .actions {
        display: flex;
        align-items: center;
        gap: 7px;
        overflow-x: auto;
      }
      .action {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-height: 34px;
        padding: 0 10px;
        border: 0;
        border-radius: 999px;
        color: var(--primary-color);
        background: color-mix(in srgb, var(--primary-color) 10%, transparent);
        font: inherit;
        font-size: 10px;
        font-weight: 720;
        white-space: nowrap;
        cursor: pointer;
      }
      .action.primary {
        color: white;
        background: var(--primary-color);
      }
      .action ha-icon {
        --mdc-icon-size: 16px;
      }
      .all {
        margin-left: auto;
      }
      .dialog {
        position: fixed;
        inset: 0;
        z-index: 1000;
        display: grid;
        place-items: center;
        padding: 18px;
        background: rgba(10, 12, 18, 0.7);
        backdrop-filter: blur(12px);
      }
      .live-panel {
        position: relative;
        width: min(940px, 100%);
        overflow: hidden;
        border-radius: 22px;
        background: #08090c;
        box-shadow: 0 28px 90px rgba(0, 0, 0, 0.48);
      }
      .live-head {
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 12px 14px;
        color: white;
        background: rgba(18, 20, 28, 0.94);
        font-size: 12px;
        font-weight: 720;
      }
      .close {
        margin-left: auto;
        display: grid;
        place-items: center;
        width: 34px;
        height: 34px;
        border: 0;
        border-radius: 50%;
        color: white;
        background: rgba(255, 255, 255, 0.1);
        cursor: pointer;
      }
      .live-host {
        min-height: 240px;
      }
      .live-host > * {
        display: block;
        width: 100%;
      }
      .recording {
        position: relative;
      }
      .recording video {
        display: block;
        width: 100%;
        max-height: 78vh;
        background: #000;
      }
      .video-state {
        position: absolute;
        inset: 0;
        z-index: 1;
        display: grid;
        place-items: center;
        align-content: center;
        gap: 9px;
        pointer-events: none;
        color: rgba(255, 255, 255, 0.8);
        background: linear-gradient(
          145deg,
          rgba(22, 25, 34, 0.82),
          rgba(5, 6, 9, 0.55)
        );
        font-size: 10px;
        font-weight: 720;
        letter-spacing: 0.04em;
      }
      .video-state ha-icon {
        --mdc-icon-size: 30px;
      }
      .video-state.loading ha-icon {
        animation: pulse 1.15s ease-in-out infinite;
      }
      @keyframes pulse {
        50% {
          transform: scale(0.88);
          opacity: 0.48;
        }
      }
      @keyframes shimmer {
        to {
          transform: translateX(100%);
        }
      }
      @media (max-width: 599px) {
        ha-card {
          grid-template-columns: 112px minmax(0, 1fr);
          min-height: 126px;
        }
        .media {
          min-height: 126px;
        }
        .media-play {
          right: 8px;
          bottom: 8px;
          width: 30px;
          height: 30px;
        }
        .content {
          padding: 13px;
          gap: 9px;
        }
        .title {
          font-size: 14px;
        }
        .action span {
          display: none;
        }
        .action {
          width: 34px;
          padding: 0;
        }
        .all {
          display: none;
        }
        .dialog {
          padding: 8px;
        }
        .live-panel {
          border-radius: 18px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .placeholder::after,
        .video-state.loading ha-icon {
          animation: none;
        }
        .media img {
          transition: opacity 0.2s;
        }
      }
    `,
    lumaSurfaceStyles,lumaInteractionStyles,css`
      :host{container-type:inline-size}ha-card{grid-template-columns:128px minmax(0,1fr);min-height:112px}.media{min-height:112px}.content{padding:14px;gap:10px}.eyebrow{font-size:11px;font-weight:500;text-transform:none;letter-spacing:0;color:var(--luma-muted)}.eyebrow ha-icon{--mdc-icon-size:15px}.title{font-size:14px;font-weight:650;margin-top:0;line-height:1.4}.event-kind{font-size:11px;font-weight:500;color:var(--luma-muted)}.time{font-size:11px;margin-top:4px}.actions{flex-wrap:wrap;overflow:visible;gap:4px}.action{min-height:44px;font-size:11px;font-weight:500;padding:8px;border-radius:10px;background:transparent;color:var(--primary-text-color);width:auto}.action:hover{background:var(--luma-hover-surface)}.action span{display:inline}.all{display:inline-flex}.live-label{font-size:10px;color:var(--luma-muted);flex-basis:100%}.placeholder::after{animation:none;display:none}.placeholder.loading::after{display:block;animation:shimmer 1.5s infinite}.media-play{width:36px;height:36px}.media-caption{position:absolute;left:8px;top:8px;padding:4px 6px;border-radius:6px;font-size:10px;color:white;background:#0009}.action.primary{background:transparent;color:var(--primary-text-color)}
      @container(max-width:380px){ha-card{grid-template-columns:96px minmax(0,1fr)}.content{padding:12px;gap:8px}.action{padding:6px}.media-play{right:8px;bottom:8px}}
      @container(max-width:260px){ha-card{grid-template-columns:1fr}.media{min-height:110px}}
      :host([dashboard]){display:grid;height:100%}.dashboard{box-sizing:border-box;height:100%;padding:18px 20px;grid-template-columns:76px minmax(0,1fr);grid-template-areas:'head head' 'media copy' 'actions actions';grid-template-rows:auto auto 1fr;gap:10px;align-content:start;background:linear-gradient(135deg,color-mix(in srgb,var(--primary-color) 8%,var(--luma-surface)),var(--luma-surface))}.dashboard .dashboard-title{grid-area:head;display:flex;align-items:start;justify-content:space-between;gap:8px;color:var(--luma-muted);font-size:var(--luma-text-xs);font-weight:750;letter-spacing:.08em;text-transform:uppercase}.dashboard .event-age{white-space:nowrap;padding:4px 7px;border-radius:99px;background:color-mix(in srgb,var(--primary-color) 12%,var(--luma-surface));color:var(--primary-text-color);font-size:10px;letter-spacing:0;text-transform:none;font-weight:600}.dashboard .media{grid-area:media;min-height:65px;height:65px;border-radius:var(--luma-radius-control)}.dashboard .content{display:contents}.dashboard .copy{grid-area:copy;min-width:0;align-self:center}.dashboard .actions{grid-area:actions;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;gap:6px;margin-top:2px}.dashboard .action{box-sizing:border-box;justify-content:flex-start;min-width:0;width:100%;min-height:40px;padding:7px 9px;gap:7px;border:1px solid var(--luma-border);border-radius:10px;background:color-mix(in srgb,var(--primary-text-color) 4%,transparent)}.dashboard .action.all{margin-left:0}.dashboard .action ha-icon{flex:0 0 16px}.dashboard .action span{min-width:0;white-space:normal;overflow-wrap:anywhere;line-height:1.2}.dashboard .time{overflow-wrap:anywhere}.dashboard .media-play{inset:50% auto auto 50%;width:30px;height:30px;translate:-50% -50%;background:rgba(8,10,14,.68)}.dashboard .media-play ha-icon{--mdc-icon-size:18px}
      .dashboard .media{background:linear-gradient(135deg,color-mix(in srgb,var(--primary-color) 19%,var(--luma-surface)),color-mix(in srgb,var(--primary-text-color) 5%,var(--luma-surface)));border:1px solid var(--luma-border)}
      @media(prefers-reduced-motion:reduce){.placeholder.loading::after{animation:none}.media img{transition:none}}
    `,
  ];
  setConfig(c: Config) {
    if (!c?.cameras?.length) throw Error("cameras required");
    this.toggleAttribute("dashboard",c.display === "dashboard");
    this.config = {
      events_attribute: "events",
      ...c,
    };
    this.signingKey = "";
  }
  getCardSize() {
    return 3;
  }
  protected shouldUpdate(changed: PropertyValues<this>) {
    if ([...changed.keys()].some(key=>key!=="hass")) return true;
    const old = changed.get("hass") as HomeAssistant | undefined;
    return (
      !old || old.locale!==this.hass?.locale ||
      this.config!.cameras.some(
        (c) =>
          old.states[c.timeline_entity] !==
          this.hass?.states[c.timeline_entity],
      )
    );
  }
  protected updated(changed: PropertyValues<this>) {
    if (changed.has("hass")||changed.has("config" as never)) void this.signLatest();
    if (changed.has("live" as never)) void this.mountLive();
  }
  private latest() {
    if (!this.hass || !this.config) return undefined;
    const all = this.config.cameras.flatMap((camera) => {
      const entity=this.hass!.states[camera.timeline_entity];
      if(!entityAvailable(entity))return [];
      const raw =
        entity.attributes[
          this.config!.events_attribute || "events"
        ];
      return (Array.isArray(raw) ? (raw as CameraEvent[]) : []).map(
        (event) => ({ camera, event }),
      );
    });
    return all
      .filter((x) => x.event.timestamp && Number.isFinite(new Date(x.event.timestamp).getTime()))
      .sort(
        (a, b) =>
          new Date(b.event.timestamp!).getTime() -
          new Date(a.event.timestamp!).getTime(),
      )[0];
  }
  private async signLatest() {
    const latest = this.latest(),
      path = latest?.event.snapshot || "";
    if(!path){this.signingKey="";this.signed="";this.loaded=false;return;}
    if(path===this.signingKey)return;
    this.signingKey = path;
    this.loaded = false;this.signed="";
    try {
      const r = await this.hass?.callWS?.<{ path?: string } | string>({
        type: "auth/sign_path",
        path,
        expires: 3600,
      });
      if (this.signingKey === path)
        this.signed = typeof r === "string" ? r : r?.path || path;
    } catch {
      if(this.signingKey===path)this.signed = path;
    }
  }
  private async mountLive() {
    if (!this.live || !this.liveHost) return;
    const helpers = await window.loadCardHelpers?.();
    if (!helpers || !this.live) return;
    this.child = helpers.createCardElement({
      type: "custom:advanced-camera-card",
      cameras: [{ camera_entity: this.live.camera_entity }],
      dimensions: { aspect_ratio_mode: "dynamic" },
      live: { auto_play: ["selected", "visible"] },
    }) as Child;
    this.child.hass = this.hass;
    this.liveHost.replaceChildren(this.child);
  }
  private async signPath(path?: string, expires = 600) {
    if (!path || !this.hass?.callWS) return path;
    try {
      const r = await this.hass.callWS<{ path?: string } | string>({
        type: "auth/sign_path",
        path,
        expires,
      });
      return typeof r === "string" ? r : r?.path || path;
    } catch {
      return path;
    }
  }
  private async openEvent(event: CameraEvent) {
    if (!event.url) return;
    this.live = undefined;
    this.playerLoading = true;
    this.playerError = false;
    this.selected = {
      ...event,
      url: await this.signPath(event.url),
      snapshot: event.snapshot
        ? this.signed || (await this.signPath(event.snapshot))
        : undefined,
    };
  }
  private closeEvent() {
    this.selected = undefined;
    this.playerLoading = false;
    this.playerError = false;
  }
  private startPlayback(event: Event) {
    this.playerLoading = false;
    void (event.currentTarget as HTMLVideoElement).play().catch(() => {});
  }
  private relative(value?: string) {
    const ms = Date.now() - new Date(value || 0).getTime(),
      m = Math.max(0, Math.round(ms / 60000));
    return m < 1
      ? localized(this.hass,"just now","most")
      : m < 60
        ? localized(this.hass,`${m} min ago`,`${m} perce`)
        : m < 1440
          ? localized(this.hass,`${Math.floor(m/60)} h ago`,`${Math.floor(m / 60)} órája`)
          : localized(this.hass,`${Math.floor(m/1440)} d ago`,`${Math.floor(m / 1440)} napja`);
  }
  render() {
    if (!this.hass || !this.config) return nothing;
    const latest = this.latest(),
      m = meta[latest?.event.type || "motion"] || {
        label: localized(this.hass,"Activity","Aktivitás"),
        icon: "mdi:motion-sensor",
        color: "var(--primary-color)",
      };
    const unavailable=this.config.cameras.some(c=>!entityAvailable(this.hass!.states[c.timeline_entity]));
    return html`<ha-card class=${this.config.display === "dashboard" ? "dashboard" : ""} style="--tone:var(--luma-state-neutral)"
        >${this.config.display === "dashboard" ? html`<div class="dashboard-title"><span>${this.config.name || localized(this.hass,"Camera activity","Kameraaktivitás")}</span>${latest?.event.timestamp?html`<span class="event-age">${this.relative(latest.event.timestamp)}</span>`:nothing}</div>` : nothing}<button
          class="media"
          aria-label=${localized(this.hass,"Play latest recording","Legutóbbi felvétel lejátszása")}
          ?disabled=${!latest?.event.url}
          @click=${() => latest && void this.openEvent(latest.event)}
        >
          ${this.signed
            ? html`<span class=${`placeholder ${!this.loaded?"loading":""}`}
                  ><ha-icon icon="mdi:camera-outline"></ha-icon></span
                ><img
                  class=${this.loaded ? "ready" : ""}
                  src=${this.signed}
                  alt=""
                  @load=${() => (this.loaded = true)} @error=${()=>{this.signed="";this.loaded=false;}}
                />`
            : html`<span class="placeholder"
                ><ha-icon icon="mdi:camera-off-outline"></ha-icon
              ></span>`}${latest?.event.url
            ? html`<span class="media-play"
                ><ha-icon icon="mdi:play"></ha-icon
              ></span>`
            : nothing}
          ${this.signed&&this.config.display!=="dashboard"?html`<span class="media-caption">${localized(this.hass,"Recording","Felvétel")}</span>`:nothing}
        </button>
        <div class="content">
          <div class="copy">
            <div class="title">
              ${latest ? html`${latest.camera.name}<span class="event-kind" title=${latest.event.type || ""}> · ${localized(this.hass,{Személy:"Person",Jármű:"Vehicle",Állat:"Animal",Csengetés:"Doorbell",Mozgás:"Motion",Csomag:"Package"}[m.label]||m.label,m.label)}</span>` : unavailable?localized(this.hass,"Activity unavailable","Aktivitás nem elérhető"):localized(this.hass,"No recent events","Nincs friss esemény")}
            </div>
            <div class="time">
              ${latest
                ? `${this.config.display === "dashboard" ? "" : `${this.relative(latest.event.timestamp)} · `}${localized(this.hass,"latest event","legutóbbi esemény")}`
                : localized(this.hass,"Use the live-view buttons to open cameras","A kamerák elérhetők az élőkép gombokkal")}
            </div>
          </div>
          ${latest&&unavailable?html`<div class="time">${localized(this.hass,"Some cameras are unavailable","Egyes kamerák nem elérhetők")}</div>`:nothing}
          <div class="actions">
            ${this.config.cameras.map(
              (c) =>
                html`<button
                  title=${`${c.name} · ${localized(this.hass,"Live view","Élőkép")}`} aria-label=${`${c.name} · ${localized(this.hass,"Live view","Élőkép")}`} class=${`action ${c === latest?.camera ? "primary" : ""}`}
                  @click=${() => {
                    this.selected = undefined;
                    this.live = c;
                  }}
                >
                  <ha-icon icon=${c.icon || "mdi:cctv"}></ha-icon
                  ><span>${c.name}</span>
                </button>`,
            )}${latest?.camera.timeline_path || this.config!.security_path ? html`<button
              class="action all"
              @click=${() =>
                runAction(this, this.hass!, {
                  action: "navigate",
                  navigation_path:
                    latest?.camera.timeline_path || this.config!.security_path!,
                })}
            >
              <ha-icon icon="mdi:timeline-clock-outline"></ha-icon
              ><span>${localize(this.hass, "open_timeline")}</span>
            </button>` : nothing}
          </div>
        </div></ha-card
      >${this.live
        ? html`<div
            class="dialog"
            @click=${(e: Event) => {
              if (e.target === e.currentTarget) this.live = undefined;
            }}
          >
            <div class="live-panel">
              <div class="live-head">
                <ha-icon icon=${this.live.icon || "mdi:cctv"}></ha-icon>${this
                  .live.name}
                ${localized(this.hass,"live view","élőkép")}<button
                  class="close"
                  @click=${() => (this.live = undefined)}
                >
                  <ha-icon icon="mdi:close"></ha-icon>
                </button>
              </div>
              <div class="live-host"></div>
            </div>
          </div>`
        : nothing}${this.selected?.url
        ? html`<div
            class="dialog"
            role="dialog"
            aria-modal="true"
            @click=${(e: Event) => {
              if (e.target === e.currentTarget) this.closeEvent();
            }}
          >
            <div class="live-panel recording">
              <button
                class="close"
                aria-label=${localize(this.hass, "dismiss")}
                @click=${() => this.closeEvent()}
              >
                <ha-icon icon="mdi:close"></ha-icon></button
              >${this.playerLoading || this.playerError
                ? html`<span
                    class=${`video-state ${this.playerError ? "error" : "loading"}`}
                    ><ha-icon
                      icon=${this.playerError
                        ? "mdi:video-off-outline"
                        : "mdi:play-circle-outline"}
                    ></ha-icon
                    ><span
                      >${this.playerError
                        ? localized(this.hass,"VIDEO UNAVAILABLE","A VIDEÓ NEM ELÉRHETŐ")
                        : localized(this.hass,"LOADING VIDEO","VIDEÓ BETÖLTÉSE")}</span
                    ></span
                  >`
                : nothing}<video
                src=${this.selected.url}
                poster=${this.selected.snapshot || ""}
                controls
                preload="auto"
                .autoplay=${true}
                .muted=${true}
                playsinline
                webkit-playsinline
                @canplay=${this.startPlayback}
                @playing=${() => (this.playerLoading = false)}
                @error=${() => {
                  this.playerLoading = false;
                  this.playerError = true;
                }}
              ></video>
            </div>
          </div>`
        : nothing}`;
  }
}
