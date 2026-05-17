<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { http } from '../../api/http'

const loading = ref(false)
const list = ref([])

const dialogOpen = ref(false)
const saving = ref(false)
const editing = ref(null) // { class_id, class_name }
const form = ref({ class_name: '' })

async function fetchList() {
  loading.value = true
  try {
    const resp = await http.get('/api/class')
    list.value = resp.data?.data || []
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    loading.value = false
  }
}

function openAdd() {
  editing.value = null
  form.value = { class_name: '' }
  dialogOpen.value = true
}

function openEdit(row) {
  editing.value = row
  form.value = { class_name: row.class_name }
  dialogOpen.value = true
}

async function save() {
  const name = form.value.class_name.trim()
  if (!name) {
    ElMessage.warning('班级名称不能为空')
    return
  }
  saving.value = true
  try {
    if (editing.value?.class_id) {
      await http.put(`/api/class/${editing.value.class_id}`, { class_name: name })
      ElMessage.success('修改成功')
    } else {
      await http.post('/api/class', { class_name: name })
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
    await http.delete(`/api/class/${row.class_id}`)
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
      <div class="title">班级管理</div>
      <el-button type="primary" @click="openAdd">新增班级</el-button>
    </div>

    <el-card shadow="hover">
      <el-table v-loading="loading" :data="list">
        <el-table-column prop="class_id" label="ID" width="90" />
        <el-table-column prop="class_name" label="班级名称" />
        <el-table-column label="操作" width="220">
          <template #default="{ row }">
            <el-button size="small" @click="openEdit(row)">编辑</el-button>
            <el-popconfirm title="确定删除该班级吗？" @confirm="remove(row)">
              <template #reference>
                <el-button size="small" type="danger" plain>删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogOpen" :title="editing ? '编辑班级' : '新增班级'" width="420">
      <el-form label-position="top">
        <el-form-item label="班级名称">
          <el-input v-model="form.class_name" placeholder="例如：高一(1)班" />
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

