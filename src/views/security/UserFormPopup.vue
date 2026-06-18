<script setup>
import { computed, reactive, ref, watch } from 'vue'
import {
  UserRound,
  Mail,
  Phone,
  ShieldCheck,
  KeyRound,
  X,
  CheckCircle2,
  Sparkles,
  BadgeInfo,
} from 'lucide-vue-next'
import {
  requestEmailVerification,
} from '@/services/auth.service'
const props = defineProps({
  show: {
    type: Boolean,
    default: false,
  },
  userData: {
    type: Object,
    default: () => null,
  },
  roles: {
    type: Array,
    default: () => [],
  },
  isEditing: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['close', 'save'])

const currentStep = reactive({ value: 0 })

const userForm = reactive({
  id: '',
  nombre: '',
  primer_apellido: '',
  segundo_apellido: '',
  correo: '',
  correo_contacto: '',
  codigo_verificacion: '',
  telefono: '',
  rol_id_rol: '',
  enviarCredenciales: true,
  acceso_expira: false,
  fecha_expiracion_acceso: '',
})

const verificationLoading = ref(false)
const verificationSent = ref(false)
const correoVerificado = ref(false)
const verificationMessage = ref('')
const verificationError = ref('')
const errors = reactive({
  nombre: '',
  primer_apellido: '',
  segundo_apellido: '',
  telefono: '',
  correo_contacto: '',
  codigo_verificacion: '',
  rol_id_rol: '',
  fecha_expiracion_acceso: '',
})

// Convierte una fecha del backend (TIMESTAMP UTC sin zona) al formato que
// necesita <input type="datetime-local"> (hora local "YYYY-MM-DDTHH:mm").
const toDatetimeLocalValue = (value) => {
  if (!value) return ''
  const raw = String(value)
  const hasTz = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(raw)
  const date = new Date(hasTz ? raw : `${raw}Z`)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
const sanitize = (value) =>
  (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()

const buildPreviewEmail = () => {
  const name = sanitize(userForm.nombre).split(' ')[0]
  const firstSurname = sanitize(userForm.primer_apellido).split(' ')[0]
  const secondSurname = sanitize(userForm.segundo_apellido).split(' ')[0]

  if (!name || !firstSurname) return ''

let email = `${name[0]}${firstSurname}@monsterdojo.com`

if (secondSurname) {
  email = `${name[0]}${firstSurname}${secondSurname[0]}@monsterdojo.com`
}

  return email
}

const generatedEmailPreview = computed(() => buildPreviewEmail())

const resetForm = () => {
  userForm.id = ''
  userForm.nombre = ''
  userForm.primer_apellido = ''
  userForm.segundo_apellido = ''
  userForm.correo = ''
  userForm.correo_contacto = ''
  userForm.codigo_verificacion = ''
  userForm.telefono = ''
  userForm.rol_id_rol = ''
  userForm.enviarCredenciales = true
  userForm.acceso_expira = false
  userForm.fecha_expiracion_acceso = ''

  verificationSent.value = false
  correoVerificado.value = false
  verificationMessage.value = ''
  verificationError.value = ''

  currentStep.value = 0
}

const applyUserData = () => {
  if (!props.userData) {
    resetForm()
    return
  }

  userForm.id = props.userData.id_usuario || ''
  userForm.nombre = props.userData.nombre || ''
  userForm.primer_apellido = props.userData.primer_apellido || ''
  userForm.segundo_apellido = props.userData.segundo_apellido || ''
  userForm.correo = props.userData.correo || ''
  userForm.correo_contacto = props.userData.correo_contacto || ''
  userForm.codigo_verificacion = ''
  userForm.telefono = props.userData.telefono ?? ''
  userForm.password = ''
  // 'sin_rol' es el rol mínimo por defecto (sin permisos); en el formulario se
  // representa como "Sin rol" (opción de valor vacío), no como una opción real.
  userForm.rol_id_rol =
    props.userData.rol_id_rol && props.userData.rol_id_rol !== 'sin_rol'
      ? props.userData.rol_id_rol
      : ''
  userForm.enviarCredenciales = true
  userForm.acceso_expira = props.userData.acceso_expira ?? false
  userForm.fecha_expiracion_acceso = toDatetimeLocalValue(props.userData.fecha_expiracion_acceso)
  currentStep.value = 0

  correoVerificado.value = props.isEditing
  verificationSent.value = false
  verificationMessage.value = ''
  verificationError.value = ''
}

watch(
  () => props.show,
  (value) => {
    if (value) applyUserData()
  }
)

watch(
  () => props.userData,
  () => {
    if (props.show) applyUserData()
  },
  { deep: true }
)

watch(
  () => userForm.correo_contacto,
  () => {
    if (!props.isEditing) {
      userForm.codigo_verificacion = ''
      verificationSent.value = false
      correoVerificado.value = false
      verificationMessage.value = ''
      verificationError.value = ''
    }
  }
)
const selectedRoleName = computed(() => {
  const role = props.roles.find((r) => r.id_rol === userForm.rol_id_rol)
  return role?.nombre || 'Sin rol'
})
const availableRoles = computed(() =>
  props.roles.filter((role) => role.activo === true && role.id_rol !== 'sin_rol')
)

const effectiveEmail = computed(() => {
  return props.isEditing ? userForm.correo || generatedEmailPreview.value : generatedEmailPreview.value
})

const canGoNext = computed(() => {
if (currentStep.value === 0) {
  const basicDataOk =
    userForm.nombre.trim() !== '' &&
    userForm.primer_apellido.trim() !== '' &&
    String(userForm.telefono).trim() !== ''

  if (props.isEditing) return basicDataOk

  return (
    basicDataOk &&
    userForm.segundo_apellido.trim() !== '' &&
    userForm.correo_contacto.trim() !== '' &&
    correoVerificado.value
  )
}

if (currentStep.value === 1) {
  // Rol opcional: el backend asigna un rol mínimo por defecto si no se elige.
  return true
}

  return true
})

const nextStep = () => {
  if (currentStep.value === 0 && !validateStepZero()) return
  if (currentStep.value === 1 && !validateStepOne()) return

  if (!canGoNext.value) return
  if (currentStep.value < 2) currentStep.value++
}

const prevStep = () => {
  if (currentStep.value > 0) currentStep.value--
}
const getErrorMessage = (error, fallback) =>
  error?.normalizedMessage ||
  error?.response?.data?.error?.message ||
  error?.response?.data?.detail ||
  fallback

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const nameRegex = /^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/
const phoneRegex = /^[0-9]{7,10}$/

const clearErrors = () => {
  errors.nombre = ''
  errors.primer_apellido = ''
  errors.segundo_apellido = ''
  errors.telefono = ''
  errors.correo_contacto = ''
  errors.codigo_verificacion = ''
  errors.rol_id_rol = ''
}

const validatePersonalData = () => {
  clearErrors()

  let valid = true

  const nombre = userForm.nombre.trim()
  const primerApellido = userForm.primer_apellido.trim()
  const segundoApellido = userForm.segundo_apellido.trim()
  const telefono = String(userForm.telefono).trim()
  const correoContacto = userForm.correo_contacto.trim().toLowerCase()

  if (!nombre) {
    errors.nombre = 'El nombre es obligatorio.'
    valid = false
  } else if (nombre.length < 2 || nombre.length > 50) {
    errors.nombre = 'El nombre debe tener entre 2 y 50 caracteres.'
    valid = false
  } else if (!nameRegex.test(nombre)) {
    errors.nombre = 'El nombre solo debe contener letras y espacios.'
    valid = false
  }

  if (!primerApellido) {
    errors.primer_apellido = 'El primer apellido es obligatorio.'
    valid = false
  } else if (primerApellido.length < 2 || primerApellido.length > 50) {
    errors.primer_apellido = 'El primer apellido debe tener entre 2 y 50 caracteres.'
    valid = false
  } else if (!nameRegex.test(primerApellido)) {
    errors.primer_apellido = 'El primer apellido solo debe contener letras y espacios.'
    valid = false
  }

  if (!segundoApellido) {
    // Obligatorio al crear; en edición se mantiene opcional.
    if (!props.isEditing) {
      errors.segundo_apellido = 'El segundo apellido es obligatorio.'
      valid = false
    }
  } else if (segundoApellido.length > 50) {
    errors.segundo_apellido = 'El segundo apellido no debe superar los 50 caracteres.'
    valid = false
  } else if (!nameRegex.test(segundoApellido)) {
    errors.segundo_apellido = 'El segundo apellido solo debe contener letras y espacios.'
    valid = false
  }

  if (!telefono) {
    errors.telefono = 'El teléfono es obligatorio.'
    valid = false
  } else if (!phoneRegex.test(telefono)) {
    errors.telefono = 'El teléfono debe tener entre 7 y 10 dígitos numéricos.'
    valid = false
  }

  if (props.isEditing) {
    if (correoContacto && !emailRegex.test(correoContacto)) {
      errors.correo_contacto = 'Ingresa un correo válido.'
      valid = false
    }
  } else {
    if (!correoContacto) {
      errors.correo_contacto = 'El correo de contacto es obligatorio.'
      valid = false
    } else if (!emailRegex.test(correoContacto)) {
      errors.correo_contacto = 'Ingresa un correo válido.'
      valid = false
    }
  }

  return valid
}

const validateStepZero = () => {
  let valid = validatePersonalData()

  if (!props.isEditing) {
    if (!verificationSent.value) {
      errors.correo_contacto = 'Debes enviar el código de verificación.'
      valid = false
    }

    if (!userForm.codigo_verificacion.trim()) {
      errors.codigo_verificacion = 'Debes ingresar el código de verificación.'
      valid = false
    } else if (!/^\d{6}$/.test(userForm.codigo_verificacion.trim())) {
      errors.codigo_verificacion = 'El código debe tener 6 dígitos.'
      valid = false
    }

    if (!correoVerificado.value) {
      errors.codigo_verificacion = 'Debes verificar el código antes de continuar.'
      valid = false
    }
  }

  return valid
}

const validateStepOne = () => {
  errors.rol_id_rol = ''
  errors.fecha_expiracion_acceso = ''

  let valid = true

  // Expiración de acceso: si se activa, la fecha es obligatoria.
  if (userForm.acceso_expira && !String(userForm.fecha_expiracion_acceso).trim()) {
    errors.fecha_expiracion_acceso = 'Indica la fecha y hora de expiración del acceso.'
    valid = false
  }

  // Rol opcional: si no se elige, el backend asignará un rol mínimo por defecto.
  if (userForm.rol_id_rol.trim()) {
    const selectedRole = props.roles.find(
      (role) => role.id_rol === userForm.rol_id_rol
    )

    if (!selectedRole || !selectedRole.activo) {
      errors.rol_id_rol = 'El rol seleccionado no es válido o está inactivo.'
      valid = false
    }
  }

  return valid
}

const accesoExpiracionResumen = computed(() => {
  if (!userForm.acceso_expira) return 'Sin expiración'
  if (!userForm.fecha_expiracion_acceso) return 'Con expiración'
  const date = new Date(userForm.fecha_expiracion_acceso)
  if (Number.isNaN(date.getTime())) return 'Con expiración'
  return date.toLocaleString()
})

const sendVerificationCode = async () => {
  try {
    verificationError.value = ''
    verificationMessage.value = ''
    userForm.codigo_verificacion = ''
    correoVerificado.value = false

    // Validar primero todos los datos del usuario: el código de verificación
    // solo debe enviarse cuando los datos del formulario son correctos.
    if (!validatePersonalData()) {
      verificationError.value = 'Corrige los datos del formulario antes de enviar el código.'
      return
    }

    const correo = userForm.correo_contacto.trim().toLowerCase()

    verificationLoading.value = true

    await requestEmailVerification({ correo })
    errors.correo_contacto = ''
    errors.codigo_verificacion = ''
    verificationSent.value = true
    correoVerificado.value = false
    verificationMessage.value = 'Código enviado al correo de contacto.'
  } catch (error) {
    verificationError.value = getErrorMessage(
      error,
      'No se pudo enviar el código de verificación.'
    )
  } finally {
    verificationLoading.value = false
  }
}

const confirmVerificationCode = () => {
  verificationError.value = ''
  verificationMessage.value = ''

  const codigo = userForm.codigo_verificacion.trim()

if (!codigo) {
  errors.codigo_verificacion = 'Ingresa el código de verificación.'
  verificationError.value = 'Ingresa el código de verificación.'
  return
}

if (!/^\d{6}$/.test(codigo)) {
  errors.codigo_verificacion = 'El código debe tener 6 dígitos.'
  verificationError.value = 'El código debe tener 6 dígitos.'
  return
}

  correoVerificado.value = true
  verificationMessage.value = 'Código ingresado. Se validará al registrar el usuario.'
}
const closePopup = () => {
  resetForm()
  emit('close')
}

const saveUser = () => {
  if (!validateStepZero()) {
    currentStep.value = 0
    return
  }

  if (!validateStepOne()) {
    currentStep.value = 1
    return
  }

  emit('save', {
    ...JSON.parse(JSON.stringify(userForm)),
    nombre: userForm.nombre.trim(),
    primer_apellido: userForm.primer_apellido.trim(),
    segundo_apellido: userForm.segundo_apellido.trim(),
    correo_contacto: userForm.correo_contacto.trim().toLowerCase(),
    telefono: String(userForm.telefono).trim(),
    codigo_verificacion: userForm.codigo_verificacion.trim(),
  })
}
</script>

<template>
  <div v-if="show" class="role-popup-overlay">
    <div
      v-motion
      :initial="{ opacity: 0, y: 30, scale: 0.97 }"
      :enter="{ opacity: 1, y: 0, scale: 1, transition: { duration: 350 } }"
      class="role-popup role-popup-enhanced"
    >
      <div class="role-popup-header role-popup-header-enhanced">
        <div class="role-popup-title-wrap">
          <div class="role-popup-icon">
            <UserRound :size="24" />
          </div>
          <div>
            <h2>{{ isEditing ? 'Editar usuario' : 'Nuevo usuario' }}</h2>
            <p>Completa los datos del usuario y asigna su rol.</p>
          </div>
        </div>

        <button v-wave class="close-btn" type="button" @click="closePopup">
          <X :size="18" />
        </button>
      </div>

      <div class="role-stepper role-stepper-enhanced">
        <div class="role-step" :class="{ active: currentStep.value === 0, done: currentStep.value > 0 }">
          <span>1</span>
          <p>Datos</p>
        </div>
        <div class="role-step-line" :class="{ active: currentStep.value > 0 }"></div>
        <div class="role-step" :class="{ active: currentStep.value === 1, done: currentStep.value > 1 }">
          <span>2</span>
          <p>Acceso</p>
        </div>
        <div class="role-step-line" :class="{ active: currentStep.value > 1 }"></div>
        <div class="role-step" :class="{ active: currentStep.value === 2 }">
          <span>3</span>
          <p>Resumen</p>
        </div>
      </div>

      <div class="role-popup-body">
        <div class="role-popup-main">
          <div v-show="currentStep.value === 0" class="role-step-panel">
            <div class="form-group">
              <label>Nombre</label>
              <input
                v-model="userForm.nombre"
                type="text"
                maxlength="50"
                placeholder="Nombre"
              />
              <span v-if="errors.nombre" class="error-message">
                {{ errors.nombre }}
              </span>
            </div>

            <div class="form-group">
              <label>Primer apellido</label>
              <input
                v-model="userForm.primer_apellido"
                type="text"
                maxlength="50"
                placeholder="Primer apellido"
              />
              <span v-if="errors.primer_apellido" class="error-message">
  {{ errors.primer_apellido }}
</span>
            </div>

            <div class="form-group">
              <label>Segundo apellido</label>
              <input
                v-model="userForm.segundo_apellido"
                type="text"
                maxlength="50"
                placeholder="Segundo apellido"
               />
              <span v-if="errors.segundo_apellido" class="error-message">
                {{ errors.segundo_apellido }}
              </span>
            </div>

            <div class="form-group">
              <label>Teléfono</label>
              <input
                v-model="userForm.telefono"
                type="text"
                inputmode="numeric"
                minlength="7"
                maxlength="10"
                pattern="[0-9]{7,10}"
                placeholder="70000000"
              />             
              <span v-if="errors.telefono" class="error-message">
                {{ errors.telefono }}
              </span>
            </div>
              <div class="form-group">
                <label>Correo real de contacto</label>
                <input
                  v-model="userForm.correo_contacto"
                  type="email"
                  :readonly="isEditing || correoVerificado"
                  placeholder="usuario@gmail.com / usuario@hotmail.com / usuario@ucb.edu.bo"
                />
                <small>
                  A este correo se enviará el código de verificación y las credenciales de acceso.
                </small>
                <span v-if="errors.correo_contacto" class="error-message">
  {{ errors.correo_contacto }}
</span>
              </div>

              <div v-if="!isEditing" class="form-group">
                <button
                  v-wave
                  type="button"
                  class="secondary-btn"
                  :disabled="verificationLoading || verificationSent || correoVerificado"
                  @click="sendVerificationCode"
                >
                  {{ verificationSent ? 'Código enviado' : 'Enviar código' }}
                </button>
              </div>

              <div v-if="!isEditing && verificationSent" class="form-group">
                <label>Código de verificación</label>
                <input
                  v-model="userForm.codigo_verificacion"
                  type="text"
                  maxlength="6"
                  placeholder="123456"
                  :readonly="correoVerificado"
                />
                <span v-if="errors.codigo_verificacion" class="error-message">
  {{ errors.codigo_verificacion }}
</span>

                <button
                  v-wave
                  type="button"
                  class="secondary-btn"
                  :disabled="verificationLoading || correoVerificado"
                  @click="confirmVerificationCode"
                >
                  Confirmar código ingresado
                </button>
              </div>

              <p v-if="verificationMessage" class="success-message">
                {{ verificationMessage }}
              </p>

              <p v-if="verificationError" class="error-message">
                {{ verificationError }}
              </p>

              <div class="form-group">
                <label>Correo de autenticación generado</label>
                <input :value="effectiveEmail" type="text" readonly />
                <small v-if="!isEditing">
                  Internamente se resolverá duplicados. El correo final se enviará al correo de contacto una vez se cree el usuario.
                </small>
              </div>
          </div>

          <div v-show="currentStep.value === 1" class="role-step-panel">
            <div class="form-group">
              <label>Rol (opcional)</label>
              <select v-model="userForm.rol_id_rol">
                <option value="">Sin rol (se asignará después)</option>
                <option v-for="role in availableRoles" :key="role.id_rol" :value="role.id_rol">
                  {{ role.nombre }} ({{ role.id_rol }})
                </option>
              </select>
              <small>
                Puedes crear el usuario sin rol; quedará sin permisos hasta que le asignes uno más adelante.
              </small>
              <span v-if="errors.rol_id_rol" class="error-message">
  {{ errors.rol_id_rol }}
</span>
            </div>



            <div class="form-group">
              <label class="checkbox-row">
                <input v-model="userForm.acceso_expira" type="checkbox" />
                <span>El acceso de este usuario expira</span>
              </label>
              <small>
                Si lo activas, el usuario no podrá iniciar sesión después de la fecha indicada. Si lo dejas desactivado, el acceso no tiene límite de tiempo.
              </small>
            </div>

            <div v-if="userForm.acceso_expira" class="form-group">
              <label>Fecha y hora de expiración del acceso</label>
              <input v-model="userForm.fecha_expiracion_acceso" type="datetime-local" />
              <span v-if="errors.fecha_expiracion_acceso" class="error-message">
                {{ errors.fecha_expiracion_acceso }}
              </span>
            </div>

            <label class="checkbox-row">
              <input v-model="userForm.enviarCredenciales" type="checkbox" />
              <span>Enviar credenciales al correo</span>
            </label>
          </div>

          <div v-show="currentStep.value === 2" class="role-step-panel">
            <div class="summary-list">
              <div class="summary-item enhanced-summary-item">
                <div class="summary-item-left">
                  <UserRound :size="18" />
                  <span>Nombre</span>
                </div>
                <strong>{{ userForm.nombre || '-' }}</strong>
              </div>

              <div class="summary-item enhanced-summary-item">
                <div class="summary-item-left">
                  <BadgeInfo :size="18" />
                  <span>Apellidos</span>
                </div>
                <strong>{{ userForm.primer_apellido }} {{ userForm.segundo_apellido || '' }}</strong>
              </div>

              <div class="summary-item enhanced-summary-item">
                <div class="summary-item-left">
                  <Mail :size="18" />
                  <span>Correo de contacto</span>
                </div>
                <strong>{{ userForm.correo_contacto || '-' }}</strong>
              </div>

              <div class="summary-item enhanced-summary-item">
                <div class="summary-item-left">
                  <Mail :size="18" />
                  <span>Correo de acceso</span>
                </div>
                <strong>{{ effectiveEmail || '-' }}</strong>
              </div>

              <div class="summary-item enhanced-summary-item">
                <div class="summary-item-left">
                  <Phone :size="18" />
                  <span>Teléfono</span>
                </div>
                <strong>{{ userForm.telefono || '-' }}</strong>
              </div>

              <div class="summary-item enhanced-summary-item">
                <div class="summary-item-left">
                  <ShieldCheck :size="18" />
                  <span>Rol</span>
                </div>
                <strong>{{ selectedRoleName }}</strong>
              </div>

              <div class="summary-item enhanced-summary-item">
                <div class="summary-item-left">
                  <BadgeInfo :size="18" />
                  <span>Expiración de acceso</span>
                </div>
                <strong>{{ accesoExpiracionResumen }}</strong>
              </div>

              <div class="summary-item enhanced-summary-item" v-if="!isEditing">
                <div class="summary-item-left">
                  <KeyRound :size="18" />
                  <span>Credenciales por correo</span>
                </div>
                <strong>{{ userForm.enviarCredenciales ? 'Sí' : 'No' }}</strong>
              </div>
            </div>
          </div>
        </div>

        <div class="role-popup-summary">
          <div class="role-preview-card role-preview-card-enhanced">
            <div class="preview-top">
              <div>
                <h3>{{ userForm.nombre || 'Nuevo usuario' }}</h3>
                <p><strong>Rol:</strong> {{ selectedRoleName }}</p>
              </div>
              <Sparkles :size="22" />
            </div>

            <div class="preview-metrics">
              <div class="preview-metric">
                <span>Modo</span>
                <strong>{{ isEditing ? 'Edición' : 'Registro' }}</strong>
              </div>
              <div class="preview-metric">
                <span>Correo</span>
                <strong>{{ effectiveEmail ? 'Generado' : 'Pendiente' }}</strong>
              </div>
            </div>
          </div>

          <div class="summary-chips">
            <span class="summary-chip">
              <CheckCircle2 :size="14" />
              {{ selectedRoleName }}
            </span>
            <span class="summary-chip">
              <CheckCircle2 :size="14" />
              {{ effectiveEmail || 'Correo pendiente' }}
            </span>
          </div>
        </div>
      </div>

      <div class="role-popup-actions">
        <button v-wave type="button" class="secondary-btn" @click="closePopup">Cancelar</button>
        <button v-if="currentStep.value > 0" v-wave type="button" class="secondary-btn" @click="prevStep">
          Anterior
        </button>
        <button
          v-if="currentStep.value < 2"
          v-wave
          type="button"
          class="primary-btn"
          :disabled="false"
          @click="nextStep"
        >
          Siguiente
        </button>
        <button
          v-else
          v-wave
          type="button"
          class="primary-btn"
          @click="saveUser"
        >
          {{ isEditing ? 'Guardar cambios' : 'Registrar usuario' }}
        </button>
      </div>
    </div>
  </div>
</template>