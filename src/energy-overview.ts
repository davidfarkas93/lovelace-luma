import { entityMeasurement } from "./presentation";
import type { HassEntity } from "./types";

type EnergyChannel = "solar" | "home" | "import" | "export";

const powerUnits = new Map([["W", 1], ["kW", 1_000], ["MW", 1_000_000]]);
const energyUnits = new Map([["Wh", 0.001], ["kWh", 1], ["MWh", 1_000]]);

function inBaseUnit(entity: HassEntity | undefined, units: Map<string, number>): number | null {
  const value = entityMeasurement(entity);
  const multiplier = units.get(String(entity?.attributes.unit_of_measurement ?? ""));
  if (value === null || multiplier === undefined) return null;
  const converted = value * multiplier;
  return Number.isFinite(converted) ? converted : null;
}

export function powerWatts(entity?: HassEntity): number | null {
  return inBaseUnit(entity, powerUnits);
}

export function energyKwh(entity?: HassEntity): number | null {
  const reading = inBaseUnit(entity, energyUnits);
  return reading !== null && reading >= 0 ? reading : null;
}

export interface FlowSegment {
  channel: EnergyChannel;
  watts: number;
}

export function energyBalance(solarReading: number | null, homeReading: number | null, gridReading: number | null, exportPositive = true) {
  const solar = solarReading !== null && solarReading >= 0 ? solarReading : null;
  const home = homeReading !== null && homeReading >= 0 ? homeReading : null;
  const grid = gridReading === null ? null : (exportPositive ? gridReading : -gridReading);
  const sources: FlowSegment[] | null = solar === null || grid === null ? null
    : [{ channel: "solar", watts: solar }, { channel: "import", watts: Math.max(0, -grid) }];
  const destinations: FlowSegment[] | null = home === null || grid === null ? null
    : [{ channel: "home", watts: home }, { channel: "export", watts: Math.max(0, grid) }];
  const total = (segments: FlowSegment[] | null) => segments?.reduce((sum, segment) => sum + segment.watts, 0) ?? 0;
  const scale = Math.max(total(sources), total(destinations));
  return { solar, home, grid, sources, destinations, scale };
}
