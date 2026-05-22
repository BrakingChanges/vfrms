<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <div class="min-h-screen bg-slate-900 text-slate-100 antialiased flex flex-col">
    <header class="border-b border-slate-800 bg-slate-950/60 backdrop-blur-sm sticky top-0 z-50">
      <div class="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
        <div class="flex items-center gap-6">
          <span class="text-sm font-bold tracking-wider text-white uppercase bg-slate-800 px-2.5 py-1 rounded">
            FRMS
          </span>
          <nav class="flex items-center gap-4 text-xs font-medium">
            <RouterLink 
              to="/" 
              class="text-slate-400 hover:text-white transition-colors px-2 py-1 rounded"
              active-class="text-emerald-400 font-semibold"
            >
              Dashboard
            </RouterLink>
          </nav>
        </div>
        <div class="text-[10px] text-slate-500 font-mono tracking-tight">
          System Status: Operational
        </div>
      </div>
    </header>

    <main class="flex-1 w-full">
      <RouterView />
    </main>
  </div>
</template>

<style>
/* Reset default margins or body paddings added by the boilerplate.
  Using global scoping to keep things perfectly uniform.
*/
body, html {
  margin: 0;
  padding: 0;
  background-color: #0f172a; /* matches slate-900 */
}
</style>