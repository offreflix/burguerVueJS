<template>
  <section class="hero">
    <div class="dot-grid" aria-hidden="true"></div>
    <div class="heroText enter">
      <span class="eyebrow">{{ APP_TAGLINE }}</span>
      <h1>{{ APP_NAME }}</h1>
      <p>
        Escolha o pão, a carne e os opcionais e acompanhe cada pedido da cozinha até a entrega, tudo
        em um só lugar.
      </p>
      <div class="actions">
        <a href="#montar" class="btn btn-lg" @click.prevent="scrollToBuilder">Montar meu burger</a>
        <router-link to="/requests" class="btn btn-lg ghost">Ver pedidos</router-link>
      </div>
    </div>
    <div class="heroImage card enter">
      <picture>
        <source :srcset="BURGER_WEBP" type="image/webp" />
        <img
          :src="BURGER_JPG"
          alt="Hambúrguer artesanal"
          width="800"
          height="600"
          fetchpriority="high"
          decoding="async"
        />
      </picture>
      <div class="card-accent" aria-hidden="true"></div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { APP_NAME, APP_TAGLINE, BURGER_JPG, BURGER_WEBP } from '@/config'

function scrollToBuilder() {
  const el = document.getElementById('montar')
  if (!el) return
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}
</script>

<style scoped>
.hero {
  position: relative;
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  align-items: center;
  gap: 3rem;
  max-width: 72rem;
  margin: 0 auto;
  padding: 4rem 1.5rem 2rem;
}

.heroText {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1rem;
}

.heroText h1 {
  margin: 0;
  text-align: left;
  font-size: clamp(2.25rem, 1.4rem + 3.4vw, 3.75rem);
  line-height: 1.05;
  font-weight: 600;
  color: inherit;
}

.heroText p {
  max-width: 32rem;
  color: var(--muted-foreground);
  line-height: 1.6;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.5rem;
}

.btn.ghost {
  background: transparent;
  color: var(--foreground);
  border-color: var(--border);
}

.btn.ghost:hover {
  background: var(--muted);
}

.heroImage {
  aspect-ratio: 4 / 3;
}

.heroImage picture {
  display: block;
  width: 100%;
  height: 100%;
}

.heroImage img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 40%;
  display: block;
}

@media (max-width: 800px) {
  .hero {
    grid-template-columns: 1fr;
    gap: 2rem;
    padding-top: 2.5rem;
  }
}
</style>
