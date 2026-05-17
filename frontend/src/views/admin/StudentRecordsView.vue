<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'
import { http } from '../../api/http'
import { downloadBlob } from '../../utils/download'

const props = defineProps({
  studentId: {
    type: [String, Number],
    required: true,
  },
})

const route = useRoute()
const loading = ref(false)
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)

const filters = ref({
  start_date: '',
  end_date: '',
})

const studentName = computed(() => route.query.name || '')
const studentNo = computed(() => route.query.no || '')

async function fetchRecords() {
  loading.value = true
  try {
    const params = {
      page: page.value,
      page_size: pageSize.value,
    }
    if (filters.value.start_date) params.start_date = filters.value.start_date
    if (filters.value.end_date) params.end_date = filters.value.end_date

    const resp = await http.get(`/api/score/student/${props.studentId}`, { params })
    const data = resp.data?.data
    list.value = data?.list || []
    total.value = data?.total || 0
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    loading.value = false
  }
}

function onPageChange(p) {
  page.value = p
  fetchRecords()
}

function onSizeChange(s) {
  pageSize.value = s
  page.value = 1
  fetchRecords()
}

async function exportExcel() {
  try {
    const params = {}
    if (filters.value.start_date) params.start_date = filters.value.start_date
    if (filters.value.end_date) params.end_date = filters.value.end_date

    const resp = await http.get(`/api/export/student/${props.studentId}`, {
      params,
      responseType: 'blob',
    })
    const filename = `学生操行分_${studentName.value || props.studentId}_${studentNo.value || ''}.xlsx`
    downloadBlob(resp.data, filename)
  } catch (e) {
    ElMessage.error(e.message)
  }
}

function formatDate(d) {
  return dayjs(d).format('YYYY-MM-DD HH:mm')
}

onMounted(fetchRecords)
</script>

<template>
  <div>
    <div class="toolbar">
      <div class="title">
        学生操行分记录
        <span class="sub" v-if="studentName || studentNo">
          （{{ studentName }} {{ studentNo ? `- ${studentNo}` : '' }}）
        </span>
      </div>
      <div class="actions">
        <el-button type="success" plain @click="exportExcel">导出 Excel</el-button>
      </div>
    </div>

    <el-card shadow="hover" class="mb">
      <div class="filters">
        <el-date-picker
          v-model="filters.start_date"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="开始日期"
        />
        <el-date-picker
          v-model="filters.end_date"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="结束日期"
        />
        <el-button @click="() => { page.value = 1; fetchRecords() }">筛选</el-button>
        <el-button @click="() => { filters.start_date=''; filters.end_date=''; page.value=1; fetchRecords() }"
          >清空</el-button
        >
      </div>
    </el-card>

    <el-card shadow="hover">
      <el-table v-loading="loading" :data="list">
        <el-table-column prop="record_id" label="ID" width="90" />
        <el-table-column label="时间" min-width="170">
          <template #default="{ row }">{{ formatDate(row.record_date) }}</template>
        </el-table-column>
        <el-table-column prop="preset_name" label="预设" width="140" />
        <el-table-column prop="score_change" label="分数变化" width="120" />
        <el-table-column prop="reason" label="原因" min-width="240" />
      </el-table>

      <div class="pager">
        <el-pagination
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          :page-size="pageSize"
          :current-page="page"
          @current-change="onPageChange"
          @size-change="onSizeChange"
        />
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.title {
  font-weight: 900;
  font-size: 16px;
}
.sub {
  margin-left: 6px;
  color: rgba(31, 35, 40, 0.6);
  font-weight: 600;
  font-size: 13px;
}
.filters {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}
.mb {
  margin-bottom: 12px;
}
.pager {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
}
</style>

