
import type { TimelineEpochInput, SimulationResult, OperationalState } from '../types';

export class SafteEngine {
  // TABLE 1 Parameters & Default Values
  private readonly RC: number = 2880;          // Reservoir Capacity
  private readonly K: number = 0.5;            // Performance use rate (per minute awake)
  private readonly SI_MAX: number = 4.4;       // Max sleep unit accumulation per minute
  private readonly BETA: number = 0.5;         // Relative amplitude of 12 hr cycle
  private readonly M: number = 0;              // Sleep propensity mesor
  private readonly A_S: number = 0.55;         // Sleep propensity amplitude
  private readonly A1: number = 7.0;           // Constant performance amplitude (%)
  private readonly A2: number = 5.0;           // Variable performance amplitude (%)
  private readonly INERTIA_MAX: number = 5.0;  // Max inertia penalty (%)
  private readonly I_TC: number = 0.04;        // Inertia time constant
  private readonly FRAG_PAUSE: number = 5;     // 5-min fragmentation delay

  // Mutable Internal State Trackers
  private reservoir: number = 2880;
  private currentPhase: number = 17.0;         // Initial 24 hr component phase (p = 1700 hrs)
  private consecutiveSleepMinutes: number = 0;
  private minutesSinceAwakening: number = 0;
  private isCurrentlyAwake: boolean = true;
  private awakePeriodsInCurrentCycle: number[] = [];

  constructor(initialReservoir?: number, initialPhase?: number) {
    if (initialReservoir !== undefined) this.reservoir = initialReservoir;
    if (initialPhase !== undefined) this.currentPhase = initialPhase;
  }

  /**
   * Primary entry point: Simulates a timeline minute-by-minute (FIG. 14 Block 200)
   */
  public runSimulation(timelineEvents: TimelineEpochInput[]): SimulationResult[] {
    return timelineEvents.map((epoch): SimulationResult => {
      const time = new Date(epoch.timestamp);
      const decimalHour = time.getHours() + time.getMinutes() / 60;
      const state: OperationalState = epoch.state.toUpperCase() as OperationalState;
      const isAwake = state === 'AWAKE';

      // State transition check
      if (isAwake !== this.isCurrentlyAwake) {
        this.handleStateTransition(isAwake, decimalHour);
      }

      // Step 1: Model Circadian Oscillators (FIG. 14 - Block 202)
      const c = this.calculateCircadianOscillator(decimalHour);

      // Step 2: Branch logic based on sleep/wake state
      if (isAwake) {
        this.minutesSinceAwakening++;
        this.consecutiveSleepMinutes = 0;

        // Calculate Performance Use (Block 216)
        this.reservoir = Math.max(0, this.reservoir - this.K);
        this.awakePeriodsInCurrentCycle.push(decimalHour);
      } else {
        this.minutesSinceAwakening = 0;
        this.consecutiveSleepMinutes++;

        // Calculate Sleep Propensity (Block 204)
        const sp = this.M - (this.A_S * c);

        // Determine Sleep Debt (Block 222)
        const sleepDebt = this.RC - this.reservoir;

        // Determine Fragmentation Delay (Block 208)
        const sleepIntensity = this.consecutiveSleepMinutes <= this.FRAG_PAUSE ? 0 : this.SI_MAX;

        // Calculate Sleep Accumulation & Update Reservoir (Block 210 & 218)
        const accumulation = sleepIntensity * (sleepDebt / this.RC) * (1 + sp);
        this.reservoir = Math.min(this.RC, this.reservoir + accumulation);
      }

      // Step 3: Calculate Performance Rhythm (Block 214)
      const performanceRhythm = (this.A1 * c) + (this.A2 * (this.reservoir / this.RC));

      // Step 4: Determine Sleep Inertia (Block 220)
      const sleepInertiaPenalty = this.calculateSleepInertia();

      // Step 5: Synthesize Final Task Effectiveness (Block 230)
      const reservoirPercentage = (this.reservoir / this.RC) * 100;
      let effectiveness = reservoirPercentage + performanceRhythm - sleepInertiaPenalty;
      effectiveness = Math.max(0, Math.min(100, effectiveness)); // Clamp 0-100%

      return {
        timestamp: epoch.timestamp,
        state,
        reservoirLevel: parseFloat(this.reservoir.toFixed(2)),
        circadianFactor: parseFloat(c.toFixed(4)),
        effectiveness: parseFloat(effectiveness.toFixed(2)),
        sleepInertiaActive: sleepInertiaPenalty > 0
      };
    });
  }

  /**
   * Core Dual-Harmonic Cosine Formula
   */
  private calculateCircadianOscillator(T: number): number {
    const p = this.currentPhase;
    const pPrime = p - 3.0; // 3 hours earlier than p per Table 1

    const term1 = Math.cos((2 * Math.PI * (T - p)) / 24);
    const term2 = this.BETA * Math.cos((4 * Math.PI * (T - p - pPrime)) / 24);

    return term1 + term2;
  }

  /**
   * Exponential Decay of Sleep Inertia Following Awakening
   */
  private calculateSleepInertia(): number {
    if (this.isCurrentlyAwake && this.minutesSinceAwakening <= 120) {
      return this.INERTIA_MAX * Math.exp(-this.I_TC * this.minutesSinceAwakening);
    }
    return 0;
  }

  /**
   * Handles state changes between awake and asleep modes
   */
  private handleStateTransition(isAwake: boolean, eventTimeDecimal: number): void {
    this.isCurrentlyAwake = isAwake;
    if (isAwake) {
      this.minutesSinceAwakening = 0;
    } else {
      this.processAwakePeriodPhaseShift();
    }
  }

  /**
   * Phase Shifting Architecture (Flowchart Image 2 - Blocks 301 to 322)
   */
  private processAwakePeriodPhaseShift(): void {
    if (this.awakePeriodsInCurrentCycle.length === 0) return;

    const sum = this.awakePeriodsInCurrentCycle.reduce((a, b) => a + b, 0);
    const averageAwakeHour = sum / this.awakePeriodsInCurrentCycle.length;
    this.awakePeriodsInCurrentCycle = [];

    const goalAcrophase = (averageAwakeHour + 3.0) % 24;
    const currentPhase = this.currentPhase;

    if (goalAcrophase === currentPhase) return;

    let difference = goalAcrophase - currentPhase;
    if (difference > 12) difference -= 24;
    if (difference < -12) difference += 24;

    const isPhaseDelay = difference > 0;
    const maxAdjustmentRate = 1.0;

    if (isPhaseDelay) {
      if (Math.abs(difference) > 1.0) {
        this.currentPhase = (this.currentPhase + maxAdjustmentRate) % 24;
      } else {
        this.currentPhase = (this.currentPhase + (difference * 0.1)) % 24;
      }
    } else {
      if (Math.abs(difference) > 1.0) {
        this.currentPhase = (this.currentPhase - maxAdjustmentRate);
        if (this.currentPhase < 0) this.currentPhase += 24;
      } else {
        this.currentPhase = (this.currentPhase + (difference * 0.1));
        if (this.currentPhase < 0) this.currentPhase += 24;
      }
    }
  }

  // Getters for auditing internal state values during execution testing
  public getGetCurrentPhase(): number { return this.currentPhase; }
  public getGetReservoirLevel(): number { return this.reservoir; }
}
