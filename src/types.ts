
// types.ts
export type OperationalState = 'AWAKE' | 'ASLEEP' | 'INFLIGHT_REST';

export interface TimelineEpochInput {
  /** ISO String or Timestamp representing the specific 1-minute slice */
  timestamp: string | number | Date;
  /** Whether the crew member is awake or asleep during this minute */
  state: OperationalState;
}

export interface SimulationResult {
  timestamp: string | number | Date;
  state: OperationalState;
  /** Current raw units in the homeostatic sleep reservoir [0 - 2880] */
  reservoirLevel: number;
  /** The value of the swinging circadian oscillator c */
  circadianFactor: number;
  /** The final synthesized performance score [0% - 100%] */
  effectiveness: number;
  /** Flag showing if the pilot is currently suffering from post-awakening grogginess */
  sleepInertiaActive: boolean;
}

export type PswmRiskLevel = 'Acceptable' | 'Minor' | 'Moderate' | 'Significant';

export interface PswmInput {
  /** Total sleep duration obtained in the 24 hours prior to duty start */
  sleep24: number;
  /** Total sleep duration obtained in the 48 hours prior to duty start */
  sleep48: number;
  /** Predicted continuous hours awake from last wake-up until the scheduled END of duty */
  predictedHoursAwake: number;
}

export interface PswmResult {
  /** The final aggregated penalty points total */
  totalScore: number;
  /** Regulatory category assignment */
  riskLevel: PswmRiskLevel;
  /** Strict text array of mandated operational controls */
  approvedControls: string[];
  /** UI styling token mapped to the risk classification */
  severityClass: 'status-acceptable' | 'status-minor' | 'status-moderate' | 'status-significant';
}

export interface InFlightRest {
  id: string;
  startTime: Date;
  endTime: Date;
}

// Ensure RosterEvent is strictly typed
export interface RosterEvent {
  id: string;
  name: string;
  type: 'DUTY' | 'REST';
  startTime: Date;
  endTime: Date;
  inFlightRests: InFlightRest[]; 
}

export interface FrmsState {
  /** Master list of calendar events (minimum 72 hours long) */
  events: RosterEvent[];
  /** Checked pilot or controller identifier */
  activeCrewId: string | null;
}
