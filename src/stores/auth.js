import { defineStore } from 'pinia'
import api from '@/services/api'
import { getCurrentUser } from '@/services/users.service'

const getStoredUserSafely = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null')
  } catch {
    return null
  }
}

const toStoredUser = (user = {}) => ({
  id_usuario: user.id_usuario,
  nombre: user.nombre,
  rol_id_rol: user.rol_id_rol || user.rol || '',
  permisos: Array.isArray(user.permisos) ? user.permisos : [],
})

const toRuntimeUser = (user = {}) => ({
  ...toStoredUser(user),
})

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: getStoredUserSafely(),
    refreshIntervalId: null,
  }),

  getters: {
    isAuthenticated: (state) => !!state.user && !!localStorage.getItem('token'),
    permissions: (state) => state.user?.permisos || [],
    role: (state) => state.user?.rol_id_rol || state.user?.rol || '',
  },

  actions: {
    setUser(user) {
      this.user = toRuntimeUser(user)
      localStorage.setItem('user', JSON.stringify(toStoredUser(user)))
    },

    setSession({ access_token, user }) {
      if (access_token) {
        localStorage.setItem('token', access_token)
      }

      if (user) {
        this.setUser(user)
      }
    },

    async clearSession() {
      /*
       * Notifica al backend para registrar CIERRE_SESION antes de borrar
       * el token. Si la red falla o el token está vencido, se procede
       * con el limpiado local de todas formas.
       */
      try {
        if (localStorage.getItem('token')) {
          await api.post('/auth/logout')
        }
      } catch (e) {
        // No interrumpir el cierre de sesión si el backend no responde.
      }

      this.user = null
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      sessionStorage.removeItem('reset_correo')
      sessionStorage.removeItem('reset_codigo')
      sessionStorage.removeItem('reset_codigo_debug')
      sessionStorage.removeItem('password_change_correo')
      sessionStorage.removeItem('password_policy_cache')
      this.stopAutoRefresh()
    },

    async refreshCurrentUser() {
      const token = localStorage.getItem('token')
      if (!token) {
        this.user = null
        return null
      }

      const user = await getCurrentUser()
      this.setUser(user)
      return user
    },

    hasPermission(permission) {
      return this.permissions.includes(permission)
    },

    hasAnyPermission(permissionList = []) {
      return permissionList.some((permission) => this.permissions.includes(permission))
    },

    hasRole(roleName) {
      return this.role === roleName
    },

    getDefaultRouteByRole() {
      switch (this.role) {
        case 'cliente':
          return '/inicio_usuario'
        case 'encargadoLocal':
          return '/adminpanel'
        case 'encargadoSeguridad':
          return '/panel-seguridad'
        case 'mesero':
          return '/panel-mesero'
        default:
          break
      }
      if (this.hasPermission('ver_productos')) {
    return '/food_panel'
  }

  if (this.hasPermission('ver_juegos')) {
    return '/game_panel'
  }

  if (this.hasPermission('ver_mesas')) {
    return '/registro_mesa'
  }

  if (this.hasPermission('ver_reservas_detalle')) {
    return '/reservas_panel'
  }

  if (this.hasPermission('ver_pedidos_detalle')) {
    return '/pedidos_panel'
  }

  if (this.hasPermission('ver_usuarios')) {
    return '/userspanel'
  }

  if (this.hasPermission('ver_politica_contrasenas')) {
    return '/politicas-contrasena'
  }

  if (this.hasPermission('ver_auditoria')) {
    return '/auditoria'
  }

  // Usuario autenticado pero sin rol/permisos: pantalla informativa.
  // Si no hay sesión, se envía al login.
  return localStorage.getItem('token') ? '/sin-acceso' : '/login'

    },

    startAutoRefresh(intervalMs = 5 * 60 * 1000) {
      if (this.refreshIntervalId) return

      this.refreshIntervalId = window.setInterval(async () => {
        try {
          if (localStorage.getItem('token')) {
            await this.refreshCurrentUser()
          }
        } catch (error) {
          console.error('No se pudo refrescar el usuario actual:', error)
        }
      }, intervalMs)
    },

    stopAutoRefresh() {
      if (this.refreshIntervalId) {
        clearInterval(this.refreshIntervalId)
        this.refreshIntervalId = null
      }
    },
  },
})
