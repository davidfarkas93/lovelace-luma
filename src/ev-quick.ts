interface ChargingSnapshot {
  charger?: string;
  controller?: string;
  online?: boolean;
  watts: number | null;
  mode?: string;
  readiness?: string;
  armed: boolean;
  restartInhibited: boolean;
  stale: boolean;
}

export function quickChargingState(snapshot: ChargingSnapshot) {
  const { charger, controller, watts, online, mode, readiness, armed, restartInhibited, stale } = snapshot;
  if (online === false || charger === "Unavailable" || controller === "DISCONNECTED") return "offline";
  if (charger === "Faulted" || controller === "FAULT") return "fault";
  if (controller === "STOP_PENDING") return "stopping";
  if (charger === "Finishing") return "finished";
  if (charger === "SuspendedEV") return "vehiclePaused";
  if (charger === "Charging" || (charger !== "Available" && watts !== null && watts >= 100)) return "charging";
  if (controller === "START_PENDING") return "starting";
  if (restartInhibited && charger !== "Available") return "reconnect";
  if (armed) return "armed";
  if (charger === "Available") return "unplugged";
  if (charger !== "Preparing" && charger !== "SuspendedEVSE") return "unknown";
  if (mode === "Off") return "manual";
  if (mode === "Solar") {
    if (stale || readiness === "telemetry_unavailable") return "solarDataMissing";
    if (readiness === "too_late_today") return "solarFinished";
    if (readiness === "connect_and_wait" || readiness === "marginal") return "waitingForSolar";
  }
  return "waiting";
}
