<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from "vue";
import { Heart, UserRound, Menu, ShoppingBag, ChevronDown, Search } from "@lucide/vue";
import Foto from "./Foto.vue";
import Marca from "./Marca.vue";
import type { Item } from "../catalogo";
defineProps<{ planos: Item[]; quantidade: number; favoritos: number }>();
const emit = defineEmits<{ abrir: [aba: string] }>();
const dropdown = ref(false);
const menu = ref<HTMLElement>();
function abrir(aba: string) {
  dropdown.value = false;
  emit("abrir", aba);
}
function fecharMenu(e: Event) {
  if (!menu.value?.contains(e.target as Node)) dropdown.value = false;
}
onMounted(() => {
  document.addEventListener("click", fecharMenu);
  document.addEventListener("focusin", fecharMenu);
});
onBeforeUnmount(() => {
  document.removeEventListener("click", fecharMenu);
  document.removeEventListener("focusin", fecharMenu);
});
</script>
<template>
  <header id="inicio">
    <div class="topo">
      <em>Uma experiência Shopping de Flores</em>
      <div>
        <button @click="abrir('favoritos')">
          <Heart /><span>Favoritos{{ favoritos ? " (" + favoritos + ")" : "" }}</span>
        </button>
        <button @click="abrir('conta')"><UserRound /><span>Minha Conta</span></button>
      </div>
    </div>
    <div class="cabecalho">
      <button class="abrir-menu icone" aria-label="Abrir menu" @click="abrir('menu')"><Menu /></button>
      <a class="brasao" href="#inicio" aria-label="Página inicial"
        ><img
          :src="'./assets/brasao.webp'"
          alt="O Clube das Flores, Flores para viver"
          width="992"
          height="1006"
      /></a>
      <a class="nome" href="#inicio"><Marca /></a>
      <div class="acoes">
        <button class="icone" aria-label="Buscar" @click="abrir('busca')"><Search /></button>
        <button
          class="icone bag"
          :aria-label="'Sacola, ' + quantidade + (quantidade === 1 ? ' item' : ' itens')"
          @click="abrir('sacola')"
        >
          <ShoppingBag /><small>{{ quantidade }}</small>
        </button>
        <button class="botao linha" @click="abrir('planos')">Assine agora</button>
      </div>
      <nav aria-label="Principal">
        <div class="menu-planos" ref="menu" @keydown.esc="dropdown = false">
          <button :aria-expanded="dropdown" aria-controls="opcoes-planos" @click="dropdown = !dropdown">
            Assinaturas <ChevronDown :size="16" />
          </button>
          <div id="opcoes-planos" v-if="dropdown">
            <button v-for="p in planos" :key="p.slug" @click="abrir(p.slug)">
              <Foto :id="p.slug" />{{ p.nome }}
            </button>
            <button @click="abrir('planos')">Comparar planos</button>
          </div>
        </div>
        <button @click="abrir('loja')">Loja do Clube</button>
        <button @click="abrir('concierge')">Concierge Afetivo</button>
        <button @click="abrir('cuidados')">Cuide das suas Flores</button>
        <a href="#diario" @click="dropdown = false">Nosso Diário Floral</a>
      </nav>
    </div>
  </header>
</template>
