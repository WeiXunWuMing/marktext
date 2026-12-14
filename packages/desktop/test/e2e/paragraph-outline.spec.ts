import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { expect, test } from '@playwright/test'
import { clickMenuById, enterSourceMode, expectNoRendererErrors, launchWithMarkdown } from './helpers'

const note = Array.from({ length: 45 }, (_, index) => '任务 ' + (index + 1)).join('\n\n')

test('heading-free notes navigate in both editors without changing the file', async() => {
  const { app, page, filePath } = await launchWithMarkdown(note, {
    preferences: { theme: 'codex-ink', language: 'zh-CN' }, suppressErrorDialog: true
  })
  try {
    const entries = page.locator('.paragraph-jump')
    await expect(entries).toHaveCount(45)
    await entries.nth(34).click()
    await expect.poll(() => page.locator('.mu-editor').evaluate(el => el.scrollTop)).toBeGreaterThan(700)
    for (const id of ['claude-paper', 'codex-ink']) {
      await clickMenuById(app, id)
      await expect(page.locator('.reading-theme-toggle')).toHaveAccessibleName(id === 'codex-ink' ? /Claude Paper/ : /Codex Ink/)
      const colors = await page.locator('.document-outline').evaluate(el => {
        const style = getComputedStyle(el)
        return [style.borderRightColor, style.backgroundColor]
      })
      expect(colors[0]).not.toBe(colors[1])
    }
    await enterSourceMode(page, app)
    await entries.nth(38).click()
    await expect.poll(() => page.locator('.source-code').evaluate(el => el.scrollTop)).toBeGreaterThan(700)
    expect(await readFile(filePath, 'utf8')).toBe(note)
    await expectNoRendererErrors(app)
  } finally {
    await app.close()
  }
})

test('Files lists sibling notes and switches back to the selected document outline', async() => {
  const { app, page, filePath } = await launchWithMarkdown('今天\n\n明天', { suppressErrorDialog: true })
  try {
    const folder = dirname(filePath)
    await writeFile(join(folder, '会议记录.md'), '# 进度\n\n## 明天的安排')
    await writeFile(join(folder, 'image.png'), '')
    await mkdir(join(folder, 'not-a-note.md'))
    await page.locator('.outline-files-tab').click()
    const files = page.locator('.sibling-file')
    await expect(files).toHaveCount(2)
    await expect(page.locator('.sibling-file[aria-current]')).toHaveText('note.md')
    await files.filter({ hasText: '会议记录.md' }).click()
    await expect(page.locator('.sibling-file[aria-current]')).toHaveText('会议记录.md', { timeout: 12000 })
    await page.locator('.outline-title button').first().click()
    await expect(page.locator('.side-bar-toc .el-tree-node__label')).toHaveText(['进度', '明天的安排'])
    await page.locator('.outline-files-tab').click()
    await files.filter({ hasText: 'note.md' }).click()
    await page.locator('.outline-title button').first().click()
    await expect(page.locator('.paragraph-jump .excerpt')).toHaveText(['今天', '明天'])
    await expectNoRendererErrors(app)
  } finally {
    await app.close()
  }
})
