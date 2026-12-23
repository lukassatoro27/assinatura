<script setup lang="ts">
import { artigos, brl, frequencia, type Item } from "../catalogo";
import Flor from "./Flor.vue";
import Foto from "./Foto.vue";
import Beneficios from "./Beneficios.vue";
import Marca from "./Marca.vue";
defineProps<{ planos: Item[] }>();
const emit = defineEmits<{ abrir: [aba: string] }>();
const abrir = (aba: string) => emit("abrir", aba);
</script>
<template>
  <main>
    <section class="hero">
      <img
        fetchpriority="high"
        :src="'./assets/clube.webp'"
        alt="Caixa floral do Clube aberta ao lado de um arranjo de lírios e alstroemérias cor-de-rosa"
        width="2098"
        height="749"
      />
      <div class="chamada">
        <div class="ornamento"><Flor /></div>
        <h1>Flores em casa<br />transformam<br class="desktop" />&#32;a rotina.</h1>
        <p>
          Arranjos frescos, aromas, cuidados<br class="desktop" />&#32;e inspirações para uma vida<br
            class="desktop"
          />&#32;mais leve e acolhedora.
        </p>
        <button class="botao" @click="abrir('sobre')">Conheça o clube</button>
      </div>
    </section>
    <Beneficios />
    <section class="loja" id="loja">
      <img
        :src="'./assets/loja.webp'"
        alt="Difusor com varetas, spray e vela da Loja do Clube"
        width="1859"
        height="846"
      />
      <div>
        <small>Loja do Clube</small>
        <h2>A mesma sensação<br />de flores, todos os dias.</h2>
        <p>
          Aromas, velas e presentes exclusivos<br class="desktop" />&#32;para prolongar a experiência do
          Clube na sua casa.
        </p>
        <button class="botao linha" @click="abrir('loja')">Visitar a loja</button>
        <Foto id="galho" />
      </div>
    </section>
    <section class="planos" id="assinaturas">
      <Foto id="arabesco" /><Foto id="arabesco" />
      <h2 class="ornamento">Escolha a sua experiência</h2>
      <div class="escolhas">
        <button v-for="i in planos" :key="i.slug" @click="abrir(i.slug)">
          <Foto :id="i.slug" />
          <strong>{{ i.nome }}</strong>
          <em>{{ frequencia(i) }}</em>
          <span v-if="i.preco_centavos != null">{{ brl(i.preco_centavos) }} / mês</span>
        </button>
      </div>
      <button v-if="planos.length" class="botao" @click="abrir('planos')">Conheça os planos</button>
      <p v-else>Os planos estão temporariamente indisponíveis.</p>
    </section>
    <section class="convite-clube" id="concierge">
      <Foto id="convite" />
      <div>
        <h2>Concierge Afetivo</h2>
        <em>A gente lembra por você.</em>
        <p>Cadastre datas especiais e planeje presentes com flores e carinho, na data certa.</p>
      </div>
      <button class="botao linha" @click="abrir('concierge')">Conhecer o concierge</button
      ><Foto id="ramo" />
    </section>
    <section class="diario" id="diario">
      <h2 class="ornamento"><Flor />Nosso Diário Floral<Flor /></h2>
      <p>Dicas, cuidados e inspirações para viver cercado de flores.</p>
      <div>
        <button v-for="a in artigos" :key="a.slug" @click="abrir(a.slug)">
          <Foto :id="a.slug" /><span>{{ a.titulo }}<b>Ler mais</b></span>
        </button>
      </div>
    </section>
  </main>
  <footer>
    <a href="#inicio"><Marca /></a>
    <nav aria-label="Rodapé">
      <button @click="abrir('sobre')">Sobre o Clube</button>
      <button @click="abrir('planos')">Assinaturas</button>
      <button @click="abrir('loja')">Loja do Clube</button>
      <button @click="abrir('concierge')">Concierge Afetivo</button>
      <a href="#diario">Nosso Diário Floral</a>
    </nav>
    <div>
      <img :src="'./assets/selo.webp'" alt="" width="909" height="907" />Uma submarca da<br />Shopping de
      Flores
    </div>
  </footer>
</template>
