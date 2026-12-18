import { html, nothing, svg } from "lit";
import { localized } from "./localize";
import type { HomeAssistant } from "./types";
import { precipitationChance, temperatureRange, weatherNumber, type WeatherForecast } from "./weather";

export function renderWeatherChart(
  hass: HomeAssistant,
  items: WeatherForecast[],
  showRain: boolean,
  index: number,
  unit: string,
  select: (index: number) => void,
) {
  const values = items.map(item => showRain ? precipitationChance(item) : weatherNumber(item.temperature));
  const temperature = temperatureRange(items);
  if (!values.some(value => value != null)) {
    return html`<p class="missing-chart">${showRain
      ? localized(hass, "Precipitation chance unavailable", "A csapadék esélye nem érhető el")
      : localized(hass, "Hourly temperature unavailable", "Az órás hőmérséklet nem érhető el")}</p>`;
  }

  const lang = hass.locale?.language || "en";
  const timeFormatter = new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit" });
  const numberFormatter = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 });
  const time = (item: WeatherForecast) => {
    const timestamp = Date.parse(item.datetime || "");
    return Number.isFinite(timestamp) ? timeFormatter.format(timestamp) : "—";
  };
  const min = showRain ? 0 : Math.floor(((temperature?.min ?? 0) - 1) / 2) * 2;
  const max = showRain ? 100 : Math.ceil(((temperature?.max ?? 0) + 1) / 2) * 2;
  const marks = [max, (min + max) / 2, min];
  const y = (value: number) => 10 + (max - value) / (max - min) * 80;
  const x = (column: number) => items.length === 1 ? 500 : 22 + column / (items.length - 1) * 956;
  const selected = Math.min(index, items.length - 1);
  const selectedValue = values[selected];
  const forecast = items[selected];
  const selectedTemperature = weatherNumber(forecast.temperature);
  const selectedRain = precipitationChance(forecast);

  const segments: string[][] = [];
  let segment: string[] = [];
  values.forEach((value, i) => {
    if (value == null) {
      segment = [];
      return;
    }
    if (!segment.length) segments.push(segment);
    segment.push(`${x(i)},${y(value)}`);
  });
  const tickSlots = [...new Set(Array.from({ length: 7 }, (_, i) => Math.round(i * (items.length - 1) / 6)))];
  const valueLabel = (value: number) => `${numberFormatter.format(value)}${showRain ? "%" : "°"}`;
  return html`
    <div class="forecast-chart">
      <div class="chart-axis" aria-hidden="true">${marks.map(value => html`<span style=${`--y:${y(value)}%`}>${valueLabel(value)}</span>`)}</div>
      <div class="chart-plot">
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
          ${marks.map(value => svg`<line class="chart-grid" x1="0" x2="1000" y1=${y(value)} y2=${y(value)}/>`)}
          ${showRain ? values.map((value, i) => value != null && value > 0
            ? svg`<rect class=${i === selected ? "chart-bar current" : "chart-bar"} x=${x(i) - 11} y=${y(value)} width="22" height=${90 - y(value)} rx="2"/>`
            : nothing) : segments.map(points => {
              const line = `M${points.join(" L")}`;
              const first = points[0].split(",")[0], last = points[points.length - 1].split(",")[0];
              return points.length > 1
                ? svg`<path class="chart-area" d=${`${line} L${last},90 L${first},90 Z`}/><path class="chart-line" d=${line}/>`
                : svg`<circle class="chart-bar" cx=${first} cy=${points[0].split(",")[1]} r="2"/>`;
            })}
          <line class="chart-selection" x1=${x(selected)} x2=${x(selected)} y1="3" y2="94"/>
        </svg>
        ${!showRain && selectedValue != null
          ? html`<span class="chart-point" aria-hidden="true" style=${`--x:${x(selected) / 10}%;--y:${y(selectedValue)}%`}></span>`
          : nothing}
        <input class="chart-scrub" type="range" min="0" max=${items.length - 1} .value=${String(selected)}
          aria-label=${localized(hass, "Select forecast hour", "Előrejelzési óra kiválasztása")}
          aria-valuetext=${`${time(forecast)} · ${selectedValue == null ? "—" : valueLabel(selectedValue)}`}
          @input=${(event: Event) => select(Number((event.currentTarget as HTMLInputElement).value))}>
      </div>
      <div class="chart-ticks" aria-hidden="true">${tickSlots.map(i => html`<span>${time(items[i])}</span>`)}</div>
    </div>
    <p class="hour-readout" aria-live="polite">
      <strong>${time(forecast)}</strong> ·
      <strong>${selectedTemperature == null ? "—" : `${numberFormatter.format(selectedTemperature)} ${unit}`}</strong> ·
      ${localized(hass, "Precipitation chance", "Csapadék esélye")}: ${selectedRain == null ? "—" : `${numberFormatter.format(selectedRain)}%`}
    </p>`;
}
