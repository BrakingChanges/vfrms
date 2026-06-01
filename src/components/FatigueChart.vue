<script setup lang="ts">
import { computed } from 'vue';
import { useFrmsStore } from '../stores/frmsStore';
import VChart from 'vue-echarts';
import { use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { LineChart } from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  VisualMapComponent,
  MarkLineComponent,
  DataZoomComponent
} from 'echarts/components';

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent, VisualMapComponent, MarkLineComponent, DataZoomComponent]);

const store = useFrmsStore();

interface EChartsTooltipParam {
  componentType: string;
  seriesName: string;
  dataIndex: number;
  data: number;
  value: number;
  name: string;
}

const chartOptions = computed(() => {
  const data = store.safteSimulationResults;

  const timestamps = data.map(d => {
    const date = new Date(d.timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  });

  const scores = data.map(d => d.effectiveness);

  return {
    dataZoom: [
      {
        type: 'slider', // Or 'inside' for mousewheel zoom
        xAxisIndex: 0,
        bottom: '0%',
        start: 0,
        end: 100
      },
      {
        type: 'inside', // Allows mousewheel/touch zooming
        xAxisIndex: 0,
        zoomOnMouseWheel: true,
        moveOnMouseMove: true
      }
    ],
    tooltip: {
      trigger: 'axis',
      // Typed explicitly as an array of our structural param interface
      formatter: (params: EChartsTooltipParam[]) => {
        if (!params || params.length === 0) return '';

        const firstParam = params[0];
        if (!firstParam) return '';

        const index = firstParam.dataIndex;
        const record = data[index];

        if (!record) {
          return `<div class="p-2 font-sans text-xs text-muted-foreground">No data available</div>`;
        }

        return `
          <div class="p-2 font-sans">
            <p class="text-xs text-muted-foreground">${timestamps[index]}</p>
            <p class="text-sm font-bold">Effectiveness: ${record.effectiveness}%</p>
            <p class="text-xs ${record.state === 'ASLEEP' ? 'text-blue-400' : 'text-amber-400'}">State: ${record.state}</p>
            ${record.sleepInertiaActive ? '<p class="text-xs text-red-400 font-semibold">⚠️ Sleep Inertia Active</p>' : ''}
          </div>
        `;
      }
    },
    grid: { left: '4%', right: '4%', top: '10%', bottom: '10%', containLabel: true },
    xAxis: {
      type: 'category',
      data: timestamps,
      boundaryGap: false,
      axisLabel: { color: '#888', fontSize: 11 }
    },
    yAxis: {
      type: 'value',
      min: 50,
      max: 100,
      splitLine: { lineStyle: { color: '#222' } },
      axisLabel: { formatter: '{value}%', color: '#888' }
    },
    visualMap: {
      show: false,
      pieces: [
        { gt: 0, lte: 70, color: '#ef4444' },
        { gt: 70, lte: 100, color: '#10b981' }
      ]
    },
    series: [
      {
        name: 'Task Effectiveness',
        type: 'line',
        data: scores,
        showSymbol: false,
        lineStyle: { width: 3 },
        markLine: {
          symbol: ['none', 'none'],
          label: { position: 'insideEnd', formatter: 'Critical Floor (70%)', color: '#ef4444', fontWeight: 'bold' },
          lineStyle: { type: 'dashed', color: '#ef4444', width: 1.5 },
          data: [{ yAxis: 70 }]
        }
      }
    ]
  };
});
</script>

<template>
  <div class="w-full bg-slate-950/40 border border-slate-800 rounded-xl p-6 shadow-inner">
    <div class="flex items-center justify-between mb-4">
      <div>
        <h3 class="text-lg font-semibold tracking-tight text-slate-100">Biomathematical Fatigue Projection</h3>
        <p class="text-xs text-slate-400">Continuous 1-minute SAFTE effectiveness tracking matrix</p>
      </div>
      <div class="flex gap-4 text-xs">
        <span class="flex items-center gap-1.5 text-emerald-400 font-medium">
          <span class="h-2 w-2 rounded-full bg-emerald-400"></span> Nominal
        </span>
        <span class="flex items-center gap-1.5 text-red-400 font-medium">
          <span class="h-2 w-2 rounded-full bg-red-400 animate-pulse"></span> &lt; 70% Floor Violation
        </span>
      </div>
    </div>
    <div class="h-[350px] w-full">
      <VChart :option="chartOptions" class="w-full h-full" autocat-resize />
    </div>
  </div>
</template>
