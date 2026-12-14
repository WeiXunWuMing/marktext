# 从一段对话到一篇笔记

把讨论中的**关键结论**写在开头，保留能复现结果的参数和命令。用 `Markdown` 整理，方便下一次查找和修改。

> 在标题栏点击月亮或太阳，切换 Claude Paper 和 Codex Ink。两种排版共用同一份原文。

## 给视频做一次交付前检查

| 项目 | 检查内容 | 状态 |
| :--- | :--- | :--- |
| 画面 | 分辨率与构图 | 已确认 |
| 声音 | 人声、配乐与环境音 | 待复听 |
| 字幕 | 专有名词与时间轴 | 待校对 |

## 留下可复用的代码

```javascript
// 取出尚未完成的检查项
const items = [
  { name: '画面', done: true },
  { name: '声音', done: false },
  { name: '字幕', done: false }
]
const pending = items.filter(item => !item.done)
console.log(`还有 ${pending.length} 项待检查`)
```

- [x] 整理文档
- [ ] 确认交付版本
