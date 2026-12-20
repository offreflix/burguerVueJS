<template>
  <section class="rating" aria-labelledby="rating-title">
    <h2 id="rating-title">Avalie seu pedido</h2>
    <p v-if="rating" role="status" class="done">
      Obrigado pela avaliação! Você deu {{ rating.stars }} de 5.
      <span v-if="rating.comment">“{{ rating.comment }}”</span>
    </p>
    <form v-else @submit.prevent="submit">
      <fieldset class="stars">
        <legend>Nota</legend>
        <label v-for="n in 5" :key="n" :class="{ on: n <= stars }">
          <input v-model.number="stars" type="radio" name="stars" :value="n" class="sr" />
          <span aria-hidden="true">★</span>
          <span class="sr">{{ n }} {{ n === 1 ? 'estrela' : 'estrelas' }}</span>
        </label>
      </fieldset>
      <UiField v-slot="{ id }" label="Comentário (opcional)">
        <textarea :id="id" v-model="comment" class="control" rows="3" maxlength="500" />
      </UiField>
      <p v-if="error" role="alert" class="err">{{ error }}</p>
      <UiButton type="submit" :loading="saving" :disabled="stars < 1">Enviar avaliação</UiButton>
    </form>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { UiButton, UiField } from '@/components/ui'
import { errorMessage } from '@/utils/errors'
import type { OrderRating } from '../domain'
import { ratingService } from '../service'

const props = defineProps<{ tenantId: string; orderId: string }>()
const rating = ref<OrderRating | null>(null)
const stars = ref(0)
const comment = ref('')
const saving = ref(false)
const error = ref('')

onMounted(async () => {
  rating.value = await ratingService.get(props.tenantId, props.orderId)
})

async function submit() {
  saving.value = true
  error.value = ''
  try {
    rating.value = await ratingService.rate(
      props.tenantId,
      props.orderId,
      stars.value,
      comment.value,
    )
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.rating {
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 1rem;
  background: var(--card);
}
.stars {
  border: 0;
  padding: 0;
  display: flex;
  gap: 0.25rem;
  margin: 0 0 0.75rem;
}
legend {
  font-size: 0.875rem;
  margin-bottom: 0.25rem;
}
.stars label {
  font-size: 1.75rem;
  cursor: pointer;
  color: var(--muted-foreground);
  position: relative;
}
.stars label.on {
  color: var(--warning);
}
.stars label:focus-within {
  outline: 2px solid var(--ring);
  border-radius: 4px;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
.control {
  width: 100%;
}
.err {
  color: var(--destructive);
}
</style>
