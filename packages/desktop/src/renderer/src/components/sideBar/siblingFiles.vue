<template>
  <div class="sibling-files">
    <div
      class="directory"
      :title="directory"
    >
      {{ folderName }}
    </div>
    <p
      v-if="status"
      role="status"
      class="outline-empty"
    >
      {{ status }}
    </p>
    <button
      v-for="item in files"
      :key="item.path"
      type="button"
      class="plain-button sibling-file"
      :title="item.name"
      :aria-current="isCurrent(item.path) ? 'page' : undefined"
      @click="openFile(item.path)"
    >
      <el-icon><Document /></el-icon>
      <span>{{ item.name }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { Document } from '@element-plus/icons-vue'
import { useI18n } from 'vue-i18n'
import { useEditorStore } from '@/store/editor'

const { t } = useI18n()
const editor = useEditorStore()
const directory = computed(() => {
  const pathname = editor.currentFile?.pathname
  return pathname ? window.path.dirname(pathname) : ''
})
const folderName = computed(() => window.path.basename(directory.value) || directory.value)
const files = shallowRef<{ path: string; name: string }[]>([])
const status = ref('')
const isCurrent = (path: string): boolean =>
  window.fileUtils.isSamePathSync(editor.currentFile?.pathname ?? '', path)

watch(directory, async(dir, _, onCleanup) => {
  let cancelled = false
  onCleanup(() => { cancelled = true })
  files.value = []
  if (!dir) return
  status.value = t('sideBar.tree.loadingFolder')
  try {
    const names = (await window.fileUtils.readdir(dir))
      .filter(name => !name.startsWith('.') && window.fileUtils.hasMarkdownExtension(name))
      .sort(new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare)

    const result = []
    for (let i = 0; i < names.length; i += 32) {
      if (cancelled) return
      const batch = names.slice(i, i + 32).map(name => ({ name, path: window.path.join(dir, name) }))
      const valid = await Promise.all(batch.map(item => window.fileUtils.isFile(item.path)))
      result.push(...batch.filter((_, j) => valid[j]))
    }
    if (cancelled) return
    files.value = result
    status.value = result.length ? '' : t('sideBar.tree.emptyProject')
  } catch {
    if (!cancelled) status.value = t('sideBar.tree.unavailableFolder')
  }
}, { immediate: true })

const openFile = (path: string): void => {
  if (isCurrent(path)) return
  const tab = editor.tabs.find(file => window.fileUtils.isSamePathSync(file.pathname, path))
  if (tab) {
    editor.CANCEL_PENDING_SIDEBAR_OPEN()
    editor.UPDATE_CURRENT_FILE(tab)
    return
  }
  const requestId = editor.BEGIN_SIDEBAR_OPEN(path, false)
  if (requestId != null) window.electron.ipcRenderer.send('mt::open-file', path, { preview: false, requestId })
}
</script>

<style scoped>
.sibling-files {
  height: 100%;
  overflow-y: auto;
  scrollbar-width: thin;
}
.directory {
  margin: 12px 9px 8px;
  font-size: 12px;
  color: var(--editorColor50);
}
.sibling-file {
  width: 100%;
  padding: 8px 9px;
  gap: 8px;
  justify-content: flex-start;
  font-size: 13px;
  border-radius: 6px;
}
.sibling-file:hover {
  background: var(--sideBarItemHoverBgColor);
}
.sibling-file[aria-current] {
  color: var(--themeColor);
  background: var(--themeColor10);
}
.sibling-file span,
.directory {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
