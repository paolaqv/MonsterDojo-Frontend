<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import logo from '@/assets/images/logo.png'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const userName = computed(() => authStore.user?.nombre || '')

const handleLogout = async () => {
  await authStore.clearSession()
  router.push('/login')
}
</script>

<template>
  <div class="no-role-page">
    <div class="no-role-card">
      <img :src="logo" alt="Monster Dojo" class="no-role-logo" />

      <h1 class="no-role-title">No tienes un rol asignado</h1>

      <p class="no-role-text">
        <template v-if="userName">Hola {{ userName }}, tu</template>
        <template v-else>Tu</template>
        cuenta se creó correctamente, pero aún no tiene un rol con permisos
        asignado.
      </p>

      <p class="no-role-text">
        Por seguridad, no puedes acceder a ninguna sección del sistema hasta que
        un administrador te asigne un rol. Por favor, contacta al administrador.
      </p>

      <button type="button" class="no-role-button" @click="handleLogout">
        Cerrar sesión
      </button>
    </div>
  </div>
</template>

<style scoped>
.no-role-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #192847;
  padding: 24px;
}

.no-role-card {
  width: 100%;
  max-width: 460px;
  background: #ffffff;
  border-radius: 16px;
  padding: 40px 32px;
  text-align: center;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.25);
}

.no-role-logo {
  width: 96px;
  height: 96px;
  object-fit: contain;
  margin-bottom: 16px;
}

.no-role-title {
  color: #192847;
  font-size: 1.5rem;
  font-weight: 700;
  margin-bottom: 16px;
}

.no-role-text {
  color: #374151;
  font-size: 1rem;
  line-height: 1.5;
  margin-bottom: 16px;
}

.no-role-button {
  margin-top: 8px;
  background: #192847;
  color: #ffffff;
  border: none;
  border-radius: 10px;
  padding: 12px 28px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s ease;
}

.no-role-button:hover {
  background: #24386b;
}
</style>
