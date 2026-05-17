<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'
import { http } from '../api/http'

const studentNo = ref('')
const loadingSearch = ref(false)
const student = ref(null)

const presetsLoading = ref(false)
const presets = ref([])
const selectedPresetId = ref('other')

const scoreChange = ref(0)
const reason = ref('')
const submitting = ref(false)

const datesLoading = ref(false)
const recordDates = ref([])

const rankingLoading = ref(false)
const ranking = ref([])

const selectedPreset = computed(() =>
  presets.value.find((p) => String(p.preset_id) === String(selectedPresetId.value))
)

watch(selectedPresetId, (val) => {
  if (val === 'other') {
    scoreChange.value = 0
    reason.value = ''
    return
  }
  const p = selectedPreset.value
  if (p) {
    scoreChange.value = p.default_score
    reason.value = p.item_name
  }
})

async function loadPresets() {
  presetsLoading.value = true
  try {
    const resp = await http.get('/api/preset')
    presets.value = resp.data?.data || []
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    presetsLoading.value = false
  }
}

async function loadDates() {
  datesLoading.value = true
  try {
    const resp = await http.get('/api/score/dates')
    recordDates.value = resp.data?.data || []
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    datesLoading.value = false
  }
}

async function searchStudent() {
  const no = studentNo.value.trim()
  if (!no) {
    ElMessage.warning('请输入学号')
    return
  }
  loadingSearch.value = true
  try {
    const resp = await http.get('/api/student/search', { params: { student_no: no } })
    const data = resp.data?.data || null
    if (!data) {
      student.value = null
      ranking.value = []
      ElMessage.warning('未找到该学号学生')
      return
    }
    student.value = data
    await loadRankingByClassId(data.class_id)
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    loadingSearch.value = false
  }
}

async function loadRankingByClassId(classId) {
  if (!classId) return
  rankingLoading.value = true
  try {
    const resp = await http.get('/api/ranking', { params: { class_id: classId } })
    ranking.value = resp.data?.data || []
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    rankingLoading.value = false
  }
}

async function submitScore() {
  if (!student.value?.student_id) {
    ElMessage.warning('请先按学号查询学生')
    return
  }
  const change = Number(scoreChange.value)
  if (!Number.isFinite(change) || Number.isNaN(change)) {
    ElMessage.warning('分数变化必须是数字')
    return
  }
  const r = reason.value.trim()
  if (!r) {
    ElMessage.warning('请填写原因')
    return
  }

  submitting.value = true
  try {
    const payload = {
      student_id: student.value.student_id,
      score_change: change,
      reason: r,
    }
    if (selectedPresetId.value !== 'other') {
      payload.preset_id = Number(selectedPresetId.value)
    } else {
      payload.preset_id = null
    }
    const resp = await http.post('/api/score', payload)
    const total = resp.data?.data?.total_score
    if (typeof total === 'number') {
      student.value.total_score = total
    }
    ElMessage.success('已记录并更新总分')
    await loadDates()
    await loadRankingByClassId(student.value.class_id)
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    submitting.value = false
  }
}

function formatDate(d) {
  return dayjs(d).format('YYYY-MM-DD')
}

onMounted(async () => {
  await Promise.all([loadPresets(), loadDates()])
})
</script>

