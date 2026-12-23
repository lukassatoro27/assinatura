<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { X } from "@lucide/vue";
defineProps<{ titulo: string; ampla?: boolean }>();
defineEmits<{ fechar: [] }>();
const dialogo = ref<HTMLDialogElement>();
let overflow = "";
onMounted(() => {
  overflow = document.body.style.overflow;
  dialogo.value?.showModal();
  document.body.style.overflow = "hidden";
  dialogo.value?.querySelector<HTMLElement>("[autofocus]")?.focus();
});
onBeforeUnmount(() => {
  dialogo.value?.close();
  document.body.style.overflow = overflow;
});
</script>
<template>
  <dialog
    ref="dialogo"
    :class="{ ampla }"
    aria-labelledby="titulo-janela"
    @cancel.prevent="$emit('fechar')"
    @click.self="$emit('fechar')"
  >
    <div class="janela">
      <div class="cab-modal">
        <h2 id="titulo-janela">{{ titulo }}</h2>
        <button aria-label="Fechar" class="icone" @click="$emit('fechar')"><X /></button>
      </div>
      <div class="conteudo"><slot /></div>
    </div>
  </dialog>
</template>
