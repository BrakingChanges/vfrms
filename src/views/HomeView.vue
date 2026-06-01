<script setup lang="ts">
import { reactive } from 'vue';
import { useFrmsStore } from '../stores/frmsStore';
import FatigueChart from '../components/FatigueChart.vue';
import InflightRestForm from '../components/InflightRestForm.vue';
import type { InFlightRest, RosterEvent } from '../types';

const store = useFrmsStore();

// Form Binding State
const form = reactive({
  name: '',
  type: 'DUTY' as 'DUTY' | 'REST',
  start: '',
  end: '',
  inFlightRests: [] as InFlightRest[]
});

const handleSubmit = () => {
  if (!form.name || !form.start || !form.end) return;

  const newEvent: RosterEvent = {
    id: crypto.randomUUID(),
    name: form.name,
    type: form.type,
    startTime: new Date(form.start),
    endTime: new Date(form.end),
    // Ensure this array is passed!
    inFlightRests: form.type === 'DUTY' ? [...form.inFlightRests] : []
  };

  store.addRosterEvent(newEvent);

  // Clear form
  form.name = '';
  form.start = '';
  form.end = '';
  form.inFlightRests = [];
};

const loadScenario = () => {
  const base = new Date();
  base.setHours(0, 0, 0, 0);

  const testSuite: RosterEvent[] = [
    { id: '1', name: 'Baseline Sleep Day 1', type: 'REST', startTime: new Date(base.getTime()), endTime: new Date(base.getTime() + 8 * 60 * 60 * 1000), inFlightRests: [] },
    { id: '2', name: 'Baseline Sleep Day 2', type: 'REST', startTime: new Date(base.getTime() + 24 * 60 * 60 * 1000), endTime: new Date(base.getTime() + 32 * 60 * 60 * 1000), inFlightRests: [] },
    { id: '3', name: 'Pre-Flight Rest', type: 'REST', startTime: new Date(base.getTime() + 48 * 60 * 60 * 1000), endTime: new Date(base.getTime() + 54 * 60 * 60 * 1000), inFlightRests: [] },
    { id: '4', name: 'Scheduled Flight Shift', type: 'DUTY', startTime: new Date(base.getTime() + 54 * 60 * 60 * 1000), endTime: new Date(base.getTime() + 66 * 60 * 60 * 1000), inFlightRests: [] }
  ];
  store.setRosterEvents(testSuite);
};
</script>

