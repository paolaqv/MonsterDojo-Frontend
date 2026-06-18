<template>
  <div>
    <StaffNavbar homeRoute="/panel-seguridad" profileRoute="/perfil_admin" />

    <div class="security-page-shell">
      <StaffOptionsPanel profileRoute="/perfil_admin" />

      <div class="security-content-wrap">
        <div class="dashboard-header">
          <h2>🔥 Dashboard y Matriz de Riesgos</h2>
          <button v-wave class="secondary-btn" @click="goBack">← Volver al Análisis</button>
        </div>

        <div class="summary-cards">
          <div class="card">
            <div class="card-icon">📊</div>
            <div class="card-info">
              <h4>Total Riesgos</h4>
              <p>{{ riesgos.length }}</p>
            </div>
          </div>
          <div class="card extremo">
            <div class="card-icon">⚠️</div>
            <div class="card-info">
              <h4>Extremos (17-25)</h4>
              <p>{{ contarPorNivel('Extremo') }}</p>
            </div>
          </div>
          <div class="card alto">
            <div class="card-icon">🔴</div>
            <div class="card-info">
              <h4>Altos (10-16)</h4>
              <p>{{ contarPorNivel('Alto') }}</p>
            </div>
          </div>
          <div class="card moderado">
            <div class="card-info">
              <h4>Moderados (5-9)</h4>
              <p style="color: #d39e00;">{{ contarPorNivel('Moderado') }}</p>
            </div>
          </div>
          <div class="card bajo">
            <div class="card-info">
              <h4>Bajos (1-4)</h4>
              <p style="color: #28a745;">{{ contarPorNivel('Bajo') }}</p>
            </div>
          </div>
        </div>

        <div class="matrix-container">
          <h3>Matriz de Calor (Probabilidad vs Impacto)</h3>
          <p class="matrix-subtitle">Haz clic en cualquier cuadrante para filtrar la lista inferior.</p>
          
          <div class="matrix-wrapper">
            <div class="y-axis-label">PROBABILIDAD</div>
            
            <table class="heat-matrix">
              <tbody>
                <tr v-for="prob in [5, 4, 3, 2, 1]" :key="'p'+prob">
                  <th class="row-header">{{ prob }}</th>
                  <td v-for="imp in [1, 2, 3, 4, 5]" :key="'i'+imp"
                      :class="['cell', `cell-${getNivelColor(prob * imp)}`, { 'active-cell': filtroProbabilidad === prob && filtroImpacto === imp }]"
                      @click="filterByCell(prob, imp)">
                    <div class="cell-content">
                      <span class="count" v-if="getCount(prob, imp) > 0">{{ getCount(prob, imp) }}</span>
                      <span class="empty-count" v-else>-</span>
                    </div>
                  </td>
                </tr>
                <tr>
                  <th></th>
                  <th class="col-header" v-for="imp in [1, 2, 3, 4, 5]" :key="'h'+imp">{{ imp }}</th>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="x-axis-label">IMPACTO</div>
        </div>

        <div v-if="filteredRiesgos.length > 0" class="filtered-list">
          <div class="filtered-header">
            <h3>Riesgos detectados (Probabilidad {{ filtroProbabilidad }} × Impacto {{ filtroImpacto }})</h3>
            <button class="clear-filter" @click="clearFilter">✕ Quitar filtro</button>
          </div>
          <table class="risk-table">
            <thead>
              <tr>
                <th>Activo</th>
                <th>Amenaza</th>
                <th>Consecuencia</th>
                <th>Tratamiento</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="riesgo in filteredRiesgos" :key="riesgo.id_riesgo">
                <td><strong>{{ truncate(riesgo.activo_nombre, 30) }}</strong></td>
                <td>{{ truncate(riesgo.amenaza, 50) }}</td>
                <td>{{ truncate(riesgo.consecuencia, 50) }}</td>
                <td><span class="badge">{{ riesgo.tratamiento }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import StaffNavbar from '@/components/navigation/StaffNavbar.vue'
import StaffOptionsPanel from '@/components/navigation/StaffOptionsPanel.vue'
import { getRiesgos } from '@/services/riesgo.service'
import '@/assets/css/adminpanel.css'

const router = useRouter()
const riesgos = ref([])
const filtroProbabilidad = ref(null)
const filtroImpacto = ref(null)

const getNivelColor = (valor) => {
  if (valor >= 1 && valor <= 4) return 'bajo'
  if (valor >= 5 && valor <= 9) return 'moderado'
  if (valor >= 10 && valor <= 16) return 'alto'
  if (valor >= 17 && valor <= 25) return 'extremo'
  return 'bajo'
}

const getCount = (prob, impact) => {
  return riesgos.value.filter(r => r.probabilidad === prob && r.impacto === impact).length
}

const contarPorNivel = (nivel) => {
  return riesgos.value.filter(r => r.nivel_inherente === nivel).length
}

const filteredRiesgos = computed(() => {
  if (!filtroProbabilidad.value || !filtroImpacto.value) return []
  return riesgos.value.filter(r => 
    r.probabilidad === filtroProbabilidad.value && r.impacto === filtroImpacto.value
  )
})

const filterByCell = (prob, impact) => {
  if (filtroProbabilidad.value === prob && filtroImpacto.value === impact) {
    clearFilter() // Si hace clic en la misma celda, se quita el filtro
  } else {
    filtroProbabilidad.value = prob
    filtroImpacto.value = impact
  }
}

const clearFilter = () => {
  filtroProbabilidad.value = null
  filtroImpacto.value = null
}

const truncate = (text, maxLength) => {
  if (!text) return '-'
  return text.length > maxLength ? text.substring(0, maxLength) + '...' : text
}

const goBack = () => {
  router.push('/analisis-riesgos')
}

onMounted(async () => {
  try {
    const data = await getRiesgos()
    riesgos.value = data || []
  } catch (error) {
    console.error('Error cargando datos:', error)
  }
})
</script>

<style scoped>
.dashboard-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; flex-wrap: wrap; gap: 16px; }
.dashboard-header h2 { color: #192847; margin: 0; }
.secondary-btn { background: #e0e0e0; color: #333; border: none; padding: 10px 20px; border-radius: 30px; cursor: pointer; font-weight: 600; }

.summary-cards { display: grid; grid-template-columns: repeat(5, 1fr); gap: 20px; margin-bottom: 30px; }
.card { background: white; border-radius: 16px; padding: 20px; display: flex; align-items: center; gap: 16px; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
.card-icon { font-size: 32px; }
.card-info h4 { margin: 0 0 4px 0; font-size: 13px; color: #666; }
.card-info p { margin: 0; font-size: 24px; font-weight: bold; color: #192847; }
.card.extremo .card-info p { color: #721c24; }
.card.alto .card-info p { color: #dc3545; }

.matrix-container { background: white; border-radius: 20px; padding: 32px; margin-bottom: 30px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); text-align: center; }
.matrix-container h3 { margin-bottom: 4px; color: #192847; }
.matrix-subtitle { color: #666; font-size: 14px; margin-bottom: 24px; }

.matrix-wrapper { display: flex; align-items: center; justify-content: center; gap: 16px; }
.y-axis-label { writing-mode: vertical-rl; transform: rotate(180deg); font-weight: bold; color: #192847; letter-spacing: 4px; }
.x-axis-label { font-weight: bold; color: #192847; letter-spacing: 4px; margin-top: 16px; }

.heat-matrix { border-collapse: collapse; margin: 0 auto; }
.row-header, .col-header { padding: 12px; font-weight: bold; color: #192847; width: 40px; height: 40px; }
.cell { width: 80px; height: 80px; border: 2px solid white; cursor: pointer; transition: all 0.2s; border-radius: 8px; }
.cell:hover { transform: scale(1.05); box-shadow: 0 4px 12px rgba(0,0,0,0.2); z-index: 10; position: relative; }
.active-cell { border: 3px solid #192847; transform: scale(1.05); box-shadow: 0 4px 12px rgba(0,0,0,0.2); z-index: 10; position: relative; }

.cell-content { display: flex; align-items: center; justify-content: center; height: 100%; }
.count { font-size: 24px; font-weight: bold; color: #192847; background: rgba(255,255,255,0.7); width: 40px; height: 40px; border-radius: 20px; display: flex; align-items: center; justify-content: center; }
.empty-count { opacity: 0.3; }

/* Escala de colores estandarizada */
.cell-bajo { background: #d4edda; }
.cell-moderado { background: #fff3cd; }
.cell-alto { background: #f8d7da; }
.cell-extremo { background: #e06a75; }

.filtered-list { background: white; border-radius: 20px; padding: 24px; margin-top: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
.filtered-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.filtered-header h3 { color: #192847; margin: 0; }
.clear-filter { background: #f8d7da; color: #721c24; border: none; padding: 8px 16px; border-radius: 20px; cursor: pointer; font-weight: 600; }

.risk-table { width: 100%; border-collapse: collapse; }
.risk-table th, .risk-table td { padding: 14px; text-align: left; border-bottom: 1px solid #eee; }
.risk-table th { background: #f5f5f5; color: #192847; font-size: 13px; text-transform: uppercase; }
.badge { background: #e8edf5; padding: 6px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; color: #192847; }

@media (max-width: 900px) { .summary-cards { grid-template-columns: repeat(2, 1fr); } .cell { width: 60px; height: 60px; } }
</style>