<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import { http } from '../../api/http'
import { downloadBlob } from '../../utils/download'

const router = useRouter()

const loading = ref(false)
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)

const classList = ref([])
const filters = ref({
  class_id: '',
  keyword: '',
})

const dialogOpen = ref(false)
const saving = ref(false)
const editing = ref(null)
const form = ref({ student_no: '', name: '', gender: '男', class_id: '' })

const currentClassName = computed(() => {
  const cid = String(filters.value.class_id || '')
  return classList.value.find((c) => String(c.class_id) === cid)?.class_name || ''
})

async function fetchClasses() {
  const resp = await http.get('/api/class')
  classList.value = resp.data?.data || []
}

async function fetchStudents() {
  loading.value = true
  try {
    const params = {
      page: page.value,
      page_size: pageSize.value,
    }
    if (filters.value.class_id) params.class_id = filters.value.class_id
    if (filters.value.keyword.trim()) params.keyword = filters.value.keyword.trim()

    const resp = await http.get('/api/student', { params })
    const data = resp.data?.data
    list.value = data?.list || []
    total.value = data?.total || 0
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    loading.value = false
  }
}

function openAdd() {
  editing.value = null
  form.value = { student_no: '', name: '', gender: '男', class_id: filters.value.class_id || '' }
  dialogOpen.value = true
}

function openEdit(row) {
  editing.value = row
  form.value = {
    student_no: row.student_no,
    name: row.name,
    gender: row.gender,
    class_id: row.class_id,
  }
  dialogOpen.value = true
}

async function save() {
  const payload = {
    student_no: form.value.student_no.trim(),
    name: form.value.name.trim(),
    gender: form.value.gender,
    class_id: Number(form.value.class_id),
  }
  if (!payload.student_no || !payload.name || !payload.gender || !payload.class_id) {
    ElMessage.warning('请完整填写学号、姓名、性别、班级')
    return
  }

  saving.value = true
  try {
    if (editing.value?.student_id) {
      await http.put(`/api/student/${editing.value.student_id}`, payload)
      ElMessage.success('修改成功')
    } else {
      await http.post('/api/student', payload)
      ElMessage.success('添加成功')
    }
    dialogOpen.value = false
    await fetchStudents()
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    saving.value = false
  }
}

async function remove(row) {
  loading.value = true
  try {
    await http.delete(`/api/student/${row.student_id}`)
    ElMessage.success('删除成功')
    await fetchStudents()
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    loading.value = false
  }
}

function goRecords(row) {
  router.push(`/admin/records/${row.student_id}?name=${encodeURIComponent(row.name)}&no=${encodeURIComponent(row.student_no)}`)
}

async function exportStudent(row) {
  try {
    const resp = await http.get(`/api/export/student/${row.student_id}`, {
      responseType: 'blob',
    })
    const filename = `学生操行分_${row.name}_${row.student_no}.xlsx`
    downloadBlob(resp.data, filename)
  } catch (e) {
    ElMessage.error(e.message)
  }
}

async function exportClass() {
  if (!filters.value.class_id) {
    ElMessage.warning('请先选择要导出的班级')
    return
  }
  try {
    const resp = await http.get(`/api/export/class/${filters.value.class_id}`, {
      responseType: 'blob',
    })
    const filename = `班级操行分_${currentClassName.value || filters.value.class_id}.xlsx`
    downloadBlob(resp.data, filename)
  } catch (e) {
    ElMessage.error(e.message)
  }
}

function onPageChange(p) {
  page.value = p
  fetchStudents()
}

function onSizeChange(s) {
  pageSize.value = s
  page.value = 1
  fetchStudents()
}

async function init() {
  loading.value = true
  try {
    await fetchClasses()
    await fetchStudents()
  } finally {
    loading.value = false
  }
}

onMounted(init)
</script>

<template>
  <div>
    <div class="toolbar">
      <div class="title">学生管理</div>
      <div class="actions">
        <el-button type="primary" @click="openAdd">新增学生</el-button>
      </div>
    </div>

    <el-card shadow="hover" class="mb">
      <div class="filters">
        <el-select v-model="filters.class_id" placeholder="按班级筛选" clearable style="width: 220px" @change="fetchStudents">
          <el-option v-for="c in classList" :key="c.class_id" :label="`${c.class_name}（ID:${c.class_id}）`" :value="c.class_id" />
        </el-select>

        <el-input
          v-model="filters.keyword"
          placeholder="按姓名/学号搜索"
          clearable
          style="max-width: 320px"
          @keyup.enter="() => { page.value = 1; fetchStudents() }"
        />

        <el-button @click="() => { page.value = 1; fetchStudents() }">查询</el-button>
        <el-button :disabled="!filters.class_id" type="success" plain @click="exportClass">导出全班 Excel</el-button>
      </div>
    </el-card>

    <el-card shadow="hover">
      <el-table v-loading="loading" :data="list">
        <el-table-column prop="student_id" label="ID" width="90" />
        <el-table-column prop="student_no" label="学号" width="140" />
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column prop="gender" label="性别" width="90" />
        <el-table-column prop="class_name" label="班级" min-width="160" />
        <el-table-column prop="total_score" label="总分" width="100" />
        <el-table-column label="操作" width="340">
          <template #default="{ row }">
            <el-button size="small" @click="openEdit(row)">编辑</el-button>
            <el-button size="small" type="primary" plain @click="goRecords(row)">记录</el-button>
            <el-button size="small" type="success" plain @click="exportStudent(row)">导出</el-button>
            <el-popconfirm title="确定删除该学生吗？（会级联删除其记录）" @confirm="remove(row)">
              <template #reference>
                <el-button size="small" type="danger" plain>删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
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

    <el-dialog v-model="dialogOpen" :title="editing ? '编辑学生' : '新增学生'" width="520">
      <el-form label-position="top">
        <el-form-item label="学号">
          <el-input v-model="form.student_no" placeholder="例如：20260001" />
        </el-form-item>
        <el-form-item label="姓名">
          <el-input v-model="form.name" placeholder="例如：张三" />
        </el-form-item>
        <el-form-item label="性别">
          <el-radio-group v-model="form.gender">
            <el-radio label="男">男</el-radio>
            <el-radio label="女">女</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="班级">
          <el-select v-model="form.class_id" placeholder="请选择班级" style="width: 100%">
            <el-option v-for="c in classList" :key="c.class_id" :label="c.class_name" :value="c.class_id" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogOpen = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>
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

