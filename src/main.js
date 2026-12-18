import { createApp } from 'vue'
import { createPinia } from 'pinia'
import Icon from './components/Icon.vue'
import Banner from './components/Banner.vue'
import App from './App.vue'
import './style.css'
createApp(App).component('Icon', Icon).component('Banner', Banner).use(createPinia()).mount('#app')
