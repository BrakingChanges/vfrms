import { defineStore } from "pinia";
import type { PiniaPluginContext } from "pinia";
import type { FrmsState, OperationalState, RosterEvent } from "../types";
import { SafteEngine } from "../core/safteEngine";
import { PswmEngine } from "../core/pswmEngine";
import type { TimelineEpochInput, SimulationResult, PswmResult } from "../types";

// ============================================================================
// STRICT TYPES FOR HYDRATION
// ============================================================================

type SerializedRest = Omit<
  NonNullable<RosterEvent["inFlightRests"]>[number],
  "startTime" | "endTime"
> & {
  startTime: string | Date;
  endTime: string | Date;
};

type SerializedEvent = Omit<RosterEvent, "startTime" | "endTime" | "inFlightRests"> & {
  startTime: string | Date;
  endTime: string | Date;
  inFlightRests?: SerializedRest[];
};

// ============================================================================
// PURE UTILITIES & HYDRATION LOGIC
// ============================================================================

// 1. Define a cache outside the store
const cache = {
  lastEventsHash: '',
  timeline: [] as TimelineEpochInput[],
  safteResults: [] as SimulationResult[]
};

// 2. Helper to create a simple hash of events
const hashEvents = (events: RosterEvent[]) => {
  return events.map(e => `${e.id}-${e.startTime.getTime()}-${e.endTime.getTime()}`).join('|');
};

const hydrateEvent = (e: unknown): RosterEvent => {
  const event = e as SerializedEvent;
  const { startTime, endTime, inFlightRests, ...restOfEvent } = event;

  return {
    ...restOfEvent,
    startTime: new Date(startTime),
    endTime: new Date(endTime),
    inFlightRests: inFlightRests?.map((r) => {
      const { startTime: rStart, endTime: rEnd, ...restOfRest } = r;
      return {
        ...restOfRest,
        startTime: new Date(rStart),
        endTime: new Date(rEnd),
      };
    }),
  } as RosterEvent;
};

const getOverlapMinutes = (
  boundaryStart: number,
  boundaryEnd: number,
  start: Date,
  end: Date,
): number => {
  const overlapStart = Math.max(boundaryStart, start.getTime());
  const overlapEnd = Math.min(boundaryEnd, end.getTime());
  return overlapEnd > overlapStart ? (overlapEnd - overlapStart) / 60000 : 0;
};

const calculateSleepTotal = (
  events: RosterEvent[],
  targetAnchor: Date,
  lookbackMs: number,
): number => {
  const boundaryStart = targetAnchor.getTime() - lookbackMs;
  const boundaryEnd = targetAnchor.getTime();
  let totalSleepMinutes = 0;

  events.forEach((e) => {
    if (e.type === "REST") {
      totalSleepMinutes += getOverlapMinutes(boundaryStart, boundaryEnd, e.startTime, e.endTime);
    }
    if (e.type === "DUTY" && e.inFlightRests) {
      e.inFlightRests.forEach((rest) => {
        totalSleepMinutes += getOverlapMinutes(
          boundaryStart,
          boundaryEnd,
          rest.startTime,
          rest.endTime,
        );
      });
    }
  });

  return totalSleepMinutes / 60;
};

const findWakeTime = (events: RosterEvent[], dutyStart: Date): Date | null => {
  const restEventsBeforeDuty = events
    .filter((e) => e.type === "REST" && e.endTime.getTime() <= dutyStart.getTime())
    .sort((a, b) => b.endTime.getTime() - a.endTime.getTime());

  const mostRecentRest = restEventsBeforeDuty[0];
  return mostRecentRest ? mostRecentRest.endTime : null;
};

// ============================================================================
// STORE DEFINITION
// ============================================================================

export const useFrmsStore = defineStore("frms", {
  persist: {
    // Valid hook as per pinia-plugin-persistedstate documentation
    afterHydrate: (context: PiniaPluginContext) => {
      const state = context.store.$state as FrmsState;
      if (state.events && Array.isArray(state.events)) {
        state.events = state.events.map(hydrateEvent);
      }
    },
  },

  state: (): FrmsState => ({
    events: [],
    activeCrewId: null,
  }),

  getters: {
    processedTimelineEpochs(state): TimelineEpochInput[] {
      const currentHash = hashEvents(state.events);
      if (currentHash === cache.lastEventsHash && cache.timeline.length > 0) {
        return cache.timeline;
      }

      if (!state.events || state.events.length === 0) return [];

      const sortedEvents = [...state.events].sort(
        (a, b) => a.startTime.getTime() - b.startTime.getTime(),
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

        // Find all events that cover this minute
        const activeEvents = sortedEvents.filter(
          (e) => timeMs >= e.startTime.getTime() && timeMs < e.endTime.getTime(),
        );

        let operationalState: OperationalState = "AWAKE";

        // Priority logic: If ANY active event says we are ASLEEP, we are ASLEEP.
        const isAsleep = activeEvents.some((event) => {
          if (event.type === "REST") return true;
          if (event.type === "DUTY" && event.inFlightRests) {
            return event.inFlightRests.some(
              (rest) => timeMs >= rest.startTime.getTime() && timeMs < rest.endTime.getTime(),
            );
          }
          return false;
        });

        if (isAsleep) {
          operationalState = "ASLEEP";
        }

        epochs.push({
          timestamp: currentMinuteDate,
          state: operationalState,
        });
      }

      cache.lastEventsHash = currentHash;
      cache.timeline = epochs;
      return epochs;
    },

    safteSimulationResults(): SimulationResult[] {
      const currentHash = hashEvents(this.events);
      if (currentHash === cache.lastEventsHash && cache.safteResults.length > 0) {
        return cache.safteResults;
      }
      const epochs = this.processedTimelineEpochs;
      if (epochs.length === 0) return [];

      const engine = new SafteEngine();
      const results = engine.runSimulation(epochs);
      cache.safteResults = results;
      return results;
    },

    pswmComplianceAudit(state): PswmResult | null {
      if (!state.events || state.events.length === 0) return null;

      const upcomingDuty = state.events.find((e) => e.type === "DUTY");
      if (!upcomingDuty) return null;

      const dutyStart = upcomingDuty.startTime;
      const msIn24h = 24 * 60 * 60 * 1000;
      const sleep24 = calculateSleepTotal(state.events, dutyStart, msIn24h);
      const msIn48h = 48 * 60 * 60 * 1000;
      const sleep48 = calculateSleepTotal(state.events, dutyStart, msIn48h);

      const lastWakeUp = findWakeTime(state.events, dutyStart);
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
      this.events = newEvents.map(hydrateEvent);
    },

    addRosterEvent(event: RosterEvent) {
      this.events.push(hydrateEvent(event as unknown));
    },

    deleteRosterEvent(eventId: string) {
      this.events = this.events.filter((e) => e.id !== eventId);
    },

    clearActiveRoster() {
      this.events = [];
      this.activeCrewId = null;
    },

    calculateHistoricalSleepTotal(targetAnchor: Date, lookbackMs: number): number {
      return calculateSleepTotal(this.events, targetAnchor, lookbackMs);
    },

    findLastWakeUpTime(dutyStart: Date): Date | null {
      return findWakeTime(this.events, dutyStart);
    },
  },
});
