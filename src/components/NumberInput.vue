<script setup>
const props = defineProps({ modelValue: Number, min: { type: Number, default: 1 }, max: { type: Number, default: 1e9 }, step: { type: Number, default: 1 } })
const emit = defineEmits(['update:modelValue'])
const set = v => emit('update:modelValue', Math.min(props.max, Math.max(props.min, Math.round(+v || props.min))))
</script>
<template>
  <div class="num">
    <button type="button" class="num-b" :disabled="modelValue <= min" @click="set(modelValue - step)">−</button>
    <input :value="modelValue" type="number" inputmode="numeric" @change="set($event.target.value)">
    <button type="button" class="num-b" :disabled="modelValue >= max" @click="set(modelValue + step)">+</button>
  </div>
</template>
