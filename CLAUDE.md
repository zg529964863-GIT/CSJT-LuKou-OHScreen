# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

城市交通路口设备管理触摸屏应用原型。纯前端 HTML/CSS/JS，无框架、无构建、无服务器。双击 `index.html` 即可运行。目标设备为 23 寸信控柜触摸屏，1920×1080 分辨率。

## 运行方式

```bash
# 直接在浏览器打开 index.html（Mac）
open index.html
# Windows — 双击 index.html 或在文件管理器中打开

# 或本地静态服务（解决某些字体加载问题）
npx serve .
# → 浏览器访问 http://localhost:3000
```

**验证方式：** 浏览器中操作完整流程：登录 → 路口列表 → 选择路口 → 连接设备 → 远程桌面 → 返回系统。同时检查亮色/暗色主题切换、最近连接持久化。

## 架构

### 多文件 Template 路由

不再是最初设想的单文件，而是分拆为独立文件加载：

```
index.html
├── css/style.css              # 所有样式（CSS 变量 + 组件 + 动效）
├── js/data/mock.js            # 模拟数据（INTERSECTIONS, DEVICE_TYPES, getDevices()）
├── js/pages/login.js          # renderLogin() + doLogin()
├── js/pages/intersections.js  # renderIntersections() + 过滤/刷新
├── js/pages/devices.js        # renderDevices() + 设备类型过滤
├── js/pages/recent.js         # renderRecent() + localStorage 读写
├── js/pages/settings.js       # renderSettings() + 主题/记录数
├── js/pages/remote.js         # renderRemote() + 计时器 + 悬浮球
└── js/app.js                  # App 核心对象: 路由、状态、init()
```

**关键设计：**
- `<template id="tpl-*">` 标签定义每个页面的 DOM 骨架，存放在 `index.html` 中
- `App.go(page)` 从模板克隆 DOM 后插入 `#content` 区域，然后调用对应的 `render*()` 函数
- 页面切换为纯 DOM 替换，无 URL 变化，无 History API
- CSS 类 `.glass-card` 和 `.status-{live|warn|offline}` 是基础组件

### 远程桌面特殊处理

远程桌面页面**替换整个 `document.body`**（而非仅 `#content`），因为是全屏覆盖体验，需要隐藏侧边栏和顶栏。

**从远程返回时的关键流程：**
1. `exitRemote()` 或 `disconnectRemote()` 调用 `App.rebuildShell()`
2. `rebuildShell()` 从 `#tpl-shell` 模板克隆重建整个 App Shell DOM
3. 通过 `App.bindShellEvents()` 重新绑定所有按钮/侧边栏事件
4. `App.go('devices')` 回到设备页

### 数据流

- **intersection 数据：** 全局 `INTERSECTIONS` 数组（`mock.js`），每个路口 8-20 个设备
- **设备数据：** `getDevices(intersectionId)` 函数动态生成，状态按规则分配
  - 本路口（NX-001-A）：前 2 个 connected，其余 pending
  - 其他 live 路口：全部 pending
  - warn 路口：约一半 pending，一半 offline
  - offline 路口：全部 offline
- **最近连接：** `localStorage['recent_connections']` — JSON 数组，读写通过 `recent.js` 中的函数
- **设置：** `localStorage['theme']` 和 `localStorage['max_recent']`
- **登录状态：** `sessionStorage['loggedIn']` — 会话级，关闭即退出

### 主题系统

CSS 变量在 `:root`（暗色）和 `[data-theme="light"]`（亮色）之间切换。所有颜色引用使用 `var(--xxx)` 形式。切换通过 `document.documentElement.setAttribute('data-theme', theme)` 实现。

### 状态指示器

三种状态点动效：LIVE（`#00E5A0` 脉冲发光）、WARN（`#FFBE2E` 呼吸闪烁）、OFFLINE（`#FF5F5F` 半透明无动效）。

## 向 App 添加功能时的注意事项

- 所有全局函数（如 `filterStatus`、`renderIntersections`）暴露在 `window` 上，因为模板中通过 `onclick` 直接调用
- `App.state.filters` 保存页面间共享的筛选状态
- 新增页面需要：1) 在 `index.html` 添加 `<template id="tpl-*">` 2) 创建对应的 `js/pages/*.js` 3) 在 `index.html` 添加 `<script>` 引用 4) 在 `App.go()` 中添加路由分发
- 按钮触摸反馈：`glass-card` 的 `:active` 伪类带 `scale(0.98)`；按钮带 `scale(0.97)`
- 卡片使用 `.no-click` 类禁止点击态缩放的卡片（如设备卡片本身不可点击，按钮在内部）

## localStorage 键名

| 键 | 内容 | 默认值 |
|----|------|--------|
| `theme` | `"dark"` 或 `"light"` | `"dark"` |
| `recent_connections` | JSON 数组（最近连接设备） | `[]`（首次自动填充） |
| `max_recent` | 最大记录数字符串 | `"20"` |
