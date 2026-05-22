import { defineStore } from 'pinia';
import type { FrmsState, OperationalState, RosterEvent } from '../types';
import { SafteEngine } from '../core/safteEngine';
import { PswmEngine } from '../core/pswmEngine';
import type { TimelineEpochInput, SimulationResult } from '../types';
import type { PswmResult } from '../types';

export const useFrmsStore = defineStore('frms', {
  state: (): FrmsState => ({
    events: [],
    activeCrewId: null,
  }),

  getters: {
    /**
     * TIER 2 CORE: Generates a high-density, minute-by-minute timeline array
     * out of broad calendar blocks, filling gaps natively.
     */
    processedTimelineEpochs(state): TimelineEpochInput[] {
      if (!state.events || state.events.length === 0) return [];

      const sortedEvents = [...state.events].sort(
        (a, b) => a.startTime.getTime() - b.startTime.getTime()
      );

      const firstEvent = sortedEvents[0];
      const lastEvent = sortedEvents[sortedEvents.length - 1];
      if (!firstEvent || !lastEvent) return [];

      const epochs: TimelineEpochInput[] = [];
      const globalStart = firstEvent.startTime.getTime();
      const globalEnd = lastEvent.endTime.getTime();

      const ONE_MINUTE = 60000;

      for (let timeMs = globalStart; timeMs <= globalEnd; timeMs += ONE_MINUTE) {
        const currentMinuteDate = new Date(timeMs);

        const matchingEvent = sortedEvents.find(
          (event) =>
            timeMs >= event.startTime.getTime() && timeMs < event.endTime.getTime()
        );

        let operationalState: OperationalState = 'AWAKE';

        if (matchingEvent && matchingEvent.type === 'REST') {
          operationalState = 'ASLEEP';
        }

        epochs.push({
          timestamp: currentMinuteDate,
          state: operationalState,
        });
      }

      return epochs;
    },

    /**
     * Caches and exposes the pure mathematical SAFTE curve to the UI
     */
    safteSimulationResults(): SimulationResult[] {
      const epochs = this.processedTimelineEpochs;
      if (epochs.length === 0) return [];

      const engine = new SafteEngine();
      return engine.runSimulation(epochs);
    },

    /**
     * Extracts variables out of the timeline to build the prescriptive PSWM audit.
     * Uses explicit bound actions directly from the store instance to bypass 'this' type constraints.
     */
    pswmComplianceAudit(state): PswmResult | null {
      if (!state.events || state.events.length === 0) return null;

      const upcomingDuty = state.events.find((e) => e.type === 'DUTY');
      if (!upcomingDuty) return null;

      const dutyStart = upcomingDuty.startTime;
      const store = useFrmsStore(); // Instantiates the concrete, compiled store type safely

      // 1. Calculate Sleep in past 24 Hours via explicit store cross-reference
      const msIn24h = 24 * 60 * 60 * 1000;
      const sleep24 = store.calculateHistoricalSleepTotal(dutyStart, msIn24h);

      // 2. Calculate Sleep in past 48 Hours via explicit store cross-reference
      const msIn48h = 48 * 60 * 60 * 1000;
      const sleep48 = store.calculateHistoricalSleepTotal(dutyStart, msIn48h);

      // 3. Find when they last woke up before this duty
      const lastWakeUp = store.findLastWakeUpTime(dutyStart);
      const dutyEnd = upcomingDuty.endTime;

      const predictedHoursAwake = lastWakeUp
        ? (dutyEnd.getTime() - lastWakeUp.getTime()) / (1000 * 60 * 60)
        : 16;

      return PswmEngine.calculateScore({
        sleep24,
        sleep48,
        predictedHoursAwake,
      });
    },
  },

  actions: {
    setRosterEvents(newEvents: RosterEvent[]) {
      this.events = newEvents;
    },

    addRosterEvent(event: RosterEvent) {
      this.events.push(event);
    },

    clearActiveRoster() {
      this.events = [];
      this.activeCrewId = null;
    },

    /**
     * Helper calculation: Sums continuous rest durations inside a trailing lookback millisecond index
     */
    calculateHistoricalSleepTotal(targetAnchor: Date, lookbackMs: number): number {
      const boundaryStart = targetAnchor.getTime() - lookbackMs;
      const boundaryEnd = targetAnchor.getTime();

      let totalSleepMinutes = 0;

      this.events
        .filter((e) => e.type === 'REST')
        .forEach((rest) => {
          const overlapStart = Math.max(boundaryStart, rest.startTime.getTime());
          const overlapEnd = Math.min(boundaryEnd, rest.endTime.getTime());

          if (overlapEnd > overlapStart) {
            totalSleepMinutes += (overlapEnd - overlapStart) / 60000;
          }
        });

      return totalSleepMinutes / 60;
    },

    /**
     * Helper calculation: Tracks backward to locate the exact wake timestamp prior to duty block
     */
    findLastWakeUpTime(dutyStart: Date): Date | null {
      const restEventsBeforeDuty = this.events
        .filter((e) => e.type === 'REST' && e.endTime.getTime() <= dutyStart.getTime())
        .sort((a, b) => b.endTime.getTime() - a.endTime.getTime());

      const mostRecentRest = restEventsBeforeDuty[0];
      if (mostRecentRest) {
        return mostRecentRest.endTime;
      }
      return null;
    },
  },
});
