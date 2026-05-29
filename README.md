![Banner Imange](frontbanner.png)

# VFRMS

A Fatigue Risk management system which allows for accurate effectiveness monitoring throughout the duty, together with various advisories, using the PSWM ans SAFTE models.

## Features
- The ability to define rest periods
- Duty with in-flight rest capability
- Minute-by-minute chart with SAFTE task effectiveness score
- Predictive sleep-wake-model risk categories

## Inner Workings

### SAFTE
The SAFTE model models a sleep reservoir with 2880 units (enough for 4 days of continous wakefulness) as a baseline amount. Every minute awake sleep units are depleted.

Based on the circadian rhythm, sleep propensity and sleep intensity values are updated.

Sleep intensity is also updated by the level of sleep units in the sleep reservoir.

When asleep, the sleep units are increased based on the sleep intensity and propensity.

### PSWM
The model is the one suggested at [GM5 CS FTL.1.205 - EASA Rules for Air Operations](https://www.easa.europa.eu/en/easy-access-rules/4e4220/ERULES-1963177438-22313)

## Contributing
This project is open to all contributions to improve the project.

## Built With
- [Vite](https://vite.dev)
- [Vue](https://vuejs.org)
- [TailwindCSS](https://tailwindcss.com)