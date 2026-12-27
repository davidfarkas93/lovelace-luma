import { conditionMatches } from './helpers';
import { entityAvailable, entityMeasurement } from './presentation';
import type { HomeAssistant, LumaAction, LumaCondition } from './types';

export interface OperationCondition extends LumaCondition {
  entity: string;
  missing?: true;
}

export type OperationTone = 'active' | 'warning' | 'error' | 'neutral';

export interface OperationStatus {
  label: string;
  note?: string;
  icon?: string;
  tone?: OperationTone;
  moving?: boolean;
  when?: OperationCondition[];
}

export interface OperationReading {
  entity: string;
  label: string;
  icon?: string;
  when?: OperationCondition[];
  state_map?: Record<string, string>;
  attribute?: string;
  format?: 'date' | 'time' | 'duration';
  decimals?: number;
  unit?: string;
  control?: 'select' | 'fan-speed';
  more_info?: boolean;
  wrap?: boolean;
}

export interface OperationAction {
  label: string;
  icon?: string;
  tone?: OperationTone;
  primary?: boolean;
  when?: OperationCondition[];
  any?: OperationCondition[];
  requires?: string[];
  action: LumaAction;
  confirm?: string;
}

export interface OperationConfig {
  type: string;
  name: string;
  icon?: string;
  embedded?: boolean;
  description?: string;
  visible_when?: OperationCondition[];
  states?: OperationStatus[];
  readings?: OperationReading[];
  actions?: OperationAction[];
  progress?: { entity: string; label?: string; when: OperationCondition[] };
}

export function operationCondition(hass: HomeAssistant, condition: OperationCondition): boolean {
  const entity = hass.states[condition.entity];
  return condition.missing ? !availableTarget(hass, condition.entity) : entityAvailable(entity) && conditionMatches(entity, condition);
}

export function operationVisible(hass: HomeAssistant, conditions?: OperationCondition[]): boolean {
  return conditions?.every(condition => operationCondition(hass, condition)) ?? true;
}

export function operationActionVisible(hass: HomeAssistant, action: OperationAction): boolean {
  return operationVisible(hass, action.when) && (action.any?.some(c => operationCondition(hass, c)) ?? true);
}

function availableTarget(hass: HomeAssistant, id: string): boolean {
  const entity = hass.states[id];
  // An unpressed button's state is unknown by design.
  const unusedButton = entity?.state === 'unknown' && entity.attributes.restored !== true &&
    /^(input_)?button\./.test(id);
  return entityAvailable(entity) || unusedButton;
}

export function operationActionEnabled(hass: HomeAssistant, control: OperationAction): boolean {
  if (!operationActionVisible(hass, control)) return false;
  const { action } = control;
  const target = action.action === 'perform-action' || action.action === 'call-service'
    ? action.target?.entity_id : action.action === 'toggle' ? action.entity : undefined;
  const ids = typeof target === 'string' ? [target] : Array.isArray(target) ? target : [];
  return [...(control.requires ?? []), ...ids].every(id => typeof id === 'string' && availableTarget(hass, id));
}

export function operationProgress(hass: HomeAssistant, progress?: OperationConfig['progress']): number | undefined {
  if (!progress || !operationVisible(hass, progress.when)) return;
  const value = entityMeasurement(hass.states[progress.entity]);
  if (value !== null && value >= 0 && value <= 100) return value;
}
