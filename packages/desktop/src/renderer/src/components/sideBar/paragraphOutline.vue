<template>
  <div
    ref="panel"
    class="paragraph-outline"
  >
    <div
      v-if="entries.length && file?.filename"
      class="outline-filename"
    >
      {{ file.filename }}
    </div>
    <p
      v-if="!entries.length"
      class="outline-empty"
      role="status"
    >
      {{ t('sideBar.toc.empty') }}
    </p>
    <button
      v-for="(entry, index) in entries"
      :key="index"
      class="plain-button paragraph-jump"
      type="button"
      :aria-current="selected === index ? 'location' : undefined"
      @click="jump(entry, index)"
    >
      <span class="number">{{ String(index + 1).padStart(2, '0') }}</span>
      <span class="excerpt">{{ entry.label }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useEditorStore } from '@/store/editor'
import { usePreferencesStore } from '@/store/preferences'
import bus from '@/bus'

interface ParagraphEntry {
  label: string
  target: HTMLElement | number
}

const { t } = useI18n()
const props = defineProps<{ visible?: boolean }>()
const editor = useEditorStore()
const preferences = usePreferencesStore()
const file = computed(() => editor.currentFile)
const source = computed(() => preferences.sourceCode && !file.value?.readOnly)
const panel = ref<HTMLElement>()
const entries = shallowRef<ParagraphEntry[]>([])
const selected = ref(-1)
let frame = 0

const refresh = (): void => {
  const items: ParagraphEntry[] = []
  const add = (text: string, target: HTMLElement | number): void => {
    const label = text.trimStart().split('\n', 1)[0].trim().slice(0, 80)
    if (label) items.push({ label, target })
  }

  if (source.value) {
    const lines = file.value?.markdown.split('\n') ?? []
    lines.forEach((text, index) => {
      if (!index || !lines[index - 1].trim()) add(text, index)
    })
  } else {
    // Use the live blocks so inline formatting, wrapped lines and lists never shift a jump target.
    const root = panel.value?.closest('.editor-with-tabs')?.querySelector('.mu-container')
    const blocks = root?.querySelectorAll<HTMLElement>(':scope > :not(ul, ol), :scope > :is(ul, ol) > li')
    for (const block of blocks ?? []) {
      const content = block.querySelector('.mu-codeblock-content, .mu-content:not(.mu-language-input)')
      add(content?.textContent ?? block.textContent ?? '', block)
    }
  }
  entries.value = items
  selected.value = -1
}

watch([() => file.value?.id, () => file.value?.markdown, () => props.visible, source, () => editor.listToc],
  () => {
    cancelAnimationFrame(frame)
    if (props.visible !== false) frame = requestAnimationFrame(refresh)
  }, { immediate: true, flush: 'post' })
onBeforeUnmount(() => cancelAnimationFrame(frame))

const jump = (entry: ParagraphEntry, index: number): void => {
  selected.value = index
  if (typeof entry.target === 'number') bus.emit('scroll-to-source-paragraph', entry.target)
  else bus.emit('scroll-to-paragraph', entry.target)
}
</script>

<style scoped>
.paragraph-outline {
  overflow-y: auto;
  scrollbar-width: thin;
}
.outline-filename {
  margin: 12px 9px 8px;
  font-size: 12px;
  color: var(--editorColor50);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.paragraph-jump {
  display: flex;
  justify-content: flex-start;
  align-items: baseline;
  width: 100%;
  gap: 10px;
  padding: 7px 9px;
  border-radius: 6px;
  text-align: left;
  line-height: 1.5;
  font-size: 14px;
}
.paragraph-jump:hover {
  background: var(--sideBarItemHoverBgColor);
}
.paragraph-jump[aria-current] {
  color: var(--themeColor);
  background: var(--themeColor10);
}
.number {
  color: var(--editorColor50);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.excerpt {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.side-bar-toc-wordwrap .excerpt {
  white-space: normal;
  overflow-wrap: anywhere;
}
</style>
