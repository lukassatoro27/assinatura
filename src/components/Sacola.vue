<script setup lang="ts">
import { ShoppingBag, Trash2, Minus, Plus } from "@lucide/vue";
import Foto from "./Foto.vue";
import { brl, frequencia, type Item } from "../catalogo";
defineProps<{
  atual?: Item;
  avulsos: { produto: Item; quantidade: number }[];
  total: number | null;
}>();
defineEmits<{ abrir: [aba: string]; mudar: [slug: string, qtd: number]; retirar: [] }>();
</script>
<template>
  <div v-if="!atual && !avulsos.length" class="vazio">
    <ShoppingBag />
    <h3>Sua sacola está vazia</h3>
    <button class="botao" @click="$emit('abrir', 'planos')">Escolher um plano</button>
    <button class="link" @click="$emit('abrir', 'loja')">Visitar a loja</button>
  </div>
  <template v-else>
    <div class="itens">
      <div v-if="atual">
        <Foto :id="atual.slug" />
        <div>
          <strong>{{ atual.nome }}</strong><span>{{ frequencia(atual) }}</span>
          <span v-if="atual.preco_centavos != null">{{ brl(atual.preco_centavos) }} / mês</span>
          <button class="link" @click="$emit('abrir', 'planos')">Trocar plano</button>
        </div>
        <button class="icone" aria-label="Remover plano" @click="$emit('retirar')"><Trash2 /></button>
      </div>
      <div v-for="{ produto: p, quantidade: q } of avulsos" :key="p.slug">
        <Foto :id="p.slug" />
        <div>
          <strong>{{ p.nome }}</strong><span
            >{{ brl(p.preco_centavos) }}{{ p.preco_centavos != null ? " / un." : "" }}</span
          >
          <div class="qtd">
            <button
              :disabled="q === 1"
              :aria-label="'Diminuir quantidade de ' + p.nome"
              @click="$emit('mudar', p.slug, q - 1)"
            >
              <Minus />
            </button>
            <span>{{ q }}</span>
            <button
              :disabled="q >= 99"
              :aria-label="'Aumentar quantidade de ' + p.nome"
              @click="$emit('mudar', p.slug, q + 1)"
            >
              <Plus />
            </button>
          </div>
        </div>
        <button class="icone" :aria-label="'Remover ' + p.nome" @click="$emit('mudar', p.slug, 0)">
          <Trash2 />
        </button>
      </div>
    </div>
    <div class="botoes">
      <button class="link" v-if="!atual" @click="$emit('abrir', 'planos')">Incluir assinatura</button>
      <button class="link" @click="$emit('abrir', 'loja')">Ver mais produtos</button>
    </div>
    <p class="aviso">
      {{ total !== null ? "Subtotal sem frete · " + brl(total) + ". " : "" }}A equipe confirma valores,
      disponibilidade e entrega antes da contratação. Nenhum pagamento será feito agora.
    </p>
    <button class="botao cheio" @click="$emit('abrir', 'checkout')">Solicitar orçamento</button>
  </template>
</template>
