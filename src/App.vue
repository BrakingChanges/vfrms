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
            <RouterLink to="/" class="text-slate-400 hover:text-white transition-colors px-2 py-1 rounded"
              active-class="text-emerald-400 font-semibold">
              Dashboard
            </RouterLink>
            <a href="https://github.com/BrakingChanges/vfrms" target="_blank" rel="noreferrer noopener"
              class="flex items-center gap-2 text-slate-400 hover:text-white transition-colors px-2 py-1 rounded">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="h-4 w-4">
                <path
                  d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.263.82-.583 0-.288-.01-1.05-.015-2.06-3.338.725-4.042-1.61-4.042-1.61-.546-1.385-1.333-1.755-1.333-1.755-1.09-.745.083-.73.083-.73 1.205.085 1.84 1.24 1.84 1.24 1.07 1.835 2.806 1.305 3.49.998.108-.775.42-1.305.763-1.605-2.665-.303-5.467-1.332-5.467-5.93 0-1.31.47-2.385 1.236-3.225-.124-.303-.536-1.523.117-3.176 0 0 1.008-.322 3.3 1.23A11.5 11.5 0 0 1 12 5.8c1.02.004 2.045.137 3.003.402 2.29-1.553 3.297-1.23 3.297-1.23.655 1.653.243 2.873.12 3.176.77.84 1.235 1.915 1.235 3.225 0 4.61-2.807 5.625-5.48 5.92.43.37.823 1.1.823 2.22 0 1.605-.015 2.9-.015 3.293 0 .322.218.7.825.58C20.565 21.795 24 17.297 24 12c0-6.63-5.37-12-12-12z" />
              </svg>
              GitHub
            </a>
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

    <footer class="border-t border-slate-800 bg-slate-950/60 backdrop-blur-sm">
      <div class="max-w-7xl mx-auto px-6 h-12 flex items-center justify-center text-[11px] text-slate-500">
        © 2026 Aiden Omondi
      </div>
    </footer>
  </div>
</template>

<style>
/* Reset default margins or body paddings added by the boilerplate.
  Using global scoping to keep things perfectly uniform.
*/
body,
html {
  margin: 0;
  padding: 0;
  background-color: #0f172a;
  /* matches slate-900 */
}
</style>
