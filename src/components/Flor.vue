<template>
  <svg aria-hidden="true" class="flor" viewBox="0 0 32 32" fill="currentColor">
    <path
      v-for="angulo in [0, 90, 180, 270]"
      :key="angulo"
      :transform="'rotate(' + angulo + ' 16 16)'"
      d="M16 13.8 C7.8 9.2 11.4 4.9 16 1 Q25.9 8.2 16 13.8Z"
    />
    <circle cx="16" cy="16" r="2" />
  </svg>
</template>
