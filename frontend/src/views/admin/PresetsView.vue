<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { http } from '../../api/http'

const loading = ref(false)
const list = ref([])

const dialogOpen = ref(false)
const saving = ref(false)
const editing = ref(null)
const form = ref({ item_name: '', default_score: 0, description: '' })

async function fetchList() {
  loading.value = true
  try {
    const resp = await http.get('/api/preset')
    list.value = resp.data?.data || []
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    loading.value = false
  }
}

function openAdd() {
  editing.value = null
  form.value = { item_name: '', default_score: 0, description: '' }
  dialogOpen.value = true
}

function openEdit(row) {
  editing.value = row
  form.value = {
    item_name: row.item_name,
    default_score: row.default_score,
    description: row.description || '',
  }
  dialogOpen.value = true
}

async function save() {
  const name = form.value.item_name.trim()
  if (!name) {
    ElMessage.warning('项目名称不能为空')
    return
  }
  const score = Number(form.value.default_score)
  if (!Number.isFinite(score)) {
    ElMessage.warning('默认分数必须是数字')
    return
  }

  saving.value = true
  try {
    const payload = {
      item_name: name,
      default_score: score,
      description: form.value.description?.trim() || null,
    }
    if (editing.value?.preset_id) {
      await http.put(`/api/preset/${editing.value.preset_id}`, payload)
      ElMessage.success('修改成功')
    } else {
      await http.post('/api/preset', payload)
      ElMessage.success('添加成功')
    }
    dialogOpen.value = false
    await fetchList()
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    saving.value = false
  }
}

async function remove(row) {
  loading.value = true
  try {
    await http.delete(`/api/preset/${row.preset_id}`)
    ElMessage.success('删除成功')
    await fetchList()
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    loading.value = false
  }
}

onMounted(fetchList)
</script>

<template>
  <div>
    <div class="toolbar">
      <div class="title">预设项目维护</div>
      <el-button type="primary" @click="openAdd">新增预设</el-button>
    </div>

    <el-card shadow="hover">
      <el-table v-loading="loading" :data="list">
        <el-table-column prop="preset_id" label="ID" width="90" />
        <el-table-column prop="item_name" label="项目名称" min-width="160" />
        <el-table-column prop="default_score" label="默认分数" width="120" />
        <el-table-column prop="description" label="描述" min-width="220" />
        <el-table-column label="操作" width="220">
          <template #default="{ row }">
            <el-button size="small" @click="openEdit(row)">编辑</el-button>
            <el-popconfirm title="确定删除该预设吗？" @confirm="remove(row)">
              <template #reference>
                <el-button size="small" type="danger" plain>删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogOpen" :title="editing ? '编辑预设' : '新增预设'" width="520">
      <el-form label-position="top">
        <el-form-item label="项目名称">
          <el-input v-model="form.item_name" placeholder="例如：迟到 / 违纪 / 值日" />
        </el-form-item>
        <el-form-item label="默认分数（正加分，负扣分）">
          <el-input-number v-model="form.default_score" :step="1" />
        </el-form-item>
        <el-form-item label="描述（可选）">
          <el-input v-model="form.description" type="textarea" :rows="3" />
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
</style>

