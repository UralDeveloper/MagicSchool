<script setup>
defineProps({ title: String, sub: String, icon: String })
</script>
<template>
  <div class="banner"><Icon v-if="icon" :name="icon" :size="34" /><div><div class="bt">{{ title }}</div><div v-if="sub" class="bs">{{ sub }}</div></div></div>
</template>
