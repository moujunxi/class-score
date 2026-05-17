<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { http } from '../../api/http'
import { useAuthStore } from '../../stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const form = ref({
  username: 'admin',
  password: '123456',
})
const loading = ref(false)

async function login() {
  if (!form.value.username.trim() || !form.value.password) {
    ElMessage.warning('请输入用户名和密码')
    return
  }
  loading.value = true
  try {
    const resp = await http.post('/api/auth/login', {
      username: form.value.username.trim(),
      password: form.value.password,
    })
    const data = resp.data?.data
    if (!data?.token) {
      throw new Error('登录失败：未获取到 token')
    }
    auth.setAuth({ token: data.token, username: data.username })
    ElMessage.success('登录成功')
    router.replace(route.query.redirect || '/admin')
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="wrap">
    <el-card class="card" shadow="hover">
      <template #header>
        <div class="title">后台登录</div>
      </template>

      <el-form label-position="top">
        <el-form-item label="用户名">
          <el-input v-model="form.username" autocomplete="username" @keyup.enter="login" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            autocomplete="current-password"
            @keyup.enter="login"
          />
        </el-form-item>
        <div class="actions">
          <el-button type="primary" :loading="loading" @click="login">登录</el-button>
          <el-button @click="$router.push('/')">返回主界面</el-button>
        </div>
      </el-form>
    </el-card>
  </div>
</template>

<style scoped>
.wrap {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 18px;
}
.card {
  width: 420px;
  max-width: 100%;
}
.title {
  font-weight: 800;
}
.actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>

