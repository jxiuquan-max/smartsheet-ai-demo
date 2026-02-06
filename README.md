# SmartSheet AI

AI 驱动的表格交互 Demo：展示修订 Diff 视图与确认（Review）流程。

## 技术栈

- Next.js 14 (App Router)
- Tailwind CSS
- Lucide React
- Shadcn/UI 风格组件 (Button, Card, Input)

## 本地运行

```bash
npm install
npm run dev
```

在浏览器打开 [http://localhost:3000](http://localhost:3000)。

## 功能说明

1. **表格 (Canvas)**：初始为带“脏数据”的销售表（无货币符号、空值、大小写不统一）。
2. **指令栏 (Command Bar)**：表格下方 Spotlight 风格输入框，输入任意内容后点击「执行」触发模拟 AI 处理。
3. **In-Situ Diff**：执行后进入修订模式——修改处淡绿背景、删除线/新增高亮；悬停显示「原值 → AI 建议」；每格可 [√] [×] 单点采纳/拒绝。
4. **底部工具栏**：显示「AI 修改了 N 个单元格」，提供「全部采纳」「全部取消」。

## 模拟逻辑（硬编码）

- 销售额列数字前加 `¥`
- 空值填充为「待确认」
- 商品名统一为首字母大写
