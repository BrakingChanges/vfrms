<script setup lang="ts">
import { ref } from 'vue';
import type { InFlightRest } from '../types';

const props = defineProps<{ modelValue: InFlightRest[] }>();
const emit = defineEmits(['update:modelValue']);

// 1. Create a local editable copy
const localData = ref(props.modelValue.map(r => ({
  id: r.id || crypto.randomUUID(),
  start: r.startTime.toISOString().slice(0, 16),
  end: r.endTime.toISOString().slice(0, 16)
})));

// 2. The only function that talks to the parent
const save = () => {
  const formatted = localData.value
    .filter(r => r.start && r.end)
    .map(r => ({
      id: r.id,
      startTime: new Date(r.start),
      endTime: new Date(r.end)
    }));
  emit('update:modelValue', formatted);
};

const add = () => {
  localData.value.push({ id: crypto.randomUUID(), start: '', end: '' });
};

const remove = (index: number) => {
  localData.value.splice(index, 1);
  save(); // Save after removal
};
</script>

<template>
  <div class="space-y-2 p-4 bg-slate-900 border border-slate-800 rounded">
    <label class="text-[10px] uppercase text-slate-500 font-bold">In-Flight Rest</label>

    <div v-for="(item, i) in localData" :key="item.id" class="flex gap-1">
      <input type="datetime-local" v-model="item.start" @blur="save" class="w-full bg-black text-xs p-1" />
      <input type="datetime-local" v-model="item.end" @blur="save" class="w-full bg-black text-xs p-1" />
      <button type="button" @click="remove(i)" class="text-red-500">✕</button>
    </div>

    <button type="button" @click="add" class="text-[10px] text-emerald-500">+ Add Window</button>
  </div>
</template>