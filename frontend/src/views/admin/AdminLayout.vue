<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { useAuthStore } from '../../stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const active = computed(() => route.path)

async function logout() {
  await ElMessageBox.confirm('确定退出登录吗？', '提示', { type: 'warning' })
  auth.logout()
  router.replace('/admin/login')
}
</script>

<template>
  <div class="layout">
    <aside class="aside">
      <div class="aside-brand">
        <div class="aside-title">后台管理</div>
        <div class="aside-sub">{{ auth.username || 'admin' }}</div>
      </div>

      <el-menu :default-active="active" router class="menu">
        <el-menu-item index="/admin/students">学生管理</el-menu-item>
        <el-menu-item index="/admin/classes">班级管理</el-menu-item>
        <el-menu-item index="/admin/presets">预设项目</el-menu-item>
      </el-menu>

      <div class="aside-footer">
        <el-button type="danger" plain style="width: 100%" @click="logout">退出登录</el-button>
        <el-button style="width: 100%; margin-left: 0; margin-top: 8px" @click="$router.push('/')"
          >返回主界面</el-button
        >
      </div>
    </aside>

    <main class="main">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.layout {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 260px 1fr;
}
.aside {
  background: rgba(255, 255, 255, 0.85);
  border-right: 1px solid rgba(31, 35, 40, 0.08);
  backdrop-filter: blur(10px);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.aside-brand {
  padding: 8px 6px 6px;
}
.aside-title {
  font-weight: 900;
}
.aside-sub {
  margin-top: 4px;
  color: rgba(31, 35, 40, 0.6);
  font-size: 12px;
}
.menu {
  border-right: none;
  flex: 1;
}
.aside-footer {
  padding-top: 8px;
}
.main {
  padding: 16px;
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
}
@media (max-width: 980px) {
  .layout {
    grid-template-columns: 1fr;
  }
  .aside {
    border-right: none;
    border-bottom: 1px solid rgba(31, 35, 40, 0.08);
  }
}
</style>

