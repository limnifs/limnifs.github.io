<template>
  <div class="dropviz">
    <div
      class="drop-zone"
      :class="{ dragging, processing }"
      @dragover.prevent="dragging = true"
      @dragleave.prevent="dragging = false"
      @drop.prevent="onDrop"
      @click="$refs.fileInput.click()"
    >
      <input ref="fileInput" type="file" class="hidden-input" @change="onFileSelect" />
      <div v-if="!processing && !result" class="drop-prompt">
        <div class="drop-icon">📁</div>
        <p>Drop a file here to see how LimniFS chunks it</p>
        <p class="hint">FastCDC + BLAKE3 content addressing, running in your browser via WASM</p>
      </div>
      <div v-if="processing" class="processing">
        <div class="spinner"></div>
        <p>Chunking {{ fileName }}…</p>
      </div>
      <div v-if="result && !processing" class="drop-prompt done">
        <div class="drop-icon">✅</div>
        <p>{{ fileName }}</p>
        <p class="hint">Click or drop another file to try again</p>
      </div>
    </div>

    <div v-if="result" class="results">
      <div class="stats-row">
        <div class="stat">
          <span class="stat-value">{{ formatBytes(result.total) }}</span>
          <span class="stat-label">Total size</span>
        </div>
        <div class="stat">
          <span class="stat-value">{{ result.count }}</span>
          <span class="stat-label">Drops</span>
        </div>
        <div class="stat">
          <span class="stat-value">{{ result.unique }}</span>
          <span class="stat-label">Unique</span>
        </div>
        <div class="stat" v-if="result.count > 1">
          <span class="stat-value">{{ dedupPercent }}%</span>
          <span class="stat-label">Dedup</span>
        </div>
      </div>

      <div class="chunks-viz">
        <div
          v-for="chunk in result.chunks"
          :key="chunk.i"
          class="chunk-bar"
          :class="{ dup: chunk.dup }"
          :style="{ width: barWidth(chunk.len) + '%' }"
          :title="`Drop ${chunk.i}: ${formatBytes(chunk.len)} at offset ${chunk.off} — ${chunk.h}`"
        >
          <span class="chunk-label" v-if="chunk.len > result.total * 0.05">
            {{ chunk.h }}
          </span>
        </div>
      </div>

      <div class="legend">
        <span class="legend-item"><span class="dot unique"></span> Unique drop</span>
        <span class="legend-item"><span class="dot dup"></span> Duplicate (deduped)</span>
        <span class="legend-info">
          Each bar is a content-defined chunk. Its width is proportional to size.
          Hover for BLAKE3 hash and offset.
        </span>
      </div>

      <details class="chunk-list">
        <summary>View all {{ result.chunks.length }} drops</summary>
        <table>
          <thead>
            <tr><th>#</th><th>Offset</th><th>Size</th><th>BLAKE3</th><th>Status</th></tr>
          </thead>
          <tbody>
            <tr v-for="chunk in result.chunks" :key="chunk.i" :class="{ 'dup-row': chunk.dup }">
              <td>{{ chunk.i }}</td>
              <td>{{ formatBytes(chunk.off) }}</td>
              <td>{{ formatBytes(chunk.len) }}</td>
              <td class="hash">{{ chunk.h }}</td>
              <td>{{ chunk.dup ? 'duplicate' : 'unique' }}</td>
            </tr>
          </tbody>
        </table>
      </details>
    </div>

    <div v-if="error" class="error">{{ error }}</div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const dragging = ref(false)
const processing = ref(false)
const result = ref(null)
const fileName = ref('')
const error = ref('')
const wasmReady = ref(false)
let dropviz = null

onMounted(async () => {
  try {
    const wasm = await import(/* @vite-ignore */ '/wasm/dropviz.js')
    await wasm.default()
    dropviz = new wasm.DropViz()
    wasmReady.value = true
  } catch (e) {
    error.value = 'Failed to load WASM module: ' + e.message
  }
})

async function processFile(file) {
  if (!wasmReady.value || !dropviz) {
    error.value = 'WASM module not ready yet. Try again in a moment.'
    return
  }

  fileName.value = file.name
  processing.value = true
  result.value = null
  error.value = ''

  try {
    const buf = await file.arrayBuffer()
    const bytes = new Uint8Array(buf)
    const jsonStr = dropviz.chunk_and_hash(bytes)
    result.value = JSON.parse(jsonStr)
  } catch (e) {
    error.value = 'Processing failed: ' + e.message
  } finally {
    processing.value = false
  }
}