<template>
  <div class="min-h-screen bg-slate-900 text-slate-100 p-8 font-sans antialiased">
    <div class="max-w-7xl mx-auto space-y-8">

      <div class="flex items-center justify-between border-b border-slate-800 pb-6">
        <div>
          <h1 class="text-3xl font-bold tracking-tight text-white">Fatigue Risk Management System (FRMS)</h1>
          <p class="text-slate-400 text-sm mt-1">Dual-Engine Predictive Fatigue Dashboard (SAFTE & EASA PSWM)</p>
        </div>
        <div class="flex items-center gap-3">
          <button @click="loadScenario"
            class="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md text-xs font-semibold transition-all">
            ⚡ Load Test Scenario
          </button>
          <button @click="store.$reset()"
            class="px-4 py-2 bg-rose-600 hover:bg-rose-500 border border-rose-700 rounded-md text-xs font-semibold transition-all">
            ♻️ Clear Local Storage
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div class="space-y-6 lg:col-span-1">
          <div class="bg-slate-950 border border-slate-800 rounded-xl p-6 shadow-xl">
            <h2 class="text-md font-bold uppercase text-slate-400 mb-4">Event Scheduler</h2>
            <form @submit.prevent="handleSubmit" class="space-y-4">
              <input v-model="form.name" placeholder="Event Reference"
                class="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-sm" />
              <select v-model="form.type" class="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-sm">
                <option value="DUTY">Operational Duty Period</option>
                <option value="REST">Verified Rest Loop Block</option>
              </select>
              <input v-model="form.start" type="datetime-local"
                class="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-sm" />
              <input v-model="form.end" type="datetime-local"
                class="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-sm" />

              <InflightRestForm v-if="form.type === 'DUTY'" v-model="form.inFlightRests" />
              <button type="submit"
                class="w-full bg-emerald-600 hover:bg-emerald-500 rounded py-2.5 text-sm font-bold">Append Event
                Node</button>
            </form>
          </div>

          <div class="bg-slate-950 border border-slate-800 rounded-xl p-6">
            <h3 class="text-xs font-bold uppercase text-slate-400 mb-3">Loaded Roster Nodes</h3>
            <div class="space-y-2 max-h-55 overflow-y-auto pr-1">
              <div v-for="event in store.events" :key="event.id" class="p-3 border rounded-lg text-xs"
                :class="event.type === 'REST' ? 'bg-blue-950/30 border-blue-900' : 'bg-slate-900 border-slate-800'">

                <div class="flex justify-between items-start">
                  <div class="flex-1 truncate">
                    <p class="font-bold text-white">{{ event.name }}</p>
                    <p class="text-slate-400">
                      {{ new Date(event.startTime).toLocaleTimeString([], {
                        hour: '2-digit', minute: '2-digit', month:
                          '2-digit', year: 'numeric', day: '2-digit' }) }} -
                      {{ new Date(event.endTime).toLocaleTimeString([], {
                        hour: '2-digit', minute: '2-digit', month:
                          '2-digit', year: 'numeric', day: '2-digit' }) }}
                    </p>
                  </div>
                  <button @click="store.deleteRosterEvent(event.id)"
                    class="text-slate-500 hover:text-red-400">✕</button>
                </div>

                <div v-if="event.inFlightRests && event.inFlightRests.length > 0"
                  class="mt-2 pl-2 border-l-2 border-emerald-500">
                  <p class="text-[9px] font-bold text-emerald-500 uppercase">In-Flight Rest:</p>
                  <div v-for="(rest, i) in event.inFlightRests" :key="i" class="text-[9px] text-slate-300">
                    {{ new Date(rest.startTime).toLocaleTimeString([], {
                      hour: '2-digit', minute: '2-digit', month:
                        '2-digit', year: 'numeric', day: '2-digit' }) }} -
                    {{ new Date(rest.endTime).toLocaleTimeString([], {
                      hour: '2-digit', minute: '2-digit', month:
                        '2-digit', year: 'numeric', day: '2-digit' }) }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="lg:col-span-2 space-y-6">
          <div v-if="store.pswmComplianceAudit" class="bg-slate-950 border rounded-xl p-6 shadow-xl transition-all"
            :class="{
              'border-emerald-800/60 bg-emerald-950/5': store.pswmComplianceAudit.riskLevel === 'Acceptable',
              'border-amber-800/60 bg-amber-950/5': store.pswmComplianceAudit.riskLevel === 'Minor',
              'border-orange-800/60 bg-orange-950/5': store.pswmComplianceAudit.riskLevel === 'Moderate',
              'border-red-800/60 bg-red-950/5': store.pswmComplianceAudit.riskLevel === 'Significant',
            }">
            <div class="flex items-start justify-between">
              <div>
                <span class="text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 rounded" :class="{
                  'bg-emerald-500/10 text-emerald-400': store.pswmComplianceAudit.riskLevel === 'Acceptable',
                  'bg-amber-500/10 text-amber-400': store.pswmComplianceAudit.riskLevel === 'Minor',
                  'bg-orange-500/10 text-orange-400': store.pswmComplianceAudit.riskLevel === 'Moderate',
                  'bg-red-500/10 text-red-400': store.pswmComplianceAudit.riskLevel === 'Significant',
                }">
                  EASA Prior Sleep-Wake Compliance Model
                </span>
                <h2 class="text-2xl font-bold tracking-tight text-white mt-2">
                  Risk Classification: {{ store.pswmComplianceAudit.riskLevel }}
                </h2>
              </div>
              <div class="text-right">
                <p class="text-xs text-slate-400 font-medium">Aggregated Penalty Tally</p>
                <p class="text-3xl font-extrabold text-white tracking-tighter">{{ store.pswmComplianceAudit.totalScore
                }} <span class="text-xs text-slate-500 font-normal">pts</span></p>
              </div>
            </div>

            <div class="mt-4 border-t border-slate-800/50 pt-4">
              <h3 class="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">Mandated Roster Operations
                Controls:</h3>
              <ul class="space-y-1.5">
                <li v-for="(control, index) in store.pswmComplianceAudit.approvedControls" :key="index"
                  class="text-xs text-slate-300 flex items-start gap-2">
                  <span class="text-emerald-500 mt-0.5">▪</span> {{ control }}
                </li>
              </ul>
            </div>
          </div>
          <FatigueChart />
        </div>
      </div>
    </div>
  </div>
</template>
