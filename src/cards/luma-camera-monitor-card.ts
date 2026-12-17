import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { keyed } from "lit/directives/keyed.js";
import { groupCameraEvents, type CameraEvent } from "../camera-events";
import { cameraEventLabel, signCameraPath } from "../camera-media";
import { localized } from "../localize";
import { entityAvailable } from "../presentation";
import { lumaInteractionStyles, lumaSurfaceStyles, lumaTokens } from "../styles";
import type { HomeAssistant, LovelaceCard } from "../types";
import { securityCardHeading, securityCardStyles } from "../security-card-styles";
import "../components/luma-bottom-sheet";

interface Camera {
  name: string;
  preview_entity: string;
  timeline_entity: string;
  live_card: Record<string, unknown> & { type: string };
}

interface Config {
  type: string;
  cameras: Camera[];
  events_attribute?: string;
  group_seconds?: number;
  max_events?: number;
}

interface Entry {
  key: string;
  camera: number;
  event: CameraEvent;
  time: number;
}

type Child = HTMLElement & { hass?: HomeAssistant };

@customElement("luma-camera-monitor-card")
export class LumaCameraMonitorCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: Config;
  @state() private open = false;
  @state() private filter: number | null = 0;
  @state() private camera = 0;
  @state() private selected?: Entry;
  @state() private media?: { url?: string; poster?: string };
  @state() private failed = false;
  private generation = 0;
  private mounting = new WeakSet<HTMLElement>();
  private trigger?: HTMLElement;

  static styles = [lumaTokens, lumaSurfaceStyles, lumaInteractionStyles, securityCardStyles, css`
    :host { display:block; min-width:0; container-type:inline-size }
    ha-card.security-card.monitor-overview { padding-bottom:0 }
    .heading,.feed-header,.timeline-link,.filters,.event,.summary {
      display:flex; align-items:center; gap:8px; min-width:0;
    }
    h2 { margin:0; font-size:var(--luma-text-md) }
    .heading { margin-bottom:13px }
    .heading ha-icon,.summary ha-icon,.timeline-link { color:var(--primary-color) }
    .feeds { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px }
    .feed { min-width:0 }
    .feed-header { justify-content:space-between; margin-bottom:8px; padding-inline:1px; font-size:var(--luma-text-sm); line-height:1.35 }
    .dot { width:7px; height:7px; border-radius:50%; background:var(--luma-state-success) }
    .dot[data-offline] { background:var(--luma-muted) }
    .preview { position:relative; border-radius:var(--luma-radius-control); overflow:hidden; background:var(--luma-surface); aspect-ratio:16/9 }
    .preview button { position:absolute; inset:0; width:100%; display:flex; justify-content:flex-end; align-items:flex-end; padding:7px }
    .preview button ha-icon { padding:4px; background:#0b141cee; color:#fff; border-radius:7px }
    button { border:0; background:transparent; color:inherit; font:inherit; cursor:pointer }
    .summary,.timeline-link { min-height:44px; width:100%; text-align:left; padding-inline:0 }
    .summary time { font-variant-numeric:tabular-nums }
    .summary .play { display:grid; place-items:center; margin-left:auto; width:24px; height:24px; border-radius:50%; background:color-mix(in srgb,var(--primary-color) 14%,transparent) }
    .summary .play ha-icon { --mdc-icon-size:14px }
    .summary time,.event small { color:var(--luma-muted); font-size:var(--luma-text-xs) }
    .summary span,.event strong,.event small { display:block }
    .summary span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap }
    .timeline-link { border-top:1px solid var(--luma-border); font-weight:650 }
    .timeline-link ha-icon:last-child,.event time { margin-left:auto }
    .monitor { display:grid; grid-template-columns:minmax(0,1.8fr) minmax(245px,1fr); gap:12px; align-items:start }
    .viewer { display:grid; gap:8px; min-width:0 }
    .viewer-caption { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:5px 9px; color:var(--luma-muted); font-size:var(--luma-text-xs) }
    .viewer-caption strong { color:var(--primary-text-color); font-size:var(--luma-text-sm) }
    .player { position:relative; width:100%; border-radius:var(--luma-radius-control); overflow:hidden }
    .player video { display:block; width:100%; height:min(62vh,560px); background:#080d13; object-fit:contain }
    .placeholder { display:grid; place-items:center; min-height:110px; color:var(--luma-muted); text-align:center; padding:14px }
    .filters { flex-wrap:wrap }
    .filters button,.back { min-height:44px; padding:5px 9px; border-radius:9px; background:var(--luma-control-surface) }
    .filters button[aria-pressed=true] { color:var(--primary-color); background:color-mix(in srgb,var(--primary-color) 13%,transparent) }
    .events { min-width:0 }
    .event { width:100%; border-top:1px solid var(--luma-border); min-height:52px; text-align:left; padding:6px 3px }
    .event[aria-pressed=true] { color:var(--primary-color); background:color-mix(in srgb,var(--primary-color) 8%,transparent) }
    .event small { margin-top:3px }
    .event time,.axis-labels { font-variant-numeric:tabular-nums }
    .event-list { max-height:330px; overflow:auto }
    .axis { position:relative; height:43px; margin:4px 8px; }
    .axis::before { content:""; position:absolute; left:0; right:0; top:15px; height:3px; border-radius:4px; background:var(--luma-border) }
    .marker { position:absolute; top:0; width:28px; height:32px; transform:translateX(-50%); display:grid; place-items:center; }
    .marker::before { content:""; width:5px; height:10px; border-radius:4px; background:var(--primary-color); }
    .marker[aria-pressed=true]::before { background:var(--warning-color); width:8px; height:15px }
    .axis-labels { position:absolute; left:0; right:0; bottom:0; display:flex; justify-content:space-between; font-size:var(--luma-text-xs); color:var(--luma-muted); pointer-events:none }
    @media(max-width:760px) { .monitor { grid-template-columns:minmax(0,1fr) } .player video { height:min(56vh,480px) } }
    @container(max-width:530px) { .feeds { grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px } .feed:first-child { grid-column:1/-1 } }
  `];

  setConfig(config: Config): void {
    if (!config?.cameras?.length || config.cameras.some(camera =>
      !camera.name || !camera.preview_entity?.startsWith("camera.") || !camera.timeline_entity || !camera.live_card?.type
    )) throw new Error("Camera names, preview entities, timelines, and live cards are required.");
    this.close();
    this.config = config;
  }

  getCardSize(): number { return 5; }

  protected updated(): void {
    if (!this.hass) return;
    this.renderRoot.querySelectorAll<HTMLElement>("[data-player-host]").forEach(host => {
      const current = host.firstElementChild as Child | null;
      if (current) { current.hass = this.hass; return; }
      if (!this.mounting.has(host)) void this.mountPlayer(host);
    });
  }

  private async mountPlayer(host: HTMLElement): Promise<void> {
    this.mounting.add(host);
    try {
      const index = Number(host.dataset.playerHost);
      const camera = this.config?.cameras[index];
      const helpers = await window.loadCardHelpers?.();
      if (!host.isConnected || !camera || camera !== this.config?.cameras[index]) return;
      if (!helpers) throw new Error("Card helpers unavailable");
      const card = helpers.createCardElement(host.hasAttribute("data-preview") ? {
        type:"picture-entity", entity:camera.preview_entity, camera_view:"live",
        show_name:false, show_state:false, aspect_ratio:"16:9", fit_mode:"contain",
        tap_action:{action:"none"},
      } : camera.live_card) as Child;
      card.hass = this.hass;
      host.replaceChildren(card);
    } catch {
      if (host.isConnected) host.textContent = localized(this.hass, "Camera unavailable", "A kamerakép nem elérhető");
    }
  }

  private entries(index: number): Entry[] {
    const source = this.config!.cameras[index];
    const entity = this.hass?.states[source.timeline_entity];
    const raw = entityAvailable(entity) ? entity.attributes[this.config!.events_attribute || "events"] : undefined;
    if (!Array.isArray(raw)) return [];
    return groupCameraEvents((raw as CameraEvent[]).filter(event => event?.type !== "lowMemory" && !!event?.timestamp), this.config?.group_seconds ?? 30)
      .flatMap((event, position) => {
        const time = Date.parse(event.timestamp!);
        return Number.isFinite(time) ? [{ key:`${index}:${event.id || event.timestamp + ":" + position}`, camera:index, event, time }] : [];
      });
  }

  private recent(filter: number | null): Entry[] {
    const cameras = this.config!.cameras;
    const entries = filter === null ? cameras.flatMap((_,index) => this.entries(index)) : this.entries(filter);
    return entries.sort((a,b) => b.time - a.time).slice(0, this.config!.max_events ?? 24);
  }

  private time(value: number, date = false): string {
    return new Intl.DateTimeFormat(this.hass?.locale?.language, {
      timeZone: this.hass?.config?.time_zone, hour:"2-digit", minute:"2-digit",
      ...(date ? { month:"short", day:"numeric" } as const : {}),
    }).format(value);
  }

  private async select(entry: Entry, reveal = false): Promise<void> {
    const generation = ++this.generation;
    this.selected = entry;
    this.camera = entry.camera;
    this.media = undefined;
    this.failed = false;
    if (reveal && matchMedia("(max-width:760px)").matches) {
      this.renderRoot.querySelector(".viewer")?.scrollIntoView({block:"start"});
    }
    const [url,poster] = await Promise.all([
      signCameraPath(this.hass,entry.event.url,600),
      signCameraPath(this.hass,entry.event.snapshot,600),
    ]);
    if (generation === this.generation) this.media = {url,poster};
  }

  private openMonitor(trigger: HTMLElement, filter: number | null, entry?: Entry): void {
    this.trigger = trigger;
    this.open = true;
    this.filter = filter;
    this.camera = filter ?? 0;
    this.live();
    const latest = entry || (filter === null ? this.recent(null)[0] : undefined);
    if (latest) void this.select(latest);
  }

  private live(): void {
    ++this.generation;
    this.selected = undefined;
    this.media = undefined;
    this.failed = false;
  }

  private close(): void {
    this.open = false;
    this.live();
    const trigger = this.trigger;
    this.trigger = undefined;
    if (trigger) requestAnimationFrame(() => this.renderRoot.querySelector<HTMLElement>(
      trigger.dataset.returnFocus || ".timeline-link"
    )?.focus());
  }

  private label(entry: Entry): string { return cameraEventLabel(this.hass,entry.event.type); }

  private renderFeed(camera: Camera, index: number) {
    const entity = this.hass?.states[camera.preview_entity];
    const online = entityAvailable(entity);
    const latest = this.recent(index)[0];
    const label = localized(this.hass,"Open live view","Élőkép megnyitása");
    return html`<article class="feed">
      <div class="feed-header"><strong>${camera.name}</strong><span class="dot" ?data-offline=${!online}
        role="img" aria-label=${online ? localized(this.hass,"Online","Elérhető") : localized(this.hass,"Unavailable","Nem elérhető")}></span></div>
      <div class="preview">
        ${!this.open ? html`<div data-preview data-player-host=${index}></div>` : nothing}
        <button class="interactive" id=${`feed-${index}`} data-return-focus=${`#feed-${index}`}
          aria-label=${`${camera.name} · ${label}`} @click=${(event: Event) => this.openMonitor(event.currentTarget as HTMLElement,index)}>
          <ha-icon icon="mdi:arrow-expand" aria-hidden="true"></ha-icon>
        </button>
      </div>
      ${latest ? html`<button class="summary security-control interactive" id=${`latest-${index}`} data-return-focus=${`#latest-${index}`}
        @click=${(event: Event) => this.openMonitor(event.currentTarget as HTMLElement,index,latest)}>
        <ha-icon icon="mdi:motion-sensor" aria-hidden="true"></ha-icon><span>${this.label(latest)}</span>
        <time>${this.time(latest.time)}</time><span class="play"><ha-icon icon="mdi:play" aria-hidden="true"></ha-icon></span></button>` :
        html`<div class="summary security-control">${localized(this.hass,"No recent events","Nincs friss esemény")}</div>`}
    </article>`;
  }

  private renderRecording() {
    if (!this.media) return html`<div class="placeholder" role="status">${localized(this.hass,"Loading recording…","Felvétel betöltése…")}</div>`;
    if (this.failed || !this.media.url) return html`<div class="placeholder" role="status">${localized(this.hass,"Recording unavailable","A felvétel nem elérhető")}</div>`;
    return keyed(this.selected!.key, html`<video controls autoplay muted playsinline
      src=${this.media.url} poster=${this.media.poster || nothing} @error=${() => { this.failed = true; }}></video>`);
  }

  private renderAxis(entries: Entry[]) {
    if (!entries.length) return nothing;
    const end = Math.max(Date.now(),entries[0].time);
    const start = Math.min(end-3600000,entries[entries.length-1].time);
    // Keep an evenly spaced set of keyboard targets. The list still contains every event.
    const occupied = new Set<number>();
    const ordered = [...entries].sort((a,b) => Number(this.selected?.key === b.key) - Number(this.selected?.key === a.key));
    return html`<div class="axis">
      ${ordered.map(entry => {
        const bucket = Math.min(11,Math.floor((entry.time-start)/(end-start)*12));
        const active = this.selected?.key === entry.key;
        if (occupied.has(bucket)) return nothing;
        occupied.add(bucket);
        return html`<button class="marker interactive" style=${`left:${(bucket+.5)/12*100}%`}
          aria-label=${`${this.time(entry.time,true)} · ${this.config!.cameras[entry.camera].name} · ${this.label(entry)}`}
          aria-pressed=${active} @click=${() => void this.select(entry,true)}></button>`;
      })}
      <div class="axis-labels"><time>${this.time(start,true)}</time><time>${this.time(end)}</time></div>
    </div>`;
  }

  private renderMonitor() {
    if (!this.open) return nothing;
    const entries = this.recent(this.filter);
    const cameras = this.config!.cameras;
    const selectFilter = (index: number | null) => {
      this.filter = index;
      if (index !== null && index !== this.camera) { this.camera = index; this.live(); }
      this.renderRoot.querySelector(".event-list")?.scrollTo({top:0});
    };
    return html`<div class="monitor">
      <div class="viewer">
        <div class="viewer-caption">
          <strong>${cameras[this.camera].name}</strong>
          <span>${this.selected ? `${this.label(this.selected)} · ${this.time(this.selected.time,true)}` : localized(this.hass,"Live","Élőkép")}</span>
        </div>
        <div class="player">${this.selected ? this.renderRecording() :
          keyed(this.camera,html`<div data-player-host=${this.camera}></div>`)}</div>
        <div class="filters" aria-label=${localized(this.hass,"Filter by camera","Kameraszűrő")}>
          <button class="interactive" aria-pressed=${this.filter === null} @click=${() => selectFilter(null)}>${localized(this.hass,"All cameras","Összes kamera")}</button>
          ${cameras.map((camera,index) => html`<button class="interactive" aria-pressed=${this.filter === index} @click=${() => selectFilter(index)}>${camera.name}</button>`)}
        </div>
      </div>
      <div class="events">
        <div class="heading"><h2>${localized(this.hass,"Events","Események")}</h2>
          ${this.selected ? html`<button class="back interactive" @click=${this.live}>${localized(this.hass,"Back to live","Vissza az élőre")}</button>` : nothing}
        </div>
        ${this.renderAxis(entries)}
        <div class="event-list">${entries.map(entry => html`<button class="event interactive" aria-pressed=${this.selected?.key === entry.key}
          @click=${() => void this.select(entry,true)}>
          <ha-icon icon="mdi:play-circle-outline" aria-hidden="true"></ha-icon>
          <span><strong>${this.label(entry)}</strong><small>${cameras[entry.camera].name}</small></span><time>${this.time(entry.time,true)}</time>
        </button>`)}${entries.length ? nothing : html`<div class="placeholder">${localized(this.hass,"No recent events","Nincs friss esemény")}</div>`}</div>
      </div>
    </div>`;
  }

  render() {
    if (!this.config || !this.hass) return nothing;
    const cameras = this.config.cameras;
    const count = cameras.filter(camera => entityAvailable(this.hass!.states[camera.preview_entity])).length;
    return html`<ha-card class="security-card monitor-overview" part="surface">
      ${securityCardHeading(localized(this.hass,"Cameras","Kamerák"),"mdi:cctv",
        `${count}/${cameras.length} ${localized(this.hass,"online","elérhető")}`)}
      <div class="feeds">${cameras.map((camera,index) => this.renderFeed(camera,index))}</div>
      <button class="timeline-link security-control interactive" @click=${(event: Event) => this.openMonitor(event.currentTarget as HTMLElement,null)}>
        <ha-icon icon="mdi:timeline-clock-outline" aria-hidden="true"></ha-icon>
        ${localized(this.hass,"Event timeline","Események idővonala")}
        <ha-icon icon="mdi:chevron-right" aria-hidden="true"></ha-icon></button>
    </ha-card>
    <luma-bottom-sheet .open=${this.open} .maxWidth=${1050} .icon=${"mdi:cctv"}
      .heading=${this.filter === null ? localized(this.hass,"Event timeline","Események idővonala") : cameras[this.camera].name}
      .closeLabel=${localized(this.hass,"Close","Bezárás")} @sheet-dismiss=${this.close}>
      ${this.renderMonitor()}
    </luma-bottom-sheet>`;
  }
}
