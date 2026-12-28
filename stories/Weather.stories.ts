import { html } from "lit";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import "../src/index";
import { renderCard } from "../storybook/render-card";
import { createMockHass } from "../storybook/mock-hass";
import type { LovelaceCard } from "../src/types";
import type { WeatherForecast } from "../src/weather";

const meta: Meta = { title:"Patterns/Weather", parameters:{ controls:{ disable:true }, layout:"fullscreen" } };
export default meta;
type Story = StoryObj;
const now = Date.now();
const hourly = (wet = false): WeatherForecast[] => Array.from({length:24},(_,i)=>({
  datetime:new Date(now+i*3600000).toISOString(), condition:wet&&i>=4&&i<=10?(i===7?"lightning-rainy":"rainy"):i<7?"clear-night":"sunny",
  temperature:Math.round(4+Math.sin(i/5)*8), precipitation_probability:wet&&i>=4&&i<=10?75:4, wind_speed:8, wind_gust_speed:wet?32:12,
}));
const daily: WeatherForecast[] = ["sunny","partlycloudy","rainy","cloudy","lightning-rainy","snowy","fog"].map((condition,i)=>({
  datetime:new Date(now+i*86400000).toISOString(),condition,temperature:17-i,templow:3+i,precipitation_probability:[5,15,75,25,90,65,10][i],wind_speed:12+i,
}));
function page(wet=false,missing=false,animated=false) {
  const entities={"weather.home":{state:missing?"unavailable":animated&&wet?"rainy":"clear-night",attributes:{temperature:0,temperature_unit:"°C",humidity:76,wind_speed:8,wind_speed_unit:"km/h",forecast_hourly:missing?[]:hourly(wet),forecast_daily:missing?[]:daily}}};
  return html`<div style="max-width:1180px;margin:0 auto;padding:20px;display:grid;gap:16px;">
    ${renderCard("custom:luma-weather-hero-card",{weather_entity:"weather.home",animate_weather:animated},entities,1140)}
    ${renderCard("custom:luma-weather-hourly-card",{weather_entity:"weather.home"},entities,1140)}
    ${renderCard("custom:luma-weather-forecast-card",{weather_entity:"weather.home",days:7},entities,1140)}
  </div>`;
}
export const DryNight: Story = { render:()=>page() };
export const RainComing: Story = { render:()=>page(true) };
export const MissingForecast: Story = { render:()=>page(false,true) };
export const AnimatedRain: Story = { render:()=>page(true,false,true) };
export const AnimatedNight: Story = { render:()=>page(false,false,true) };
export const AnimatedMissing: Story = { render:()=>page(false,true,true) };
export const IncompleteDailyRanges: Story = {
  render:()=>renderCard('custom:luma-weather-forecast-card',{weather_entity:'weather.home'}, {
    'weather.home': {state:'cloudy',attributes:{temperature_unit:'°C',forecast_daily:[
      {...daily[0],templow:-5,temperature:5},
      {...daily[1],templow:0,temperature:0},
      {...daily[2],templow:undefined,temperature:12},
      {...daily[3],templow:8,temperature:undefined},
      {...daily[4],templow:10,temperature:5},
    ],forecast_hourly:hourly() }},
  },720),
};

export const DailyOverview: Story = {render:()=>renderCard("custom:luma-weather-forecast-card",{weather_entity:"weather.home",days:7},{"weather.home":{state:"sunny",attributes:{temperature_unit:"°C",forecast_daily:daily,forecast_hourly:hourly(true)}}},900)};
export const DailyLongConditions: Story = {render:()=>renderCard("custom:luma-weather-forecast-card",{weather_entity:"weather.home",days:7},{"weather.home":{state:"rainy",attributes:{temperature_unit:"°C",forecast_daily:daily.map((day,i)=>({...day,condition:i%2?"exceptional":"lightning-rainy",precipitation_probability:i===2?undefined:i===0?0:85})),forecast_hourly:hourly(true)}}},900)};

function weatherOverview(wet: boolean, missing = false, width = 1060) {
  const entity = "weather.home";
  const config = {
    columns: 1, tablet_columns: 1, mobile_columns: 1, gap: 14, mobile_gap: 8,
    items: [
      { card: { type: "custom:luma-weather-hero-card", weather_entity: entity, display: "overview", animate_weather: true,
        sunset_entity: "sensor.sunset", details_action: { action: "navigate", navigation_path: "#weather-observations" } } },
      { card: { type: "custom:luma-weather-forecast-card", weather_entity: entity, display: "overview", days: 7 } },
    ],
  };
  const popup = { type: "custom:luma-popup-card", hash: "weather-observations", name: "Observations", icon: "mdi:gauge",
    cards: [{ type: "custom:luma-weather-details-card", weather_entity: entity, sunset_entity: "sensor.sunset" }] };
  const entities = {
    [entity]: { state: missing ? "unavailable" : wet ? "rainy" : "sunny", attributes: {
      temperature: 8, apparent_temperature: 5, temperature_unit: "°C", humidity: 89,
      wind_speed: 18, wind_speed_unit: "km/h", forecast_hourly: missing ? [] : hourly(wet), forecast_daily: missing ? [] : daily,
      pressure: 1019, pressure_unit: "hPa", dew_point: 5,
    }},
    "sensor.sunset": { state: new Date(now + 4 * 3_600_000).toISOString() },
  };
  const page = document.createElement("div");
  page.style.width = `min(${width}px, calc(100vw - 24px))`;
  page.style.margin = "16px auto";
  const hass = { ...createMockHass(entities), editMode: false };
  const grid = document.createElement("luma-dashboard-grid-card") as LovelaceCard;
  grid.setConfig({ type: "custom:luma-dashboard-grid-card", ...config });
  grid.hass = hass;
  const details = document.createElement("luma-popup-card") as LovelaceCard;
  details.setConfig(popup);
  details.hass = hass;
  page.append(grid, details);
  return page;
}

export const OverviewRain: Story = { render: () => weatherOverview(true) };
export const OverviewMobile: Story = { render: () => weatherOverview(false,false,420) };
export const OverviewUnavailable: Story = { render: () => weatherOverview(false,true) };
