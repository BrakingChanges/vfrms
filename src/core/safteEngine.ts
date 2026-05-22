import type { TimelineEpochInput, SimulationResult, OperationalState } from '../types';

export class SafteEngine {
  // TABLE 1 Parameters & Default Values
  private readonly RC: number = 2880;           // Reservoir Capacity
  private readonly K: number = 0.5;             // Performance use rate
  private readonly SI_MAX: number = 4.4;        // Max sleep unit accumulation
  private readonly BETA: number = 0.5;          // 12 hr cycle amplitude
  private readonly M: number = 0;               // Sleep propensity mesor
  private readonly A_S: number = 0.55;          // Sleep propensity amplitude
  private readonly A1: number = 7.0;            // Performance amplitude (%)
  private readonly A2: number = 5.0;            // Variable performance amplitude (%)
  private readonly INERTIA_MAX: number = 5.0;   // Max inertia penalty (%)
  private readonly I_TC: number = 0.04;         // Inertia time constant
  private readonly FRAG_PAUSE: number = 5;      // Fragmentation delay

  private reservoir: number = 2880;
  private currentPhase: number = 17.0; 
  private consecutiveSleepMinutes: number = 0;
  private minutesSinceAwakening: number = 0;
  private isCurrentlyAwake: boolean = true;
  private awakePeriodsInCurrentCycle: number[] = [];

  constructor(initialReservoir?: number, initialPhase?: number) {
    if (initialReservoir !== undefined) this.reservoir = initialReservoir;
    if (initialPhase !== undefined) this.currentPhase = initialPhase;
  }

  public runSimulation(timelineEvents: TimelineEpochInput[]): SimulationResult[] {
    return timelineEvents.map((epoch): SimulationResult => {
      const time = new Date(epoch.timestamp);
      const decimalHour = time.getHours() + time.getMinutes() / 60;
      
      // Map states: INFLIGHT_REST is biologically identical to ASLEEP
      const state: OperationalState = epoch.state.toUpperCase() as OperationalState;
      const isAwake = state === 'AWAKE';
      const isAsleep = state === 'ASLEEP' || state === 'INFLIGHT_REST';

      // State transition check
      if (isAwake !== this.isCurrentlyAwake) {
        this.handleStateTransition(isAwake, decimalHour);
      }

      const c = this.calculateCircadianOscillator(decimalHour);

      if (isAwake) {
        this.minutesSinceAwakening++;
        this.consecutiveSleepMinutes = 0;
        this.reservoir = Math.max(0, this.reservoir - this.K);
        this.awakePeriodsInCurrentCycle.push(decimalHour);
      } else if (isAsleep) {
        // Biologically recovery window (applied to both ground and in-flight rest)
        this.minutesSinceAwakening = 0;
        this.consecutiveSleepMinutes++;

        const sp = this.M - (this.A_S * c);
        const sleepDebt = this.RC - this.reservoir;
        const sleepIntensity = this.consecutiveSleepMinutes <= this.FRAG_PAUSE ? 0 : this.SI_MAX;

        const accumulation = sleepIntensity * (sleepDebt / this.RC) * (1 + sp);
        this.reservoir = Math.min(this.RC, this.reservoir + accumulation);
      }

      const performanceRhythm = (this.A1 * c) + (this.A2 * (this.reservoir / this.RC));
      const sleepInertiaPenalty = this.calculateSleepInertia();

      const reservoirPercentage = (this.reservoir / this.RC) * 100;
      let effectiveness = reservoirPercentage + performanceRhythm - sleepInertiaPenalty;
      effectiveness = Math.max(0, Math.min(100, effectiveness));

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

  private calculateCircadianOscillator(T: number): number {
    const p = this.currentPhase;
    const pPrime = p - 3.0;
    const term1 = Math.cos((2 * Math.PI * (T - p)) / 24);
    const term2 = this.BETA * Math.cos((4 * Math.PI * (T - p - pPrime)) / 24);
    return term1 + term2;
  }

  private calculateSleepInertia(): number {
    if (this.isCurrentlyAwake && this.minutesSinceAwakening <= 120) {
      return this.INERTIA_MAX * Math.exp(-this.I_TC * this.minutesSinceAwakening);
    }
    return 0;
  }

  private handleStateTransition(isAwake: boolean, eventTimeDecimal: number): void {
    this.isCurrentlyAwake = isAwake;
    if (isAwake) {
      this.minutesSinceAwakening = 0;
    } else {
      this.processAwakePeriodPhaseShift();
    }
  }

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

    const maxAdjustmentRate = 1.0;
    this.currentPhase = (this.currentPhase + (Math.abs(difference) > 1.0 ? (difference > 0 ? maxAdjustmentRate : -maxAdjustmentRate) : (difference * 0.1))) % 24;
    if (this.currentPhase < 0) this.currentPhase += 24;
  }
}