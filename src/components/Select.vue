<script setup>
import { ref, computed } from 'vue'
const props = defineProps({ modelValue: [String, Number], options: Array }) // options: [{ value, label }]
const emit = defineEmits(['update:modelValue'])
const open = ref(false)
const cur = computed(() => props.options.find(o => o.value === props.modelValue))
const pick = v => { emit('update:modelValue', v); open.value = false }
</script>
<template>
  <div class="sel" :class="{ open }">
    <button type="button" class="sel-btn" @click="open = !open"><span class="sel-l"><GI v-if="cur && cur.icon" :n="cur.icon" :s="22" :fb="cur.fb" />{{ cur ? cur.label : '—' }}</span><i class="chev"></i></button>
    <div v-if="open" class="sel-list">
      <button v-for="o in options" :key="o.value" type="button" class="sel-opt" :class="{ on: o.value === modelValue }" @click="pick(o.value)"><GI v-if="o.icon" :n="o.icon" :s="22" :fb="o.fb" />{{ o.label }}</button>
    </div>
  </div>
</template>
