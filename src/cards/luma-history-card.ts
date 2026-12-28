import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { localized } from "../localize";
import { formatNumber } from "../presentation";
import { lumaCardTitle, lumaTokens } from "../styles";
import type { HomeAssistant, LovelaceCard } from "../types";
import { activityAt, activityIntervals, mergeActivityIntervals, bucketCenter, bucketStart, chartWindow, historyGroups, historyNumber, historySegments, historyLinePoints, historyCurve, withoutTransientSpikes, historyTimestamp, recordTime, recordValue, shiftBucket, temperatureAxis, tooltipLeft, type ActivityInterval, type ActivityPoint, type HistoryPoint, type HistorySpikeFilter, type HistoryWindow } from "../history";

interface Series {
  entity: string;
  name?: string;
  color?: string;
  attribute?: string;
  dashed?: boolean;
  interpolation?: "linear" | "step" | "smooth";
  ignore_spikes?: HistorySpikeFilter;
}
interface StateBand { entity?: string; entities?: string[]; entity_names?: Record<string, string>; name: string; attribute?: string; active_states: string[]; color?: string }
interface Range {
  label: string;
  hours_to_show?: number;
  days_to_show?: number;
  period?: "hour" | "day" | "week" | "month";
  statistic?: "mean" | "min" | "max" | "state" | "sum" | "change";
  chart_type?: "line" | "bar";
}
interface Config {
  type: string;
  hours_to_show?: number;
  days_to_show?: number;
  period?: "hour" | "day" | "week" | "month";
  statistic?: "mean" | "min" | "max" | "state" | "sum" | "change";
  chart_type?: "line" | "bar";
  series: Series[];
  unit?: string;
  decimals?: number;
  title?: string;
  ranges?: Range[];
  default_range?: number;
  state_bands?: StateBand[];
  include_zero?: boolean;
}
type Point = HistoryPoint;
interface Tip { time: number; values: Array<{ name: string; color: string; value?: number }> }
interface BandSource { entity: string; points: ActivityPoint[] }

const chartPadding = { left: 40, right: 10, top: 10, bottom: 25 };
const touchSlop = 9;
interface TouchSelection { id: number; x: number; y: number; scrubbing: boolean }



