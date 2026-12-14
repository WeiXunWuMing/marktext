import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import type { Page } from 'playwright'
import {
  clickMenuById, expectNoRendererErrors, launchElectron, launchWithMarkdown, placeCaretInEditor,
  sendIpcToRenderer
} from './helpers'

const paste = async(page: Page, contents: Record<string, string>): Promise<void> => {
  await page.evaluate((contents) => {
    const data = new DataTransfer()
    for (const [type, value] of Object.entries(contents)) data.setData(type, value)
    document.querySelector('.mu-editor')?.dispatchEvent(new ClipboardEvent('paste', {
      clipboardData: data, bubbles: true, cancelable: true
    }))
  }, contents)
}

test('chat code survives theme changes, copy, save and reopening', async() => {
  const { app, page, filePath } = await launchWithMarkdown('\n', {
    preferences: { theme: 'claude-paper', followSystemTheme: false, language: 'zh-CN' },
    suppressErrorDialog: true
  })
  const source = 'const n = 1\n  log(n)'
  try {
    await placeCaretInEditor(page)
    await paste(page, {
      'text/plain': '示例\njs 复制代码\n' + source,
      'text/html': '<h2>示例</h2><pre><div>js<button>复制代码</button></div><div><code>' + source + '</code></div></pre>'
    })
    const block = page.locator('.mu-code-block')
    await expect(block.locator('.mu-codeblock-content')).toHaveText(source, { useInnerText: true })
    await expect(block.locator('.mu-language-input')).toHaveText('js')
    const toggle = page.locator('.reading-theme-toggle')
    await expect(toggle).toHaveAccessibleName(/Codex Ink/)
    await toggle.click()
    await expect(page.locator('body')).toHaveClass(/\bdark\b/)
    await expect(toggle).toHaveAccessibleName(/Claude Paper/)
    await toggle.click()
    await expect(page.locator('body')).not.toHaveClass(/\bdark\b/)
    await clickMenuById(app, 'codex-ink')
    await expect(page.locator('body')).toHaveClass(/\bdark\b/)
    await clickMenuById(app, 'claude-paper')
    await expect(page.locator('body')).not.toHaveClass(/\bdark\b/)

    await app.evaluate(({ clipboard }) => {
      clipboard.writeText = async(text) => {
        Object.assign(globalThis, { copiedSource: text })
      }
    })
    const button = block.locator('.mu-code-copy')
    await expect(button).toHaveCSS('opacity', '1')
    await button.click()
    await expect(button).toHaveClass(/mu-copy-success/)
    expect(await app.evaluate(() => Reflect.get(globalThis, 'copiedSource'))).toBe(source)
    await sendIpcToRenderer(app, 'mt::editor-ask-file-save')
    await expect.poll(() => readFileSync(filePath, 'utf8').replace(/\r/g, '').trim())
      .toBe('## 示例\n\n```js\n' + source + '\n```')
    await expectNoRendererErrors(app)
  } finally {
    await app.close()
  }

  const reopened = await launchElectron([filePath], { preferences: { theme: 'codex-ink' } })
  try {
    await expect(reopened.page.locator('.mu-codeblock-content')).toHaveText(source)
    await expect(reopened.page.locator('.mu-container h2')).toContainText('示例')
  } finally {
    await reopened.app.close()
  }
})

test('a Markdown clipboard representation takes priority over rendered chat HTML', async() => {
  const { app, page } = await launchWithMarkdown('\n')
  try {
    await placeCaretInEditor(page)
    await paste(page, {
      'text/plain': '待办',
      'text/html': '<div>待办<button>Copy</button></div>',
      'text/markdown': '## 待办\n\n- [ ] 复核'
    })
    await expect(page.locator('.mu-container h2')).toContainText('待办')
    await expect(page.locator('.mu-task-list-item')).toContainText('复核')
    await expect(page.locator('.mu-container')).not.toContainText('Copy')
  } finally {
    await app.close()
  }
})
