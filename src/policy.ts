import { entityAvailable, finiteMeasurement } from "./presentation";
import type { HassEntity } from "./types";

export type PolicyValue = number | boolean;
export type PolicyValues = Record<string, PolicyValue>;
export interface PolicyField {
  key: string;
  entity: string;
  label: string;
  unit?: string;
}
export interface PolicyRule {
  lower: string;
  upper: string;
  strict?: boolean;
}
export interface PolicySnapshot {
  defaults: PolicyValues;
  effective: PolicyValues;
  overrides: PolicyValues;
  revision: number | null;
  error: string | null;
}

function readValues(attribute: unknown): PolicyValues | null {
  if (!attribute || typeof attribute !== "object" || Array.isArray(attribute)) return null;
  return Object.fromEntries(Object.entries(attribute).filter((entry): entry is [string, PolicyValue] =>
    typeof entry[1] === "boolean" || (typeof entry[1] === "number" && Number.isFinite(entry[1]))));
}

export function readPolicy(entity?: HassEntity): PolicySnapshot | null {
  if (!entityAvailable(entity)) return null;
  const { deploy, effective, overrides, revision, last_error } = entity.attributes;
  const defaults = readValues(deploy);
  const applied = readValues(effective);
  const changes = readValues(overrides);
  if (!defaults || !applied || !changes) return null;
  return {
    defaults,
    effective: applied,
    overrides: changes,
    revision: finiteMeasurement(revision),
    error: typeof last_error === "string" && last_error.trim() ? last_error : null,
  };
}

export function violatedPolicyRule(values: PolicyValues, rules: readonly PolicyRule[]): PolicyRule | undefined {
  return rules.find(rule => {
    const low = values[rule.lower], high = values[rule.upper];
    return typeof low === "number" && typeof high === "number" && (low > high || (rule.strict && low === high));
  });
}

/** Order independent service calls so each intermediate revision satisfies the same limits as the final one. */
export function orderPolicyChanges(
  current: PolicyValues,
  target: PolicyValues,
  keys: readonly string[],
  rules: readonly PolicyRule[],
): string[] | null {
  const values = { ...current };
  const pending = keys.filter(key => target[key] !== current[key]);
  const ordered: string[] = [];
  while (pending.length) {
    const index = pending.findIndex(key => !violatedPolicyRule({ ...values, [key]: target[key] }, rules));
    if (index < 0) return null;
    const [key] = pending.splice(index, 1);
    values[key] = target[key];
    ordered.push(key);
  }
  return ordered;
}
