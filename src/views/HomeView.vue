<script setup lang="ts">
import { ref } from 'vue';
import { useFrmsStore } from '../stores/frmsStore';
import FatigueChart from '../components/FatigueChart.vue';

const store = useFrmsStore();

// Form Binding State
const eventName = ref('');
const eventType = ref<'DUTY' | 'REST'>('DUTY');
const startIso = ref('');
const endIso = ref('');

const handleSubmit = () => {
  if (!eventName.value || !startIso.value || !endIso.value) return;

  store.addRosterEvent({
    id: crypto.randomUUID(),
    name: eventName.value,
    type: eventType.value,
    startTime: new Date(startIso.value),
    endTime: new Date(endIso.value)
  });

  // Clear inputs
  eventName.value = '';
  startIso.value = '';
  endIso.value = '';
};

// Quick-load 72-hour structural test pattern scenario
const loadScenario = () => {
  const base = new Date();
  base.setHours(0, 0, 0, 0);

  const testSuite = [
    { id: '1', name: 'Baseline Sleep Day 1', type: 'REST' as const, startTime: new Date(base.getTime()), endTime: new Date(base.getTime() + 8 * 60 * 60 * 1000) },
    { id: '2', name: 'Baseline Sleep Day 2', type: 'REST' as const, startTime: new Date(base.getTime() + 24 * 60 * 60 * 1000), endTime: new Date(base.getTime() + 32 * 60 * 60 * 1000) },
    { id: '3', name: 'Pre-Flight Rest Opportunity', type: 'REST' as const, startTime: new Date(base.getTime() + 48 * 60 * 60 * 1000), endTime: new Date(base.getTime() + 54 * 60 * 60 * 1000) },
    { id: '4', name: 'Scheduled Flight Shift Duty', type: 'DUTY' as const, startTime: new Date(base.getTime() + 54 * 60 * 60 * 1000), endTime: new Date(base.getTime() + 66 * 60 * 60 * 1000) }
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
        <button @click="loadScenario" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md text-xs font-semibold tracking-wide transition-all">
          ⚡ Load Test Scenario
        </button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">

        <div class="space-y-6 lg:col-span-1">
          <div class="bg-slate-950 border border-slate-800 rounded-xl p-6 shadow-xl">
            <h2 class="text-md font-bold tracking-wide uppercase text-slate-400 mb-4">Event Scheduler</h2>

            <form @submit.prevent="handleSubmit" class="space-y-4">
              <div>
                <label class="block text-xs font-medium text-slate-400 mb-1">Event Reference</label>
                <input v-model="eventName" type="text" placeholder="e.g. Flight KQ504" class="w-full bg-slate-900 border border-slate-800 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-slate-600 text-white" />
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-400 mb-1">Classification Type</label>
                <select v-model="eventType" class="w-full bg-slate-900 border border-slate-800 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-slate-600 text-white">
                  <option value="DUTY">Operational Duty Period</option>
                  <option value="REST">Verified Rest Loop Block</option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-400 mb-1">Start Time</label>
                <input v-model="startIso" type="datetime-local" class="w-full bg-slate-900 border border-slate-800 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-slate-600 text-white" />
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-400 mb-1">End Time</label>
                <input v-model="endIso" type="datetime-local" class="w-full bg-slate-900 border border-slate-800 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-slate-600 text-white" />
              </div>

              <button type="submit" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-md py-2.5 shadow-md mt-2 transition-all">
                Append Event Node
              </button>
            </form>
          </div>

          <div class="bg-slate-950 border border-slate-800 rounded-xl p-6">
            <h3 class="text-xs font-bold tracking-wide uppercase text-slate-400 mb-3">Loaded Roster Nodes</h3>
            <div class="space-y-2 max-h-55 overflow-y-auto pr-1">
              
              <div v-for="event in store.events" :key="event.id" 
                  class="flex items-center justify-between p-3 border rounded-lg text-xs" 
                  :class="event.type === 'REST' ? 'bg-blue-950/30 border-blue-900/50' : 'bg-slate-900 border-slate-800'">
                
                <div>
                  <p class="font-bold text-white">{{ event.name }}</p>
                  <p class="text-slate-400 mt-0.5">
                    {{ new Date(event.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }} - 
                    {{ new Date(event.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}
                  </p>
                </div>

                <span class="px-2 py-0.5 rounded-full font-semibold scale-90" 
                      :class="event.type === 'REST' ? 'bg-blue-500/10 text-blue-400' : 'bg-amber-500/10 text-amber-400'">
                  {{ event.type }}
                </span>
              </div>

              <p v-if="store.events.length === 0" class="text-xs text-slate-500 text-center py-4 italic">No items scheduled.</p>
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
                <span class="text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 rounded"
                      :class="{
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
                <p class="text-3xl font-extrabold text-white tracking-tighter">{{ store.pswmComplianceAudit.totalScore }} <span class="text-xs text-slate-500 font-normal">pts</span></p>
              </div>
            </div>

            <div class="mt-4 border-t border-slate-800/50 pt-4">
              <h3 class="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">Mandated Roster Operations Controls:</h3>
              <ul class="space-y-1.5">
                <li v-for="(control, index) in store.pswmComplianceAudit.approvedControls" :key="index" class="text-xs text-slate-300 flex items-start gap-2">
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
