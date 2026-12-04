<template>
  <section class="equipment-values-view">
    <header class="view-header">
      <h1 class="view-title">{{ t('equipmentValuesTitle') }}</h1>
      <p class="view-desc">{{ t('equipmentValuesDescription') }}</p>
    </header>
    <div class="card equipment-values-panel">
      <div class="equipment-values-controls">
        <label>{{ t('upgradeSlot') }}
          <select v-model="slot" class="form-select">
            <option v-for="(_, key) in EQUIPMENT_SLOTS" :key="key" :value="key">{{ t(`upgradeSlot_${key}`) }}</option>
          </select>
        </label>
        <label>{{ t('equipmentValuesMetric') }}
          <select v-model="metric" class="form-select">
            <option v-for="key in EQUIPMENT_VALUE_METRICS" :key="key" :value="key">{{ t(`equipmentValues_${key}`) }}</option>
          </select>
        </label>
      </div>
      <h2>{{ axisTitle }}</h2>
      <p v-if="metric === 'reinforced'" class="view-desc">{{ t('equipmentValuesReinforcedNote') }}</p>
      <VChart ref="chart" class="equipment-values-chart" :option="chartOption" autoresize @datazoom="onZoom" @legendselectchanged="onLegendChange" />
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import { DataZoomComponent, GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import VChart from '../components/ActiveChart.vue'
import { buildEquipmentValueComparison, firstEquipmentLevelAtValue, EQUIPMENT_SLOTS, EQUIPMENT_VALUE_METRICS } from '../engine/equipmentUpgradeCalc.js'
import { getMoriTheme, LINE_COLORS } from '../utils/chartTheme.js'
import { currentTheme } from '../utils/themeStore.js'

use([CanvasRenderer, LineChart, DataZoomComponent, GridComponent, LegendComponent, TooltipComponent])

const { t, locale } = useI18n()
const chart = ref(null)
const slot = ref('weapon')
const metric = ref('base')
const zoom = ref({ start: 0, end: 100 })
const selection = ref({})
const comparison = computed(() => buildEquipmentValueComparison(slot.value, metric.value))
const lines = computed(() => comparison.value.series.map((series, index) => ({
  ...series,
  name: series.names[locale.value] ?? series.names.en,
  color: LINE_COLORS[index],
})))
const visibleLines = computed(() => lines.value.filter(line => selection.value[line.id] !== false))
const axisTitle = computed(() => metric.value === 'potential'
  ? t('equipmentValues_potential')
  : `${t(`upgrade_${EQUIPMENT_SLOTS[slot.value]}`)} · ${t(`equipmentValues_${metric.value}`)}`)
const number = computed(() => new Intl.NumberFormat(locale.value, {
  minimumFractionDigits: metric.value === 'reinforced' ? 2 : 0,
  maximumFractionDigits: metric.value === 'reinforced' ? 2 : 0,
}))
const compact = computed(() => new Intl.NumberFormat(locale.value, { notation: 'compact' }))

function onZoom(event) {
  const { start, end } = event.batch?.[0] ?? event
  if (Number.isFinite(start) && Number.isFinite(end)) zoom.value = { start, end }
}

function onLegendChange({ selected }) {
  selection.value = Object.fromEntries(lines.value.map(({ id, name }) => [id, selected[name] !== false]))
}

function tooltip(params) {
  const point = params[0]
  if (!point) return ''
  const tier = point.dataIndex
  const level = comparison.value.levels[tier]
  const rows = visibleLines.value.map(line => {
    const value = line.values[tier]
    return `<tr><td><span style="color:${line.color}">●</span> ${line.name}</td><td>${value === null ? '—' : number.value.format(value)}</td><td data-match-level>—</td></tr>`
  })
  return `<div class="equipment-values-tooltip"><table><thead><tr><th><span data-target-value></span></th><th>Lv ${level}</th><th>${t('equipmentValuesMatchLevel')}</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`
}

function positionTooltip([x, y], _params, element, _rect, { viewSize, contentSize }) {
  const target = chart.value?.convertFromPixel({ yAxisIndex: 0 }, y)
  const heading = element.querySelector('[data-target-value]')
  if (heading && Number.isFinite(target)) {
    heading.textContent = `≥ ${number.value.format(target)}`
    element.querySelectorAll('[data-match-level]').forEach((cell, index) => {
      const level = firstEquipmentLevelAtValue(comparison.value.levels, visibleLines.value[index]?.values ?? [], target)
      cell.textContent = level ?? '—'
    })
  }
  // Moving the pointer within the same tier may update the target without replacing the tooltip.
  const width = element.offsetWidth || contentSize[0]
  const gap = 12
  const left = x + gap + width <= viewSize[0] ? x + gap : x - width - gap
  return [Math.max(0, left), Math.max(0, Math.min(y + gap, viewSize[1] - (element.offsetHeight || contentSize[1])))]
}

const chartOption = computed(() => {
  const theme = getMoriTheme(currentTheme.value === 'dark')
  const guideLine = { color: theme.textStyle.color, type: 'dashed' }
  return {
    animation: false,
    legend: {
      ...theme.legend, type: 'scroll', top: 4, left: 12, right: 12,
      selected: Object.fromEntries(lines.value.map(line => [line.name, selection.value[line.id] !== false])),
    },
    grid: { left: 68, right: 20, top: 52, bottom: 76 },
    tooltip: {
      ...theme.tooltip, trigger: 'axis', triggerOn: 'mousemove|click', confine: true,
      formatter: tooltip, position: positionTooltip,
      axisPointer: { type: 'cross', crossStyle: guideLine, label: { show: false } },
    },
    xAxis: {
      type: 'category', boundaryGap: false, data: comparison.value.levels.map(String),
      name: t('equipmentValuesLevel'), nameLocation: 'middle', nameGap: 30, nameTextStyle: theme.textStyle,
      axisLabel: { ...theme.axisLabel, hideOverlap: true }, axisLine: theme.axisLine, axisTick: theme.axisTick,
      axisPointer: { snap: true, lineStyle: guideLine },
    },
    yAxis: {
      type: 'value', axisLine: theme.axisLine, splitLine: theme.splitLine,
      axisLabel: { ...theme.axisLabel, formatter: value => compact.value.format(value) },
      axisPointer: { snap: false },
    },
    dataZoom: [
      { id: 'equipment-values-slider', type: 'slider', filterMode: 'none', bottom: 6, ...zoom.value },
      { id: 'equipment-values-inside', type: 'inside', filterMode: 'none', ...zoom.value },
    ],
    series: lines.value.map(line => ({
      id: String(line.id), name: line.name, type: 'line', showSymbol: false, connectNulls: false,
      itemStyle: { color: line.color }, data: line.values,
    })),
  }
})
</script>

<style scoped>
.equipment-values-view { max-width: 1180px; margin: 0 auto; }
.equipment-values-panel { padding: 20px; }
.equipment-values-controls { display: grid; grid-template-columns: repeat(2, minmax(0, 220px)); gap: 12px; margin-bottom: 20px; }
.equipment-values-controls label { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.equipment-values-panel h2 { margin: 0 0 8px; font-size: 1.1rem; }
.equipment-values-chart { width: 100%; height: clamp(360px, 54vh, 520px); }
.equipment-values-chart :deep(.equipment-values-tooltip) { max-width: min(420px, 75vw); white-space: normal; }
.equipment-values-chart :deep(.equipment-values-tooltip table) { border-spacing: 0; width: auto; }
.equipment-values-chart :deep(.equipment-values-tooltip th),
.equipment-values-chart :deep(.equipment-values-tooltip td) { padding: 2px 5px; text-align: right; min-width: 0; white-space: nowrap; }
.equipment-values-chart :deep(.equipment-values-tooltip th:first-child),
.equipment-values-chart :deep(.equipment-values-tooltip td:first-child) { text-align: left; white-space: normal; }
@media (max-width: 700px) {
  .equipment-values-panel { padding: 12px; }
  .equipment-values-controls { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
