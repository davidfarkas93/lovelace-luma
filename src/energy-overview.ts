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

export function energyBalance(solarReading: number | null, homeReading: number | null, gridReading: number | null,
  exportPositive = true, phaseReadings?: (number | null)[], phaseExportPositive = exportPositive) {
  const solar = solarReading !== null && solarReading >= 0 ? solarReading : null;
  const home = homeReading !== null && homeReading >= 0 ? homeReading : null;
  const grid = gridReading === null ? null : (exportPositive ? gridReading : -gridReading);
  const phases = phaseReadings?.length && phaseReadings.every(reading => reading !== null)
    ? phaseReadings.map(reading => phaseExportPositive ? reading : -reading) : null;
  const phaseTotals = phases?.reduce((totals, watts) => ({
    imported: totals.imported + Math.max(0, -watts),
    exported: totals.exported + Math.max(0, watts),
  }), { imported: 0, exported: 0 });
  // The aggregate meter is authoritative for a single direction. Phase sums
  // express both gross directions when the aggregate cannot distinguish them.
  const phaseDirections = phaseTotals && (grid === null || (phaseTotals.imported > 0 && phaseTotals.exported > 0))
    ? phaseTotals : null;
  const imported = phaseDirections?.imported ?? (grid === null ? null : Math.max(0, -grid));
  const exported = phaseDirections?.exported ?? (grid === null ? null : Math.max(0, grid));
  const sources: FlowSegment[] | null = solar === null || imported === null ? null
    : [{ channel: "solar", watts: solar }, { channel: "import", watts: imported }];
  const destinations: FlowSegment[] | null = home === null || exported === null ? null
    : [{ channel: "home", watts: home }, { channel: "export", watts: exported }];
  const total = (segments: FlowSegment[] | null) => segments?.reduce((sum, segment) => sum + segment.watts, 0) ?? 0;
  const scale = Math.max(total(sources), total(destinations));
  const hasPhases = phases !== null;
  const gridOnly = hasPhases && solar === 0 && imported !== null && imported > 0 && exported === 0
    && phaseTotals?.exported === 0 && phaseTotals.imported > 0;
  return { solar, home, grid, imported, exported, hasPhases, gridOnly, sources, destinations, scale };
}
