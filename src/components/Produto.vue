<script setup lang="ts">
import { Heart } from "@lucide/vue";
import { frequencia, brl, type Item } from "../catalogo";
import Foto from "./Foto.vue";
defineProps<{ item: Item; salvo: boolean; atual?: Item }>();
defineEmits<{ favoritar: [slug: string]; abrir: [slug: string]; escolher: [item: Item] }>();
</script>
<template>
  <article class="card">
    <button
      class="icone coracao"
      :aria-pressed="salvo"
      :aria-label="(salvo ? 'Remover dos favoritos, ' : 'Favoritar ') + item.nome"
      @click="$emit('favoritar', item.slug)"
    >
      <Heart :fill="salvo ? 'currentColor' : 'none'" />
    </button>
    <button class="miniatura" @click="$emit('abrir', item.slug)">
      <span class="quadro"><Foto :id="item.slug" /></span><strong>{{ item.nome }}</strong>
    </button>
    <b v-if="item.arranjos_mes">{{ frequencia(item) }}</b>
    <p>{{ item.descricao }}</p>
    <span class="preco"
      >{{ brl(item.preco_centavos)
      }}{{ item.arranjos_mes && item.preco_centavos != null ? " / mês" : "" }}</span
    >
    <button class="botao" @click="$emit('escolher', item)">
      {{
        item.arranjos_mes
          ? atual && atual.slug !== item.slug
            ? "Trocar plano"
            : "Escolher plano"
          : "Adicionar à sacola"
      }}
    </button>
  </article>
</template>
