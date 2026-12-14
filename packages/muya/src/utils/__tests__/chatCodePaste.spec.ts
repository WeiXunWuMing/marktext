// @vitest-environment jsdom

import { describe, expect, it } from 'vitest';
import HtmlToMarkdown from '../../state/htmlToMarkdown';
import { normalizePastedHTML } from '../paste';

async function paste(html: string) {
    return new HtmlToMarkdown().generate(await normalizePastedHTML(html));
}

describe('chat code paste', () => {
    it('keeps prose, language, indentation, entities and newlines without the copy toolbar', async () => {
        const html = '<h2>示例</h2><pre><div>Python<button>复制代码</button></div>'
            + '<div><code class="hljs language-python"><span>if x &lt; 3:</span><br>    print(&quot;复制代码&quot;)</code></div>'
            + '</pre><p>完成</p>';
        expect(await paste(html)).toBe('## 示例\n\n```python\nif x < 3:\n    print("复制代码")\n```\n\n完成');
    });

    it('recognizes a sibling header with an icon button and highlighted text', async () => {
        const html = '<div><div>js<button aria-label="Copy code"></button></div>'
            + '<pre><code><span>const n = 1\n</span><span>run(n)</span></code></pre></div>';
        expect(await paste(html)).toBe('```js\nconst n = 1\nrun(n)\n```');
    });

    it('does not remove ordinary captions, buttons, examples or text matching the label', async () => {
        const html = '<div>Keep this paragraph <button>Copy</button></div>'
            + '<pre><code>Copy code</code></pre><pre><button>Run</button><code>demo</code></pre>';
        expect(await normalizePastedHTML(html)).toBe(html);
    });

    it('leaves a one-word caption and subsequent code alone', async () => {
        const html = '<div>Example<button>Copy</button></div><pre><code>1</code></pre>';
        expect(await normalizePastedHTML(html)).toBe(html);
    });

    it('ignores examples with several outputs', async () => {
        const html = '<pre><button>Copy</button><code>a</code> and <code>b</code></pre>';
        expect(await normalizePastedHTML(html)).toBe(html);
    });
});
