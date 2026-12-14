import { expect, test } from '@playwright/test'
import { expectNoRendererErrors, launchWithMarkdown } from './helpers'

const documentText = [
  'https://example.org/start',
  '地址：https://example.org/login?x=1&y=2，点击登录。',
  '本地服务：http://127.0.0.1:8080/admin',
  '备用地址：\nhttps://example.org/a%20b',
  '[](https://example.org/empty)',
  '[说明](https://example.org/help)'
].join('\n\n')

test('Ctrl-click opens each web link once and ordinary clicks stay in the editor', async() => {
  const { app, page } = await launchWithMarkdown(documentText, { suppressErrorDialog: true })
  try {
    // Intercept the OS handoff so the test never opens an external browser.
    await app.evaluate(({ shell }) => {
      const opened: string[] = []
      Reflect.set(globalThis, 'openedUrls', opened)
      shell.openExternal = async(url) => { opened.push(url) }
    })
    const openedUrls = () => app.evaluate(() => Reflect.get(globalThis, 'openedUrls'))
    const modifier = process.platform === 'darwin' ? 'Meta' : 'Control'
    const links = page.locator('a.mu-auto-link-extension, a.mu-no-text-link, span.mu-link')
    const expected: string[] = []
    await links.first().click()
    expect(await openedUrls()).toEqual([])
    for (const [label, href] of [
      ['https://example.org/start', 'https://example.org/start'],
      ['说明', 'https://example.org/help'],
      ['https://example.org/empty', 'https://example.org/empty'],
      ['https://example.org/login?x=1&y=2', 'https://example.org/login?x=1&y=2'],
      ['http://127.0.0.1:8080/admin', 'http://127.0.0.1:8080/admin'],
      ['https://example.org/a%20b', 'https://example.org/a%20b']
    ]) {
      const link = links.filter({ hasText: label })
      await expect(link).toHaveText(label)
      await link.click({ modifiers: [modifier] })
      expected.push(href)
      await expect.poll(openedUrls).toEqual(expected)
    }
    await page.locator('span.mu-link').click()
    const destination = page.locator('span.mu-link-in-bracket')
    await expect(destination).toHaveText('https://example.org/help')
    await destination.click({ modifiers: [modifier] })
    await expect.poll(openedUrls).toEqual([...expected, 'https://example.org/help'])
    await expectNoRendererErrors(app)
  } finally {
    await app.close()
  }
})
