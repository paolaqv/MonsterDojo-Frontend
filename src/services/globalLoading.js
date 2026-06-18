import { h } from 'vue'

let loadingService = null
let loaderInstance = null
let pendingRequests = 0
let visibleSince = 0
let hideTimeout = null

const MINIMUM_VISIBLE_TIME = 250

export const configureGlobalLoading = (service) => {
  loadingService = service
}

export const startGlobalLoading = () => {
  pendingRequests += 1

  if (hideTimeout) {
    clearTimeout(hideTimeout)
    hideTimeout = null
  }

  if (!loadingService || loaderInstance) {
    return
  }

  visibleSince = Date.now()

  loaderInstance = loadingService.show(
    {
      isFullPage: true,
      canCancel: false,
      lockScroll: true,

      // Diseños disponibles: 'spinner', 'dots' o 'bars'
      loader: 'dots',

      color: '#864a06',
      backgroundColor: '#ffffff',
      opacity: 0.86,
      width: 72,
      height: 72,
      zIndex: 20000,
    },
    {
      // El slot debe ser una FUNCIÓN que devuelve el VNode (slot function),
      // no el VNode directo; así se evita el warning de Vue/VueLoading.
      after: () =>
        h('div', { class: 'global-loading-message' }, [
          h(
            'p',
            { class: 'global-loading-title' },
            'Verificando permisos y cargando datos'
          ),
          h(
            'p',
            { class: 'global-loading-description' },
            'Estamos preparando la información solicitada...'
          ),
        ]),
    }
  )
}

export const stopGlobalLoading = () => {
  if (pendingRequests > 0) {
    pendingRequests -= 1
  }

  if (pendingRequests > 0 || !loaderInstance) {
    return
  }

  const elapsedTime = Date.now() - visibleSince
  const remainingTime = Math.max(
    MINIMUM_VISIBLE_TIME - elapsedTime,
    0
  )

  hideTimeout = setTimeout(() => {
    if (pendingRequests === 0 && loaderInstance) {
      loaderInstance.hide()
      loaderInstance = null
      visibleSince = 0
      hideTimeout = null
    }
  }, remainingTime)
}

// Oculta el overlay de inmediato (sin esperar el tiempo mínimo) SOLO cuando ya
// no hay peticiones pendientes. Se usa antes de mostrar un modal de resultado
// para que la animación de carga no quede solapada encima del modal.
export const flushGlobalLoading = () => {
  if (pendingRequests > 0) {
    return
  }

  if (hideTimeout) {
    clearTimeout(hideTimeout)
    hideTimeout = null
  }

  if (loaderInstance) {
    loaderInstance.hide()
    loaderInstance = null
    visibleSince = 0
  }
}

export const resetGlobalLoading = () => {
  pendingRequests = 0

  if (hideTimeout) {
    clearTimeout(hideTimeout)
    hideTimeout = null
  }

  if (loaderInstance) {
    loaderInstance.hide()
    loaderInstance = null
  }

  visibleSince = 0
}