<template>
  <div class="page">
    <header class="header">
      <div class="brand">
        <div class="brand-title">班级操行分管理系统</div>
        <div class="brand-sub">主界面：快速查询、加减分、日期与排名</div>
      </div>
      <div class="header-actions">
        <el-button type="primary" plain @click="$router.push('/admin/login')">进入后台</el-button>
      </div>
    </header>

    <main class="grid">
      <el-card class="card" shadow="hover">
        <template #header>
          <div class="card-title">快速查询学生</div>
        </template>

        <div class="row">
          <el-input
            v-model="studentNo"
            placeholder="输入学号，例如 20260001"
            clearable
            @keyup.enter="searchStudent"
          />
          <el-button type="primary" :loading="loadingSearch" @click="searchStudent">查询</el-button>
        </div>

        <el-divider />

        <div v-if="student" class="student">
          <div class="student-main">
            <div class="student-name">{{ student.name }}</div>
            <div class="student-meta">
              <span>学号：{{ student.student_no }}</span>
              <span>班级：{{ student.class_name }}（ID: {{ student.class_id }}）</span>
              <span>性别：{{ student.gender }}</span>
            </div>
          </div>
          <div class="student-score">
            <div class="score-label">当前总分</div>
            <div class="score-value">{{ student.total_score }}</div>
          </div>
        </div>

        <el-empty v-else description="请先输入学号查询学生" />
      </el-card>

      <el-card class="card" shadow="hover">
        <template #header>
          <div class="card-title">操行分加减记录</div>
        </template>

        <div class="form">
          <div class="form-item">
            <div class="form-label">常用预设</div>
            <el-skeleton v-if="presetsLoading" :rows="3" animated />
            <el-radio-group v-else v-model="selectedPresetId" class="preset-group">
              <el-radio
                v-for="p in presets"
                :key="p.preset_id"
                :label="String(p.preset_id)"
                border
              >
                {{ p.item_name }}（{{ p.default_score > 0 ? '+' : '' }}{{ p.default_score }}）
              </el-radio>
              <el-radio label="other" border>其他（手动输入）</el-radio>
            </el-radio-group>
          </div>

          <div class="form-item">
            <div class="form-label">分数变化</div>
            <el-input-number v-model="scoreChange" :step="1" :controls="true" />
            <span class="hint">正数加分，负数扣分</span>
          </div>

          <div class="form-item">
            <div class="form-label">原因</div>
            <el-input v-model="reason" placeholder="例如：迟到 / 值日优秀 / 其他说明" clearable />
          </div>

          <div class="form-actions">
            <el-button type="primary" :loading="submitting" @click="submitScore">提交</el-button>
          </div>
        </div>
      </el-card>

      <el-card class="card" shadow="hover">
        <template #header>
          <div class="card-title">操行分记录日期</div>
        </template>

        <div class="muted">主界面可快速查看系统中哪些日期发生过加减分。</div>
        <el-divider />
        <el-skeleton v-if="datesLoading" :rows="6" animated />
        <div v-else class="dates">
          <el-tag v-for="d in recordDates" :key="d" effect="plain" class="date-tag">
            {{ formatDate(d) }}
          </el-tag>
          <el-empty v-if="recordDates.length === 0" description="暂无记录" />
        </div>
      </el-card>

      <el-card class="card" shadow="hover">
        <template #header>
          <div class="card-title">班级排名</div>
        </template>

        <div class="muted">
          查询到学生后，会自动按该学生所属班级展示排名（按操行分从高到低）。
        </div>
        <el-divider />

        <el-table
          v-loading="rankingLoading"
          :data="ranking"
          height="360"
          empty-text="请先查询学生以加载班级排名"
        >
          <el-table-column prop="rank" label="排名" width="70" />
          <el-table-column prop="student_no" label="学号" width="130" />
          <el-table-column prop="name" label="姓名" width="100" />
          <el-table-column prop="total_score" label="总分" width="90" />
        </el-table>
      </el-card>
    </main>

    <footer class="footer">
      <div class="muted">
        提示：后台管理支持学生/班级/预设维护、记录查询与 Excel 导出。
      </div>
    </footer>
  </div>
</template>

<style scoped>
.page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 18px 18px 26px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  padding: 10px 4px 16px;
}

.brand-title {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.2px;
}
.brand-sub {
  margin-top: 4px;
  color: rgba(31, 35, 40, 0.65);
  font-size: 13px;
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

@media (max-width: 980px) {
  .grid {
    grid-template-columns: 1fr;
  }
}

.card-title {
  font-weight: 700;
}

.row {
  display: flex;
  gap: 10px;
}

.student {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.student-name {
  font-size: 18px;
  font-weight: 800;
}
.student-meta {
  margin-top: 6px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  color: rgba(31, 35, 40, 0.65);
  font-size: 13px;
}
.student-score {
  background: linear-gradient(180deg, rgba(64, 158, 255, 0.12), rgba(64, 158, 255, 0.05));
  border: 1px solid rgba(64, 158, 255, 0.25);
  border-radius: 12px;
  padding: 10px 14px;
  min-width: 120px;
  text-align: center;
}
.score-label {
  font-size: 12px;
  color: rgba(31, 35, 40, 0.6);
}
.score-value {
  margin-top: 2px;
  font-size: 22px;
  font-weight: 900;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.form-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.form-label {
  font-weight: 600;
}
.preset-group {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.hint {
  color: rgba(31, 35, 40, 0.6);
  font-size: 12px;
  margin-left: 10px;
}
.form-actions {
  display: flex;
  justify-content: flex-end;
}
.dates {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.date-tag {
  margin-bottom: 6px;
}
.muted {
  color: rgba(31, 35, 40, 0.65);
  font-size: 13px;
}
.footer {
  margin-top: 16px;
  padding: 6px 4px;
}
</style>