@customElement("luma-history-card")
export class LumaHistoryCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: Config;
  @state() private data = new Map<string, Point[]>();
  @state() private loading = true;
  @state() private error = "";
  @state() private tip?: Tip;
  @state() private activeRange = 0;
  @state() private pinned = false;
  private touch?: TouchSelection;
  private refreshTimer?: number;
  private requestKey = "";
  private loadSequence = 0;
  private window?: HistoryWindow;
  private bands = new Map<string, ActivityInterval[]>();
  private bandSources = new Map<string, BandSource[]>();
  private resizeObserver?: ResizeObserver;
  private frame?: number;

  static styles = [lumaTokens, css`
    :host { display: flex; min-width: 0; container-type: inline-size; }
    ha-card {
      display: flex; flex-direction: column; flex: 1; min-width: 0; min-height: 300px;
      padding: 16px var(--luma-history-padding-inline, 16px) 12px; border: 1px solid var(--luma-border);
      border-radius: var(--luma-radius-card); background: var(--luma-surface);
      box-shadow: var(--luma-shadow);
    }
    .heading { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 7px 14px; }
    .title { ${lumaCardTitle} margin: 0; }
    .ranges { display: flex; flex-wrap: wrap; padding: 3px; border-radius: 12px; background: color-mix(in srgb,var(--primary-text-color) 5%,transparent); }
    .range {
      appearance: none; border: 0; min-height: 34px; min-width: 44px; padding: 4px 9px; border-radius: 9px;
      background: transparent; color: var(--luma-muted); font: inherit; font-size: var(--luma-text-sm); cursor: pointer;
    }
    .range:hover { color: var(--primary-text-color); }
    .range[aria-pressed="true"] {
      background: color-mix(in srgb,var(--primary-color) 12%,var(--luma-surface)); color: var(--primary-text-color);
      font-weight: var(--luma-weight-strong);
    }
    button:focus-visible, canvas:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; border-radius: 8px; }
    .legend { display: flex; flex-wrap: wrap; gap: 6px 14px; margin: 9px 0 10px; }
    .legend-item { display: inline-flex; align-items: center; gap: 5px; color: var(--luma-muted); font-size: var(--luma-text-sm); }
    .legend-item strong { color: var(--primary-text-color); font-weight: var(--luma-weight-strong); font-variant-numeric: tabular-nums; }
    .swatch { width: 12px; border-block-start: 2px solid var(--series-color); border-radius: 2px; }
    .swatch.dashed { border-block-start-style: dashed; }
    .bands { display: flex; justify-content: flex-start; gap: 5px 14px; flex-wrap: wrap; margin-bottom: 4px; }
    .swatch.band { height: 8px; width: 8px; border: 0; background: color-mix(in srgb,var(--series-color) 55%,transparent); }
    .chart { position: relative; width: 100%; margin-top: auto; }
    canvas { display: block; width: 100%; height: 225px; touch-action: pan-y pinch-zoom; }
    .plot-cursor {
      position: absolute; top: 10px; bottom: 25px; border-inline-start: 1px dashed
        color-mix(in srgb,var(--primary-text-color) 45%,transparent);
      pointer-events: none;
    }
    .tooltip {
      position: absolute; z-index: 2; inset-block-start: 7px; inset-inline-start: 8px;
      width: max-content; min-width: min(160px,calc(100% - 16px)); max-width: min(270px,calc(100% - 16px));
      max-height: calc(100% - 14px); overflow: auto; overflow-wrap: anywhere;
      padding: 8px 11px; border: 1px solid var(--luma-border); border-radius: var(--luma-radius-control);
      /* A tab can make its child ha-card transparent. Keep the overlay's base independent. */
      --tooltip-surface: var(--md-sys-color-surface-container-high,var(--card-background-color,transparent));
      background-color: var(--primary-background-color, Canvas);
      background-image: linear-gradient(var(--tooltip-surface),var(--tooltip-surface));
      box-shadow: 0 8px 23px #0004;
      color: var(--primary-text-color); font-size: var(--luma-text-sm); line-height: 1.4; pointer-events: none;
    }
    .tooltip.pinned { pointer-events: auto; overscroll-behavior: contain; }
    .tip-head { display: flex; justify-content: space-between; align-items: center; min-height: 24px; gap: 12px; }
    .tip-time { font-weight: var(--luma-weight-strong); }
    .tip-close {
      width: 34px; height: 34px; display: grid; place-items: center; margin: -5px -8px -2px 0; padding: 0;
      background: transparent; border: 0; border-radius: 8px; color: var(--luma-muted); cursor: pointer;
    }
    .tip-close:hover { background: color-mix(in srgb,var(--primary-text-color) 8%,transparent); }
    .tip-close ha-icon { --mdc-icon-size: 17px; }
    .tip-row { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; margin: 1px 0; }
    .tip-row > strong { white-space: nowrap; font-variant-numeric: tabular-nums; font-weight: var(--luma-weight-strong); }
    .tip-series { display: flex; align-items: center; gap: 6px; }
    .tip-dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--series-color); }
    .tip-band { margin-top: 6px; padding-top: 5px; border-top: 1px solid var(--luma-border); }
    .tip-band-title, .tip-activity, .tip-note { color: var(--luma-muted); }
    .tip-note { margin: 5px 0 0; font-size: var(--luma-text-xs); }
    .empty { display: grid; place-items: center; min-height: 220px; color: var(--luma-muted); font-size: var(--luma-text-sm); }
    .sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset(50%); }
    @container (max-width: 455px) {
      ha-card { min-height: 240px; padding: 12px var(--luma-history-padding-inline, 10px) 8px; }
      .legend-item { font-size: var(--luma-text-xs); }
      .legend { column-gap: 10px; }
      canvas { height: 192px; }
    }
    @media (pointer: coarse) {
      .range, .tip-close { min-height: 44px; }
      .tip-close { width: 44px; }
    }
  `];

  setConfig(config: Config) {
    if (!config?.series?.length) throw Error("series required");
    for (const { ignore_spikes: filter } of config.series) {
      if (filter && [filter.max_delta, filter.max_duration_seconds].some(value => !Number.isFinite(value) || value <= 0)) {
        throw Error("ignore_spikes requires a positive max_delta and max_duration_seconds");
      }
    }
    for (const band of config.state_bands || []) {
      if (!(band.entity || band.entities?.length) || !band.active_states?.length) throw Error('state_bands require entity or entities and active_states');
    }
    if (config.series.some(series => series.attribute) && (config.period || config.statistic || config.chart_type === 'bar' || config.ranges?.some(range => range.period || range.statistic || range.chart_type === 'bar'))) throw Error('Attribute series require raw history, not recorder statistics');
    this.config = { hours_to_show: 24, decimals: 0, ...config };
    this.clearSelection();
    this.activeRange = config.default_range ?? 0;
    if (!Number.isInteger(this.activeRange) || this.activeRange < 0 || (this.activeRange > 0 && this.activeRange >= (config.ranges?.length || 0))) throw Error("default_range must select an existing range");
    this.requestKey = "";
    void this.load();
  }
  getCardSize() { return 5; }
  connectedCallback() {
    super.connectedCallback();
    if (this.hasUpdated) { this.resizeObserver?.observe(this); this.requestUpdate(); }
    this.refreshTimer = window.setInterval(() => void this.load(true), 300000);
    document.addEventListener("pointerdown", this.outsidePointer, true);
  }

  disconnectedCallback() {
    document.removeEventListener("pointerdown", this.outsidePointer, true);
    this.touch = undefined;
    this.clearSelection();
    clearInterval(this.refreshTimer);
    this.resizeObserver?.disconnect();
    cancelAnimationFrame(this.frame || 0);
    this.loadSequence++;
    this.requestKey = "";
    super.disconnectedCallback();
  }

  protected firstUpdated() {
    this.resizeObserver = new ResizeObserver(() => this.scheduleDraw());
    this.resizeObserver.observe(this);
  }

  private scheduleDraw() {
    cancelAnimationFrame(this.frame || 0);
    this.frame = requestAnimationFrame(() => { this.draw(); this.positionTooltip(); });
  }

  private outsidePointer = (event: PointerEvent) => {
    const chart = this.renderRoot.querySelector(".chart");
    if (this.pinned && chart && !event.composedPath().includes(chart)) this.clearSelection();
  };

  private positionTooltip() {
    if (!this.tip) return;
    const chart = this.renderRoot.querySelector<HTMLElement>(".chart");
    const popover = this.renderRoot.querySelector<HTMLElement>(".tooltip");
    const cursor = this.renderRoot.querySelector<HTMLElement>(".plot-cursor");
    if (!chart || !popover || !cursor) return;
    const { left, right } = chartPadding;
    const bounds = this.timeBounds();
    const width = chart.clientWidth;
    const settings = this.settings();
    const time = settings.chart_type === "bar" ? bucketCenter(this.tip.time, settings.period || "day") : this.tip.time;
    const anchor = left + (time - bounds.start) / (bounds.end - bounds.start) * (width - left - right);
    const popoverWidth = popover.offsetWidth;
    const nextToCursor = anchor + 14 + popoverWidth <= width - 8 ? anchor + 14
      : anchor - popoverWidth - 14 >= 8 ? anchor - popoverWidth - 14
      : tooltipLeft(anchor, popoverWidth, width);
    cursor.style.left = `${anchor}px`;
    popover.style.left = `${nextToCursor}px`;
  }

  protected updated(changed: PropertyValues) {
    if (this.hass && this.config && this.requestIdentity() !== this.requestKey) void this.load();
    if ([...changed.keys()].some(key => key !== "tip" && key !== "pinned")) this.scheduleDraw();
    else this.positionTooltip();
  }

  private settings(): Config & Partial<Range> {
    return { ...this.config!, ...(this.config?.ranges?.[this.activeRange] || {}) };
  }

  private unit(settings: Config) {
    return settings.unit || this.hass?.states[settings.series[0].entity]?.attributes?.unit_of_measurement || "";
  }

  private requestIdentity() {
    const settings = this.settings();
    return `${settings.series.map((item) => `${item.entity}:${item.attribute || ""}`).join("|")}|${settings.hours_to_show}|${settings.days_to_show}|${settings.period}|${settings.statistic}|${settings.chart_type}|${JSON.stringify(settings.state_bands || [])}`;
  }

  private selectRange(index: number) {
    if (index === this.activeRange) return;
    this.activeRange = index;
    this.data = new Map();
    this.clearSelection();
    this.requestKey = "";
    void this.load();
  }

  private async load(silent = false) {
    if (!this.hass?.callWS || !this.config) return;
    const settings = this.settings(), key = this.requestIdentity(), sequence = ++this.loadSequence;
    this.requestKey = key;
    if (!silent) this.loading = true;
    try {
      const now = Date.now(), hours = settings.days_to_show ? settings.days_to_show * 24 : (settings.hours_to_show || 24);
      const statistics = Boolean(settings.period || settings.statistic || settings.chart_type === 'bar');
      const period = settings.period || 'day';
      const window = chartWindow(now, hours, settings.chart_type === 'bar' ? period : undefined);
      const bands = settings.state_bands || [];
      const historyIds = [...new Set([...(statistics ? [] : settings.series.map(item => item.entity)), ...bands.flatMap(item => item.entities || (item.entity ? [item.entity] : []))])];
      const [raw, history] = await Promise.all([
        statistics ? this.hass.callWS<unknown>({
          type: 'recorder/statistics_during_period', start_time: new Date(window.start).toISOString(), end_time: new Date(now).toISOString(),
          statistic_ids: settings.series.map(item => item.entity), period, types: [settings.statistic || 'change'],
        }) : Promise.resolve(undefined),
        historyIds.length ? this.hass.callWS<unknown>({
          type: 'history/history_during_period', start_time: new Date(window.start).toISOString(), end_time: new Date(now).toISOString(),
          entity_ids: historyIds, minimal_response: false,
          no_attributes: !settings.series.some(item => item.attribute) && !bands.some(item => item.attribute), significant_changes_only: false,
        }) : Promise.resolve(undefined),
      ]);
      if (sequence !== this.loadSequence) return;
      const next = new Map<string, Point[]>();
      const groups = new Map(historyGroups(statistics ? raw : history).map(group => [group.id, group.records]));
      for (const series of settings.series) {
        const records = groups.get(series.entity) || [];
        const points: Point[] = records.map(record => ({
          time: statistics ? historyTimestamp(record.start) : recordTime(record),
          value: historyNumber(statistics ? record[settings.statistic || 'change'] : recordValue(record, series.attribute)),
        })).filter(point => Number.isFinite(point.time)).sort((a,b) => a.time-b.time);
        // A recorder seed can predate the window. Keep it for continuous lines;
        // statistics outside the requested buckets must never be clamped onto a bar.
        const visible = statistics ? points.filter(point => point.time >= window.start && point.time < window.end) : points;
        next.set(this.seriesKey(series), visible);
      }
      const bandGroups = new Map(historyGroups(history).map(group => [group.id, group.records]));
      const nextBands = new Map<string, ActivityInterval[]>();
      const nextBandSources = new Map<string, BandSource[]>();
      bands.forEach((band, index) => {
        const ids = band.entities || (band.entity ? [band.entity] : []);
        const sources = ids.map(id => {
          const points: ActivityPoint[] = (bandGroups.get(id) || []).map(record => {
            const value = recordValue(record, band.attribute);
            return { time: recordTime(record), active: value == null ? undefined : band.active_states.includes(String(value)) };
          }).filter(point => Number.isFinite(point.time)).sort((a, b) => a.time - b.time);
          return { entity: id, points };
        });
        nextBandSources.set(String(index), sources);
        const intervals = sources.flatMap(source => activityIntervals(source.points, { start: window.start, end: Math.min(window.end, now) }));
        nextBands.set(String(index), mergeActivityIntervals(intervals));
      });
      this.window = window; this.data = next; this.bands = nextBands; this.bandSources = nextBandSources; this.clearSelection(); this.error = '';
    } catch (error) {
      if (sequence !== this.loadSequence) return;
      this.error = error instanceof Error ? error.message : localized(this.hass,'The chart could not be loaded','A grafikon nem tölthető be');
    } finally {
      if (sequence === this.loadSequence) this.loading = false;
    }
  }

  private seriesKey(series: Series) { return `${series.entity}:${series.attribute || ''}`; }
  private points(series: Series) { return this.data.get(this.seriesKey(series)) || []; }
  private color(series: Series, index: number, style?: CSSStyleDeclaration) {
    const fallback = ["#f5b942", "#7aaad6", "#65b982", "#8b7bd8"][index % 4];
    const color = series.color || fallback;
    const token = /^var\((--[\w-]+)\)$/.exec(color)?.[1];
    return style && token ? style.getPropertyValue(token).trim() || fallback : color;
  }
  private timeBounds() {
    const settings = this.settings();
    const hours = settings.days_to_show ? settings.days_to_show * 24 : (settings.hours_to_show || 24);
    return this.window || chartWindow(Date.now(), hours, settings.chart_type === "bar" ? settings.period || "day" : undefined);
  }

  private bounds() {
    const settings = this.settings(), window = this.timeBounds();
    const values = [...this.data.values()].flat().filter(point => point.time <= window.end && point.value != null).map(point => point.value!);
    const includeZero = settings.chart_type === 'bar' || settings.include_zero !== false;
    const rawMin = values.reduce((min, value) => Math.min(min, value), includeZero ? 0 : Infinity);
    const rawMax = values.reduce((max, value) => Math.max(max, value), includeZero ? 0 : -Infinity);
    if (!values.length) return { ...window, min: 0, max: 1 };
    const span = rawMax - rawMin || Math.max(Math.abs(rawMax) * .05, 1);
    const min = includeZero && rawMin >= 0 ? 0 : rawMin - span * .08;
    const max = includeZero && rawMax === 0 && rawMin === 0 ? 1 : rawMax + span * .08;
    return { ...window, min, max: max > min ? max : min + 1 };
  }
  private draw() {
    const canvas = this.renderRoot.querySelector("canvas");
    if (!canvas || !this.config) return;
    const settings = this.settings();
    const rect = canvas.getBoundingClientRect();
    const { left, right, top, bottom } = chartPadding;
    if (rect.width <= left + right || rect.height === 0) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);
    const context = canvas.getContext("2d");
    if (!context) return;
    context.scale(ratio, ratio);
    const { width, height } = rect;
    const plotWidth = width - left - right, plotHeight = height - top - bottom, bounds = this.bounds();
    const axis = /^°[CF]$/.test(this.unit(settings)) ? temperatureAxis(bounds.min, bounds.max) : undefined;
    const { min, max } = axis ?? bounds;
    const span = max - min;
    const yForValue = (value: number) => top + ((max - value) / span) * plotHeight;
    const step = span / 4;
    const precision = step >= 1 ? 0 : Math.min(3, Math.ceil(-Math.log10(step)) + 1);
    const ticks = axis?.ticks ?? Array.from({ length: 5 }, (_, index) => max - step * index);
    const style = getComputedStyle(this), muted = style.getPropertyValue("--secondary-text-color").trim() || "#7a7d86";
    context.font = `10px ${style.fontFamily || "sans-serif"}`;
    context.fillStyle = muted;
    context.strokeStyle = muted;
    context.globalAlpha = .14;
    context.lineWidth = 1;
    for (const tick of ticks) {
      const y = yForValue(tick);
      context.beginPath(); context.moveTo(left, y); context.lineTo(width - right, y); context.stroke(); context.globalAlpha = 1;
      const label = axis ? formatNumber(this.hass, tick, axis.decimals)
        : tick.toLocaleString(this.hass?.locale?.language, { maximumFractionDigits: precision });
      context.textAlign = 'right'; context.fillText(label, left - 8, y + 3);
      context.globalAlpha = .14;
    }
    context.globalAlpha = 1;
    const timeLabel = (time: number) => {
      const options: Intl.DateTimeFormatOptions = settings.period === 'month' ? { month: 'short', year: '2-digit' } : { month: 'short', day: 'numeric' };
      return settings.period === 'day' || settings.period === 'week' || settings.period === 'month'
        ? new Date(time).toLocaleDateString(this.hass?.locale?.language, options)
        : new Date(time).toLocaleTimeString(this.hass?.locale?.language, { hour: '2-digit', minute: '2-digit', hour12: false });
    };
    const labels = Array.from({length:5}, (_,index) => {
      const fraction = index / 4;
      const time = bounds.start + fraction * (bounds.end - bounds.start - 1);
      const text = timeLabel(time), textWidth = context.measureText(text).width;
      const x = Math.max(left, Math.min(width - right - textWidth, left + fraction * plotWidth - textWidth / 2));
      return { text, x, end: x + textWidth };
    });
    let lastEnd = -Infinity;
    context.textAlign = 'left';
    labels.forEach((label,index) => {
      if (label.x < lastEnd + 12 || (index > 0 && index < 4 && label.end > labels[4].x - 12)) return;
      context.fillText(label.text, label.x, height - 5); lastEnd = label.end;
    });
    // Clip series and activity areas to the plot, including old recorder seeds.
    context.save(); context.beginPath(); context.rect(left, top, plotWidth, plotHeight); context.clip();
    (settings.state_bands || []).forEach((band, index) => {
      context.fillStyle = band.color || '#e9a15b'; context.globalAlpha = .1;
      for (const interval of this.bands.get(String(index)) || []) {
        const x = left + (interval.start - bounds.start) / (bounds.end - bounds.start) * plotWidth;
        context.fillRect(x, top, (interval.end - interval.start) / (bounds.end - bounds.start) * plotWidth, plotHeight);
      }
      context.globalAlpha = 1;
    });
    this.config.series.forEach((series, index) => {
      const points = this.points(series);
      if (!points.length) return;
      const position = (point: Required<Point>) => ({ x: left + (point.time - bounds.start) / (bounds.end - bounds.start) * plotWidth, y: yForValue(point.value) });
      if (settings.chart_type === 'bar') {
        const period = settings.period || 'day';
        const base = yForValue(0);
        context.fillStyle = this.color(series, index, style);
        points.forEach(point => {
          if (point.value == null || point.time < bounds.start || point.time >= bounds.end) return;
          const start = bucketStart(point.time, period), end = shiftBucket(start, period, 1);
          const slotWidth = (end - start) / (bounds.end - bounds.start) * plotWidth;
          const groupWidth = slotWidth * .72, barWidth = Math.min(30, groupWidth / settings.series.length);
          const center = left + (bucketCenter(point.time, period) - bounds.start) / (bounds.end - bounds.start) * plotWidth;
          const x = center + (index - (settings.series.length - 1) / 2) * barWidth;
          const y = position(point as Required<Point>).y;
          if (point.value === 0) { context.fillRect(x - barWidth / 2, base - 1, barWidth, 1); return; }
          context.beginPath(); context.roundRect(x - barWidth / 2, Math.min(y, base), Math.max(1, barWidth - 1), Math.abs(base - y), Math.min(4, barWidth / 3, Math.abs(base-y)/2)); context.fill();
        });
        return;
      }
      for (const segment of historySegments(points, bounds)) {
        const plotted = series.ignore_spikes ? withoutTransientSpikes(segment, series.ignore_spikes) : segment;
        const curve = series.interpolation === "smooth" ? historyCurve(plotted) : undefined;
        const vertices = curve ? undefined : historyLinePoints(plotted, series.interpolation === "step" ? "step" : "linear");
        const trace = () => {
          const first = position(curve?.first ?? plotted[0]);
          context.moveTo(first.x, first.y);
          if (curve) {
            for (const { end, controls } of curve.segments) {
              const p = position(end);
              if (controls) {
                const [a, b] = controls.map(position);
                context.bezierCurveTo(a.x, a.y, b.x, b.y, p.x, p.y);
              } else context.lineTo(p.x, p.y);
            }
          } else for (const vertex of vertices!.slice(1)) {
            const p = position(vertex);
            context.lineTo(p.x, p.y);
          }
        };
        if (!settings.state_bands?.length && settings.series.length === 1) {
          const gradient = context.createLinearGradient(0, top, 0, top + plotHeight);
          gradient.addColorStop(0, this.color(series, index, style));
          gradient.addColorStop(1, "transparent");
          context.beginPath();
          trace();
          context.lineTo(position(plotted.at(-1)!).x, top + plotHeight);
          context.lineTo(position(plotted[0]).x, top + plotHeight);
          context.closePath();
          context.fillStyle = gradient;
          context.globalAlpha = .09;
          context.fill();
          context.globalAlpha = 1;
        }
        context.beginPath();
        trace();
        context.strokeStyle = this.color(series, index, style);
        context.lineWidth = series.dashed ? 1.7 : 2.15;
        context.lineJoin = "round";
        context.lineCap = "round";
        context.setLineDash(series.dashed ? [5, 5] : []);
        context.stroke();
        context.setLineDash([]);
      }
    });
    context.restore();
  }

  private pointAt(points: Point[], time: number, period?: Range["period"]) {
    if (period) return points.find(point => bucketStart(point.time, period) === bucketStart(time, period));
    // Recorder states persist until the next change. An unknown state ends the previous value.
    let left = 0, right = points.length;
    while (left < right) {
      const index = Math.floor((left + right) / 2);
      if (points[index].time <= time) left = index + 1;
      else right = index;
    }
    return points[left - 1];
  }

  private selectTime(time: number) {
    const bounds = this.timeBounds();
    const settings = this.settings();
    time = Math.max(bounds.start, Math.min(bounds.end, time));
    const period = settings.chart_type === "bar" ? settings.period || "day" : settings.period;
    if (period) time = bucketStart(Math.min(bounds.end - 1, time), period);
    this.tip = {
      time,
      values: settings.series.map((series, index) => ({
        name: series.name || series.entity,
        color: this.color(series, index),
        value: this.pointAt(this.points(series), time, period)?.value,
      })),
    };
  }

  private selectPointer(event: PointerEvent) {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const { left, right } = chartPadding;
    const fraction = Math.max(0, Math.min(1, (event.clientX - rect.left - left) / Math.max(1, rect.width - left - right)));
    const bounds = this.timeBounds();
    this.selectTime(bounds.start + fraction * (bounds.end - bounds.start));
  }

  private clearSelection() {
    this.tip = undefined;
    this.pinned = false;
  }

  private pointerDown(event: PointerEvent) {
    if (event.pointerType !== "mouse" && event.isPrimary) {
      this.touch = { id: event.pointerId, x: event.clientX, y: event.clientY, scrubbing: false };
    }
  }

  private pointerMove(event: PointerEvent) {
    if (event.pointerType === "mouse") {
      if (!this.pinned && !event.buttons) this.selectPointer(event);
      return;
    }
    const touch = this.touch;
    if (!touch || touch.id !== event.pointerId) return;
    const dx = Math.abs(event.clientX - touch.x), dy = Math.abs(event.clientY - touch.y);
    if (!touch.scrubbing && (dx < touchSlop || dx < dy)) return;
    touch.scrubbing = true;
    this.pinned = true;
    this.selectPointer(event);
  }

  private pointerUp(event: PointerEvent) {
    if (event.button !== 0) return;
    if (event.pointerType !== "mouse") {
      const touch = this.touch;
      if (!touch || touch.id !== event.pointerId) return;
      this.touch = undefined;
      if (!touch.scrubbing && Math.hypot(event.clientX - touch.x, event.clientY - touch.y) >= touchSlop) return;
    }
    this.pinned = true;
    this.selectPointer(event);
  }

  private pointerCancel(event: PointerEvent) {
    if (this.touch?.id === event.pointerId) this.touch = undefined;
  }

  private chartKey(event: KeyboardEvent) {
    if (event.key === "Escape") {
      if (this.tip) { event.preventDefault(); event.stopPropagation(); this.clearSelection(); }
      return;
    }
    if (!["ArrowLeft", "ArrowRight", "Home", "End", "Enter", " "].includes(event.key)) return;
    event.preventDefault();
    const { start, end } = this.timeBounds();
    let time = this.tip?.time ?? end;
    const delta = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    const settings = this.settings();
    const period = settings.chart_type === "bar" ? settings.period || "day" : settings.period;
    if (event.key === "Home") time = start;
    else if (event.key === "End") time = end;
    else if (delta) time = period ? shiftBucket(bucketStart(Math.min(time, end - 1), period), period, delta) : time + delta * ((end - start) / 30);
    this.pinned = true;
    this.selectTime(time);
  }

  private chartActivate(event: MouseEvent) {
    // Assistive technology can activate the focused chart without a pointer sequence.
    if (event.detail !== 0 || this.pinned) return;
    this.pinned = true;
    this.selectTime(this.timeBounds().end);
  }

  private closeFromPopover() {
    this.clearSelection();
    this.renderRoot.querySelector("canvas")?.focus({ preventScroll: true });
  }

  private renderBandTips(time: number) {
    return this.settings().state_bands?.map((band, index) => {
      const sources = this.bandSources.get(String(index)) || [];
      if (!sources.length) return nothing;
      const activeLabel = localized(this.hass, "Active", "Aktív");
      const idleLabel = localized(this.hass, "Inactive", "Inaktív");
      const unknownLabel = localized(this.hass, "No data", "Nincs adat");
      const value = (source: BandSource) => activityAt(source.points, time);
      if (sources.length === 1) {
        const active = value(sources[0]);
        return html`<div class="tip-band tip-row tip-activity">
          <span>${band.name}</span><strong>${active === true ? activeLabel : active === false ? idleLabel : unknownLabel}</strong>
        </div>`;
      }
      const name = ({entity}: BandSource) =>
        band.entity_names?.[entity] || this.hass?.states[entity]?.attributes?.friendly_name || entity;
      const active = sources.filter(source => value(source) === true).map(name);
      const unknown = sources.filter(source => value(source) === undefined).map(name);
      return html`<div class="tip-band">
        <div class="tip-band-title">${band.name}</div>
        <div>${active.length ? active.join(", ") : unknown.length ? localized(this.hass, "No confirmed activity", "Nincs igazolt aktivitás") : idleLabel}</div>
        ${unknown.length ? html`<div class="tip-note">${unknownLabel} · ${unknown.join(", ")}</div>` : nothing}
      </div>`;
    });
  }

  render() {
    if (!this.config) return nothing;
    const settings = this.settings();
    if (this.loading && !this.data.size) return html`<ha-card part="surface frame"><div class="empty">${localized(this.hass,"Loading history…","Előzmények betöltése…")}</div></ha-card>`;
    const hasValues = [...this.data.values()].some(points => points.some(point => point.value != null));
    const unit = this.unit(settings);
    const format = (value: number | undefined) => value === undefined ? "—"
      : `${formatNumber(this.hass, value, settings.decimals || 0)}${unit ? ` ${unit}` : ""}`;
    const title = settings.title || localized(this.hass, "History", "Előzmények");
    const filtered = settings.chart_type !== "bar" && settings.series.some(series => series.ignore_spikes);
    const note = filtered ? localized(this.hass, "Recorded values without filtering", "Rögzített értékek szűrés nélkül")
      : settings.series.some(series => series.interpolation === "smooth") ? localized(this.hass, "Last readings at this time", "Az akkori rögzített értékek") : undefined;
    return html`<ha-card part="surface frame">
      <div class="heading">
        <h3 class="title">${title}</h3>
        ${this.config.ranges?.length ? html`<div class="ranges" role="group" aria-label=${localized(this.hass, "Time range", "Időtartomány")}>
          ${this.config.ranges.map((range, index) => html`<button class="range" type="button"
            aria-pressed=${index === this.activeRange} @click=${() => this.selectRange(index)}>${range.label}</button>`)}
        </div>` : nothing}
      </div>
      <div class="legend">${settings.series.map((series, index) => html`
        <span class="legend-item" style=${`--series-color:${this.color(series, index)}`}>
          <i class=${series.dashed ? "swatch dashed" : "swatch"} aria-hidden="true"></i>
          ${series.name || series.entity}<strong>${format(this.points(series).at(-1)?.value)}</strong>
        </span>`)}</div>
      ${settings.state_bands?.length ? html`<div class="bands">${settings.state_bands.map(band => html`
        <span class="legend-item" style=${`--series-color:${band.color || "#e9a15b"}`}>
          <i class="swatch band" aria-hidden="true"></i>${band.name}
        </span>`)}</div>` : nothing}
      ${!hasValues ? html`<div class="empty">${this.error || localized(this.hass, "No numeric history in this time range", "Nincs számszerű előzmény ebben az időszakban")}</div>` : html`
        <div class="chart">
          <span id="plot-help" class="sr-only">${localized(this.hass, "Tap the chart to inspect a time. Use the arrow keys to move along it and Escape to close the readings.", "Koppints a grafikonra az időpont értékeihez. A nyílgombokkal léptethetsz, az Escape bezárja a részleteket.")}</span>
          <canvas role="img" aria-label=${title} aria-describedby="plot-help" tabindex="0"
            @pointerdown=${this.pointerDown} @pointermove=${this.pointerMove}
            @pointerup=${this.pointerUp} @pointercancel=${this.pointerCancel}
            @pointerleave=${() => { if (!this.pinned) this.clearSelection(); }}
            @click=${this.chartActivate} @keydown=${this.chartKey}></canvas>
          ${this.tip ? html`
            <div class="plot-cursor" aria-hidden="true"></div>
            <div class=${this.pinned ? "tooltip pinned" : "tooltip"} @keydown=${(event: KeyboardEvent) => {
              if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); this.closeFromPopover(); }
            }}>
              <div class="tip-head">
                <time class="tip-time" datetime=${new Date(this.tip.time).toISOString()}>
                  ${this.tipDate(this.tip.time)}
                </time>
                ${this.pinned ? html`<button type="button" class="tip-close" aria-label=${localized(this.hass, "Close readings", "Értékek bezárása")} @click=${this.closeFromPopover}>
                  <ha-icon icon="mdi:close" aria-hidden="true"></ha-icon>
                </button>` : nothing}
              </div>
              <div aria-live=${this.pinned ? "polite" : "off"}>
                ${this.tip.values.map(item => html`<div class="tip-row">
                  <span class="tip-series" style=${`--series-color:${item.color}`}><i class="tip-dot" aria-hidden="true"></i>${item.name}</span>
                  <strong>${format(item.value)}</strong>
                </div>`)}
                ${this.renderBandTips(this.tip.time)}
                ${note ? html`<p class="tip-note">${note}</p>` : nothing}
              </div>
            </div>` : nothing}
        </div>`}
    </ha-card>`;
  }

  private tipDate(time: number) {
    const settings = this.settings();
    const locale = this.hass?.locale?.language;
    if (settings.period === "month") {
      return new Date(time).toLocaleDateString(locale, { year: "numeric", month: "short" });
    }
    if (settings.period === "day" || settings.period === "week") {
      return new Date(time).toLocaleDateString(locale, { month: "short", day: "numeric" });
    }
    const date = settings.days_to_show || (settings.hours_to_show ?? 24) > 24 ? { month: "short", day: "numeric" } as const : {};
    return new Date(time).toLocaleString(locale, { ...date, hour: "2-digit", minute: "2-digit", hour12: false });
  }
}