function onDrop(e) {
  dragging.value = false
  const files = e.dataTransfer.files
  if (files.length > 0) processFile(files[0])
}

function onFileSelect(e) {
  const files = e.target.files
  if (files.length > 0) processFile(files[0])
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KiB'
  return (bytes / 1048576).toFixed(1) + ' MiB'
}

const dedupPercent = ref('0')
function updateDedup() {
  if (result.value && result.value.count > 0) {
    const pct = ((result.value.count - result.value.unique) / result.value.count * 100).toFixed(0)
    dedupPercent.value = pct
  }
}
</script>

<style scoped>
.dropviz {
  font-family: system-ui, sans-serif;
}

.drop-zone {
  border: 2px dashed #6366f1;
  border-radius: 12px;
  padding: 3rem 2rem;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s;
  background: #0f0f1a;
}

.drop-zone.dragging {
  border-color: #818cf8;
  background: #1a1a2e;
  transform: scale(1.01);
}

.drop-zone.processing {
  opacity: 0.7;
  pointer-events: none;
}

.hidden-input { display: none; }

.drop-prompt .drop-icon {
  font-size: 3rem;
  margin-bottom: 0.5rem;
}

.drop-prompt p {
  margin: 0.25rem 0;
  color: #c4b5fd;
}

.drop-prompt .hint {
  font-size: 0.875rem;
  color: #7c7ca0;
}

.processing .spinner {
  width: 2rem;
  height: 2rem;
  border: 3px solid #312e81;
  border-top-color: #818cf8;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin { to { transform: rotate(360deg); } }

.results {
  margin-top: 1.5rem;
}

.stats-row {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1.5rem;
}

.stat {
  background: #0f0f1a;
  border: 1px solid #312e81;
  border-radius: 8px;
  padding: 0.75rem 1.25rem;
  text-align: center;
  flex: 1;
  min-width: 100px;
}

.stat-value {
  display: block;
  font-size: 1.5rem;
  font-weight: 700;
  color: #818cf8;
}

.stat-label {
  display: block;
  font-size: 0.75rem;
  color: #7c7ca0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-top: 0.25rem;
}

.chunks-viz {
  display: flex;
  gap: 2px;
  height: 48px;
  background: #0f0f1a;
  border-radius: 8px;
  padding: 4px;
  overflow: hidden;
}

.chunk-bar {
  height: 100%;
  background: #4f46e5;
  border-radius: 3px;
  min-width: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.2s;
  cursor: help;
}

.chunk-bar:hover { opacity: 0.8; }

.chunk-bar.dup {
  background: #7c3aed33;
  border: 1px solid #7c3aed;
}

.chunk-label {
  font-size: 0.625rem;
  color: #e0e0ff;
  white-space: nowrap;
  overflow: hidden;
}

.legend {
  display: flex;
  gap: 1rem;
  align-items: center;
  flex-wrap: wrap;
  margin-top: 0.75rem;
  font-size: 0.8125rem;
  color: #7c7ca0;
}

.legend-item { display: flex; align-items: center; gap: 0.375rem; }

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}

.dot.unique { background: #4f46e5; }
.dot.dup { background: #7c3aed33; border: 1px solid #7c3aed; }

.legend-info { flex: 1; min-width: 200px; text-align: right; }

.chunk-list {
  margin-top: 1rem;
}

.chunk-list summary {
  cursor: pointer;
  color: #818cf8;
  font-size: 0.875rem;
}

.chunk-list table {
  width: 100%;
  margin-top: 0.5rem;
  border-collapse: collapse;
  font-size: 0.8125rem;
}

.chunk-list th, .chunk-list td {
  padding: 0.375rem 0.5rem;
  text-align: left;
  border-bottom: 1px solid #1e1e2e;
}

.chunk-list th {
  color: #7c7ca0;
  text-transform: uppercase;
  font-size: 0.6875rem;
  letter-spacing: 0.05em;
}

.chunk-list .hash {
  font-family: 'SF Mono', 'Fira Code', monospace;
  font-size: 0.75rem;
  color: #a78bfa;
}

.dup-row { opacity: 0.6; }

.error {
  color: #f87171;
  margin-top: 1rem;
  font-size: 0.875rem;
}
</style>
