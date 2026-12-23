<script setup lang="ts">
import { computed } from "vue";
const props = defineProps<{ id: string }>();
const recortes: Record<string, number[]> = {
  lirio: [194, 910, 139, 112],
  tulipa: [442, 910, 138, 112],
  orquidea: [690, 910, 137, 112],
  convite: [59, 1152, 221, 126],
  agua: [46, 1361, 168, 102],
  estacao: [365, 1361, 141, 102],
  arranjo: [682, 1361, 158, 102],
  galho: [899, 645, 108, 146],
  arabesco: [0, 885, 108, 203],
  ramo: [855, 1141, 125, 76],
  difusor: [704, 28, 335, 785],
  spray: [1063, 55, 304, 754],
  vela: [1385, 319, 334, 495],
};
// As ilustrações preservam os recortes da arte original enviada pelo Clube.
const estilo = computed(() => {
  const [x, y, w, h] = recortes[props.id] ?? recortes.lirio;
  const loja = ["difusor", "spray", "vela"].includes(props.id);
  const [largura, altura] = loja ? [1859, 846] : [1024, 1536];
  return {
    aspectRatio: w + " / " + h,
    backgroundSize: (100 * largura) / w + "% " + (100 * altura) / h + "%",
    backgroundPosition: (100 * x) / (largura - w) + "% " + (100 * y) / (altura - h) + "%",
    backgroundImage: loja ? "url(./assets/loja.webp)" : "url(./assets/colecao.webp)",
  };
});
</script>
<template><span aria-hidden="true" class="foto" :class="id" :style="estilo" /></template>
