# 鸿蒙路口智慧屏 - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个纯 HTML 单文件的交通路口设备管理应用，支持本地双击运行，纯触摸操作，暗色/亮色双主题，模拟 10 个广州科学城路口、每路口 10-20 个设备的数据管理与远程连接示意。

**Architecture:** 单文件 index.html，所有页面内联在 `<template>` 标签中，JS 动态路由切换，无白屏，`file://` 协议兼容，localStorage 持久化设置和最近连接记录。

**Tech Stack:** 原生 HTML/CSS/JavaScript（无框架、无依赖），D-DIN 字体，CSS 变量双主题。

---

## 前置说明：测试策略
由于这是一个纯前端交互 Demo，无传统单元测试，**每个任务以「浏览器双击打开验证」作为验收标准**：
- 视觉验证：元素存在、布局正确、样式符合设计
- 交互验证：点击/切换等操作符合预期
- 边界验证：状态切换、空场景等

---

## Task 1: 项目骨架 & 主题系统
搭建单文件基础架构、CSS 变量主题系统、响应式缩放。

**Files:**
- Create: `index.html`

- [ ] **Step 1: 初始化文件头部**

```html
<!DOCTYPE html>
<html lang="zh-CN" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=1920, initial-scale=1.0">
<title>鸿蒙路口智慧屏</title>
<style>
  /* D-DIN 字体 - 通过 unicode-range 只应用到数字和英文 */
  @font-face {
    font-family: 'D-DIN';
    src: url('fonts/D-DIN.otf') format('opentype');
    font-weight: 400;
    font-style: normal;
    font-display: swap;
    unicode-range: U+0030-0039, U+002E, U+003A, U+002D, U+0041-005A, U+0061-007A;
  }
  @font-face {
    font-family: 'D-DIN';
    src: url('fonts/D-DIN-Bold.otf') format('opentype');
    font-weight: 700;
    font-style: normal;
    font-display: swap;
    unicode-range: U+0030-0039, U+002E, U+003A, U+002D, U+0041-005A, U+0061-007A;
  }

  /* 主题变量 - 暗色 (默认) */
  :root {
    --bg-primary: #05060F;
    --bg-secondary: rgba(255,255,255,0.025);
    --glass-bg: linear-gradient(145deg, rgba(255,255,255,0.07), rgba(255,255,255,0.02));
    --glass-inner-bg: rgba(255,255,255,0.025);
    --glass-border: rgba(255,255,255,0.1);
    --glass-border-subtle: rgba(255,255,255,0.05);
    --glass-highlight: rgba(255,255,255,0.2);
    --surface: rgba(255,255,255,0.03);
    --text-primary: rgba(255,255,255,0.98);
    --text-secondary: rgba(255,255,255,0.65);
    --text-tertiary: rgba(255,255,255,0.35);
    --accent: #5B8DEF;
    --accent-glow: rgba(91,141,239,0.4);
    --accent-gradient: linear-gradient(135deg, #5B8DEF 0%, #8B5CF6 100%);
    --live: #00E5A0;
    --live-glow: rgba(0,229,160,0.5);
    --warn: #FFBE2E;
    --warn-glow: rgba(255,190,46,0.4);
    --off: #FF5F5F;
    --off-glow: rgba(255,95,95,0.3);
    --divider: rgba(255,255,255,0.08);
    --divider-subtle: rgba(255,255,255,0.05);
  }

  /* 亮色主题 */
  [data-theme="light"] {
    --bg-primary: #F7F8FA;
    --bg-secondary: rgba(0,0,0,0.015);
    --glass-bg: linear-gradient(145deg, rgba(255,255,255,0.95), rgba(255,255,255,0.7));
    --glass-inner-bg: rgba(0,0,0,0.015);
    --glass-border: rgba(0,0,0,0.07);
    --glass-border-subtle: rgba(0,0,0,0.04);
    --glass-highlight: rgba(0,0,0,0.06);
    --surface: rgba(0,0,0,0.02);
    --text-primary: rgba(0,0,0,0.92);
    --text-secondary: rgba(0,0,0,0.55);
    --text-tertiary: rgba(0,0,0,0.28);
    --accent: #4A7ADE;
    --accent-glow: rgba(74,122,222,0.3);
    --accent-gradient: linear-gradient(135deg, #4A7ADE 0%, #7C6AED 100%);
    --live: #00C98A;
    --live-glow: rgba(0,201,138,0.4);
    --warn: #E5A80F;
    --warn-glow: rgba(229,168,15,0.35);
    --off: #E54545;
    --off-glow: rgba(229,69,69,0.25);
    --divider: rgba(0,0,0,0.06);
    --divider-subtle: rgba(0,0,0,0.03);
  }

  /* Reset & Base */
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: 'D-DIN', -apple-system, 'PingFang SC', 'SF Pro Display', 'Microsoft YaHei', sans-serif;
    background: var(--bg-primary);
    color: var(--text-primary);
    -webkit-font-smoothing: antialiased;
    transition: background 0.3s ease, color 0.3s ease;
  }

  /* App Shell - 基础布局 */
  #app { width: 100vw; height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
  .topbar {
    height: 60px; padding: 0 24px; flex-shrink: 0; z-index: 10;
    display: flex; align-items: center; justify-content: space-between;
    background: rgba(5,6,15,0.7);
    backdrop-filter: blur(40px) saturate(1.4);
    border-bottom: 1px solid var(--divider-subtle);
  }
  .topbar-left { display: flex; align-items: center; gap: 14px; }
  .topbar-logo { height: 20px; }
  .topbar-title { font-size: 18px; font-weight: 700; letter-spacing: 3px; }
  .topbar-right { display: flex; align-items: center; gap: 10px; }
  .topbar-btn {
    width: 34px; height: 34px; border-radius: 10px; cursor: pointer;
    background: var(--surface); border: 1px solid var(--glass-border-subtle);
    display: flex; align-items: center; justify-content: center;
    color: var(--text-secondary);
  }
  .topbar-avatar {
    width: 26px; height: 26px; border-radius: 50%;
    background: var(--accent-gradient);
    display: flex; align-items: center; justify-content: center;
    color: #fff; font-size: 12px;
  }

  .app-body { display: flex; flex: 1; overflow: hidden; }

  /* 侧边栏 */
  .sidebar {
    width: 200px; padding: 16px 12px; display: flex; flex-direction: column;
    gap: 6px; flex-shrink: 0;
    background: rgba(5,6,15,0.5); backdrop-filter: blur(20px);
    border-right: 1px solid var(--divider-subtle);
  }
  .sidebar-item {
    display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-radius: 14px;
    cursor: pointer; color: var(--text-tertiary);
    font-size: 14px; font-weight: 500; letter-spacing: 0.5px;
    transition: all 0.25s ease;
  }
  .sidebar-item svg { width: 22px; height: 22px; stroke: currentColor; fill: none; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
  .sidebar-item.active {
    background: var(--accent-gradient);
    color: #fff;
    box-shadow: 0 4px 16px rgba(91,141,239,0.2);
  }
  .sidebar-spacer { flex: 1; }

  /* 内容区 */
  .content-area { flex: 1; padding: 24px 28px; overflow-y: auto; }

  /* 通用组件: 玻璃卡片 */
  .glass-card {
    background: var(--glass-bg);
    backdrop-filter: blur(40px) saturate(1.5);
    border: 1px solid var(--glass-border);
    border-radius: 20px; padding: 22px; cursor: pointer;
    position: relative; overflow: hidden;
    transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .glass-card::before {
    content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px;
    background: linear-gradient(90deg, transparent 10%, var(--glass-highlight) 50%, transparent 90%);
  }
  .glass-card::after {
    content: ''; position: absolute; top: -50%; left: -50%; width: 200%; height: 200%;
    background: radial-gradient(ellipse at 30% 20%, var(--accent-glow) 0%, transparent 60%);
    pointer-events: none; opacity: 0; transition: opacity 0.3s;
  }
  .glass-card:active { transform: scale(0.98); border-color: var(--accent); }
  .glass-card:active::after { opacity: 0.15; }

  /* 内卡片 */
  .inner-card {
    background: var(--glass-inner-bg);
    border: 1px solid var(--glass-border-subtle);
    border-radius: 12px; padding: 12px 14px;
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
  }
  .info-col { display: flex; flex-direction: column; gap: 4px; flex: 1; }
  .info-label { font-size: 9px; letter-spacing: 1.5px; color: var(--text-tertiary); text-transform: uppercase; font-weight: 500; }
  .info-value { font-size: 12px; color: var(--text-primary); font-weight: 500; }
  .info-divider { width: 1px; align-self: stretch; background: var(--divider-subtle); }

  /* 按钮 */
  .btn {
    padding: 11px 16px; border-radius: 12px; border: none; cursor: pointer;
    font-size: 13px; font-weight: 600; letter-spacing: 0.5px;
    transition: all 0.25s ease; position: relative; overflow: hidden;
  }
  .btn::before {
    content: ''; position: absolute; top: 0; left: 0; right: 0; height: 50%;
    background: linear-gradient(180deg, rgba(255,255,255,0.12), transparent);
  }
  .btn-primary {
    background: var(--accent-gradient); color: #fff;
    box-shadow: 0 4px 16px rgba(91,141,239,0.25);
  }
  .btn-warn {
    background: rgba(255,190,46,0.08); color: var(--warn);
    border: 1px solid rgba(255,190,46,0.25);
  }
  .btn-muted {
    background: var(--surface); color: var(--text-tertiary);
    border: 1px solid var(--glass-border-subtle);
  }
  .btn:active { transform: scale(0.97); }

  /* 状态指示器 */
  .status { display: inline-flex; align-items: center; gap: 7px; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; padding: 4px 10px; border-radius: 8px; }
  .status-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
  .status-live { color: var(--live); background: rgba(0,229,160,0.08); }
  .status-live .status-dot { background: var(--live); box-shadow: 0 0 6px var(--live), 0 0 14px var(--live-glow); animation: pulse 2s ease-in-out infinite; }
  .status-warn { color: var(--warn); background: rgba(255,190,46,0.08); }
  .status-warn .status-dot { background: var(--warn); box-shadow: 0 0 6px var(--warn); animation: breathe 2.5s ease-in-out infinite; }
  .status-offline { color: var(--off); background: rgba(255,95,95,0.06); opacity: 0.7; }
  .status-offline .status-dot { background: var(--off); }
  @keyframes pulse {
    0%,100% { box-shadow: 0 0 6px var(--live), 0 0 14px var(--live-glow); }
    50% { box-shadow: 0 0 10px var(--live), 0 0 28px var(--live-glow); }
  }
  @keyframes breathe {
    0%,100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.5; transform: scale(0.8); }
  }

  /* 本地路口徽章 */
  .local-badge {
    font-size: 10px; padding: 3px 10px; border-radius: 6px; font-weight: 600;
    background: var(--accent-gradient); color: #fff; letter-spacing: 0.5px;
  }

  /* 过滤标签 */
  .filter-bar { display: flex; align-items: center; gap: 8px; margin-bottom: 20px; flex-wrap: wrap; }
  .filter-tag {
    padding: 8px 16px; border-radius: 20px; font-size: 12px; cursor: pointer;
    background: var(--surface); border: 1px solid var(--glass-border-subtle);
    color: var(--text-tertiary); transition: all 0.3s; letter-spacing: 0.5px;
  }
  .filter-tag.active { background: var(--accent-gradient); border-color: transparent; color: #fff; box-shadow: 0 4px 16px rgba(91,141,239,0.2); }

  /* 页面过渡 */
  .page-view { animation: fadeIn 0.25s ease; }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
</style>
</head>
<body>
<div id="app">
  <!-- 顶栏 -->
  <div class="topbar">
    <div class="topbar-left">
      <img class="topbar-logo" src="交鸿logo.png" alt="Logo">
      <span class="topbar-title">鸿蒙路口智慧屏</span>
    </div>
    <div class="topbar-right">
      <div class="topbar-btn" onclick="App.toggleTheme()" title="切换主题">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
        </svg>
      </div>
      <div class="topbar-avatar">A</div>
    </div>
  </div>
  <div class="app-body">
    <!-- 侧边栏 -->
    <div class="sidebar">
      <div class="sidebar-item active" data-page="intersections" onclick="App.go('intersections')">
        <svg><circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4m-7.07-2.93 2.83-2.83m8.48-8.48 2.83-2.83M2 12h4m12 0h4M4.93 4.93l2.83 2.83m8.48 8.48 2.83 2.83"/></svg>
        路口感知
      </div>
      <div class="sidebar-item" data-page="recent" onclick="App.go('recent')">
        <svg><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        最近连接
      </div>
      <div class="sidebar-item" data-page="settings" onclick="App.go('settings')">
        <svg><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        系统设置
      </div>
      <div class="sidebar-spacer"></div>
      <div class="sidebar-item" onclick="App.logout()">
        <svg><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        退出登录
      </div>
    </div>
    <!-- 内容挂载点 -->
    <div class="content-area" id="content"></div>
  </div>
</div>

<!-- 模板: 路口感知列表 -->
<template id="tpl-intersections">
  <div class="page-view">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;">
      <div>
        <h2 style="font-size:20px;font-weight:700;letter-spacing:1px;">路口感知</h2>
        <p style="font-size:12px;color:var(--text-tertiary);margin-top:4px;">扫描发现周边路口 · 共 <span id="total-intersections">0</span> 个路口</p>
      </div>
      <button class="btn btn-muted" onclick="App.refreshIntersections()" style="display:flex;align-items:center;gap:6px;">
        <svg style="width:14px;height:14px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
        </svg>
        重新扫描
      </button>
    </div>
    <div class="filter-bar">
      <div class="filter-tag active" onclick="App.filterStatus('all')">全部</div>
      <div class="filter-tag" style="color:var(--live);border-color:rgba(0,229,160,0.2);" onclick="App.filterStatus('live')">● LIVE</div>
      <div class="filter-tag" style="color:var(--warn);border-color:rgba(255,190,46,0.2);" onclick="App.filterStatus('warn')">● WARN</div>
      <div class="filter-tag" style="color:var(--off);border-color:rgba(255,95,95,0.2);" onclick="App.filterStatus('offline')">● OFFLINE</div>
    </div>
    <div id="intersection-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;">
      <!-- 路口卡片通过 JS 渲染 -->
    </div>
  </div>
</template>

<!-- 模板: 路口设备页 -->
<template id="tpl-devices">
  <div class="page-view">
    <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px;padding-bottom:16px;border-bottom:1px solid var(--divider-subtle);">
      <div class="btn btn-muted" onclick="App.go('intersections')" style="width:40px;height:40px;display:flex;align-items:center;justify-content:center;padding:0;">
        <svg style="width:16px;height:16px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </div>
      <h2 id="device-intersection-name" style="font-size:20px;font-weight:700;letter-spacing:1px;">路口名称</h2>
      <span id="device-intersection-id" class="info-value" style="font-family:'D-DIN', sans-serif;">ID</span>
      <div id="device-intersection-status" class="status status-live" style="margin-left:auto;">
        <span class="status-dot"></span>LIVE
      </div>
    </div>
    <div class="filter-bar" id="device-type-filters">
      <div class="filter-tag active" onclick="App.filterDeviceType('all')">全部</div>
      <div class="filter-tag" onclick="App.filterDeviceType('controller')">信号控制机</div>
      <div class="filter-tag" onclick="App.filterDeviceType('radar')">雷视一体机</div>
      <div class="filter-tag" onclick="App.filterDeviceType('signal')">信号灯</div>
      <div class="filter-tag" onclick="App.filterDeviceType('ai')">AI视频检测器</div>
      <div class="filter-tag" onclick="App.filterDeviceType('camera')">卡口电警</div>
      <div class="filter-tag" onclick="App.filterDeviceType('display')">交通诱导屏</div>
    </div>
    <div id="device-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;">
      <!-- 设备卡片通过 JS 渲染 -->
    </div>
  </div>
</template>

<!-- 模板: 最近连接页 -->
<template id="tpl-recent">
  <div class="page-view">
    <div style="margin-bottom:24px;">
      <h2 style="font-size:20px;font-weight:700;letter-spacing:1px;">最近连接</h2>
      <p style="font-size:12px;color:var(--text-tertiary);margin-top:4px;">最近操作的设备记录 · 共 <span id="total-recent">0</span> 条</p>
    </div>
    <div id="recent-groups">
      <!-- 按路口分组渲染 -->
    </div>
    <div id="recent-empty" style="display:none;text-align:center;padding:60px 20px;color:var(--text-tertiary);">
      暂无最近连接记录
    </div>
  </div>
</template>

<!-- 模板: 系统设置页 -->
<template id="tpl-settings">
  <div class="page-view" style="max-width:600px;">
    <h2 style="font-size:20px;font-weight:700;letter-spacing:1px;margin-bottom:24px;">系统设置</h2>

    <div class="glass-card" style="cursor:default;">
      <h3 style="font-size:14px;font-weight:600;margin-bottom:18px;color:var(--text-secondary);">外观设置</h3>
      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 0;border-bottom:1px solid var(--divider-subtle);">
        <span style="font-size:14px;color:var(--text-secondary);">主题模式</span>
        <div style="display:flex;gap:4px;background:var(--surface);border-radius:12px;padding:4px;border:1px solid var(--glass-border-subtle);">
          <button id="theme-light" class="theme-btn" onclick="App.setTheme('light')" style="padding:8px 16px;border-radius:8px;border:none;background:transparent;color:var(--text-tertiary);cursor:pointer;font-size:13px;">☀️ 亮色</button>
          <button id="theme-dark" class="theme-btn active" onclick="App.setTheme('dark')" style="padding:8px 16px;border-radius:8px;border:none;background:var(--accent-gradient);color:#fff;cursor:pointer;font-size:13px;box-shadow:0 2px 8px rgba(91,141,239,0.2);">🌙 暗色</button>
        </div>
      </div>
    </div>

    <div class="glass-card" style="cursor:default;margin-top:14px;">
      <h3 style="font-size:14px;font-weight:600;margin-bottom:18px;color:var(--text-secondary);">连接记录</h3>
      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 0;border-bottom:1px solid var(--divider-subtle);">
        <span style="font-size:14px;color:var(--text-secondary);">最大记录数</span>
        <div style="display:flex;align-items:center;gap:8px;">
          <button class="btn btn-muted" onclick="App.adjustMaxRecent(-1)" style="width:34px;height:34px;padding:0;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:bold;">−</button>
          <span id="max-recent-value" style="font-size:15px;font-weight:700;min-width:48px;text-align:center;">20</span>
          <button class="btn btn-muted" onclick="App.adjustMaxRecent(1)" style="width:34px;height:34px;padding:0;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:bold;">+</button>
        </div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 0;">
        <span style="font-size:14px;color:var(--text-secondary);">清空连接记录</span>
        <button class="btn" onclick="App.clearRecent()" style="background:rgba(255,95,95,0.08);color:var(--off);border:1px solid rgba(255,95,95,0.2);">🗑️ 清空所有记录</button>
      </div>
    </div>

    <div class="glass-card" style="cursor:default;margin-top:14px;">
      <h3 style="font-size:14px;font-weight:600;margin-bottom:18px;color:var(--text-secondary);">关于系统</h3>
      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 0;border-bottom:1px solid var(--divider-subtle);">
        <span style="font-size:14px;color:var(--text-secondary);">系统名称</span>
        <span style="font-size:13px;color:var(--text-tertiary);">鸿蒙路口智慧屏</span>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 0;">
        <span style="font-size:14px;color:var(--text-secondary);">版本号</span>
        <span style="font-size:13px;color:var(--text-tertiary);">v1.0.0</span>
      </div>
    </div>
  </div>
</template>

<!-- 模板: 登录页 -->
<template id="tpl-login">
  <div style="width:100vw;height:100vh;background:var(--bg-primary);position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;">
    <!-- 背景 Orb -->
    <div style="position:absolute;top:10%;left:5%;width:400px;height:400px;background:var(--accent-glow);border-radius:50%;filter:blur(80px);animation:orbFloat 12s ease-in-out infinite alternate;"></div>
    <div style="position:absolute;bottom:10%;right:15%;width:300px;height:300px;background:rgba(139,108,246,0.08);border-radius:50%;filter:blur(80px);animation:orbFloat 15s ease-in-out infinite alternate 2s;"></div>
    <div style="position:absolute;top:50%;left:60%;width:200px;height:200px;background:var(--live-glow);border-radius:50%;filter:blur(80px);animation:orbFloat 10s ease-in-out infinite alternate 4s;"></div>
    <!-- 网格纹理 -->
    <div style="position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,0.015) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.015) 1px,transparent 1px);background-size:80px 80px;"></div>

    <div class="glass-card" style="width:420px;cursor:default;padding:48px 44px;">
      <div style="text-align:center;margin-bottom:16px;">
        <img src="交鸿logo.png" alt="Logo" style="height:28px;">
      </div>
      <h1 style="text-align:center;font-size:26px;font-weight:700;margin:20px 0 4px;letter-spacing:4px;background:linear-gradient(135deg,#fff 30%,rgba(255,255,255,0.7));-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;color:transparent;">鸿蒙路口智慧屏</h1>
      <p style="text-align:center;font-size:11px;color:var(--text-tertiary);margin-bottom:36px;letter-spacing:2px;text-transform:uppercase;">Intersection Intelligent Management</p>

      <div style="margin-bottom:18px;">
        <label style="display:block;font-size:11px;color:var(--text-tertiary);margin-bottom:8px;letter-spacing:1px;text-transform:uppercase;">用户名</label>
        <input id="login-username" type="text" value="admin" placeholder="请输入用户名" style="width:100%;padding:14px 18px;border-radius:14px;background:var(--surface);border:1px solid var(--glass-border-subtle);color:var(--text-primary);font-size:15px;outline:none;transition:all 0.3s;">
      </div>
      <div style="margin-bottom:18px;">
        <label style="display:block;font-size:11px;color:var(--text-tertiary);margin-bottom:8px;letter-spacing:1px;text-transform:uppercase;">密码</label>
        <input id="login-password" type="password" value="admin" placeholder="请输入密码" style="width:100%;padding:14px 18px;border-radius:14px;background:var(--surface);border:1px solid var(--glass-border-subtle);color:var(--text-primary);font-size:15px;outline:none;transition:all 0.3s;">
      </div>
      <button class="btn btn-primary" onclick="App.login()" style="width:100%;margin-top:16px;">登 录</button>
    </div>
  </div>
</template>

<!-- 模板: 远程桌面 -->
<template id="tpl-remote">
  <div style="width:100vw;height:100vh;background:var(--bg-primary);position:relative;overflow:hidden;display:flex;flex-direction:column;">
    <!-- 顶栏 -->
    <div class="topbar" style="background:rgba(5,6,15,0.8);">
      <div class="topbar-left">
        <img class="topbar-logo" src="交鸿logo.png" alt="Logo">
        <span id="remote-device-name" style="font-size:14px;font-weight:600;">设备名称</span>
        <span id="remote-device-ip" style="font-size:12px;color:var(--text-tertiary);font-family:'D-DIN',sans-serif;">192.168.1.101</span>
      </div>
      <div style="font-size:12px;color:var(--text-tertiary);">
        <span style="color:var(--live);">● 已连接</span>
        &nbsp;·&nbsp;
        连接时长 <span id="remote-timer" style="font-family:'D-DIN',sans-serif;">00:00</span>
      </div>
    </div>

    <!-- 4 宫格面板 -->
    <div style="flex:1;padding:20px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:14px;">
      <!-- 左上: 信号相位 -->
      <div class="glass-card" style="cursor:default;">
        <h3 style="font-size:14px;font-weight:600;margin-bottom:16px;color:var(--text-secondary);">信号相位状态</h3>
        <p style="font-size:12px;color:var(--text-tertiary);margin-bottom:8px;">当前相位 · 南北直行</p>
        <div style="display:flex;gap:14px;margin-bottom:16px;">
          <div style="width:48px;height:48px;border-radius:14px;background:rgba(0,229,160,0.1);border:1px solid rgba(0,229,160,0.25);display:flex;align-items:center;justify-content:center;color:var(--live);font-size:12px;font-weight:700;box-shadow:0 0 16px rgba(0,229,160,0.1);">N</div>
          <div style="width:48px;height:48px;border-radius:14px;background:rgba(0,229,160,0.1);border:1px solid rgba(0,229,160,0.25);display:flex;align-items:center;justify-content:center;color:var(--live);font-size:12px;font-weight:700;box-shadow:0 0 16px rgba(0,229,160,0.1);">S</div>
          <div style="width:48px;height:48px;border-radius:14px;background:rgba(255,95,95,0.08);border:1px solid rgba(255,95,95,0.2);display:flex;align-items:center;justify-content:center;color:var(--off);font-size:12px;font-weight:700;">E</div>
          <div style="width:48px;height:48px;border-radius:14px;background:rgba(255,95,95,0.08);border:1px solid rgba(255,95,95,0.2);display:flex;align-items:center;justify-content:center;color:var(--off);font-size:12px;font-weight:700;">W</div>
          <div style="width:48px;height:48px;border-radius:14px;background:rgba(255,190,46,0.08);border:1px solid rgba(255,190,46,0.2);display:flex;align-items:center;justify-content:center;color:var(--warn);font-size:12px;font-weight:700;">L</div>
        </div>
        <div style="display:flex;gap:24px;">
          <div>
            <p style="font-size:10px;color:var(--text-tertiary);margin-bottom:4px;">剩余时间</p>
            <p style="font-size:28px;font-weight:700;color:var(--live);"><span id="phase-timer">32</span><span style="font-size:14px;color:var(--text-tertiary);">s</span></p>
          </div>
          <div>
            <p style="font-size:10px;color:var(--text-tertiary);margin-bottom:4px;">周期时长</p>
            <p style="font-size:28px;font-weight:700;color:var(--text-primary);">120<span style="font-size:14px;color:var(--text-tertiary);">s</span></p>
          </div>
        </div>
      </div>

      <!-- 右上: 运行状态 -->
      <div class="glass-card" style="cursor:default;">
        <h3 style="font-size:14px;font-weight:600;margin-bottom:16px;color:var(--text-secondary);">运行状态</h3>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--divider-subtle);">
            <span class="status-dot" style="background:var(--live);box-shadow:0 0 6px var(--live-glow);"></span>
            <span style="font-size:12px;color:var(--text-tertiary);">系统状态</span>
            <span style="margin-left:auto;color:var(--live);font-weight:600;font-size:13px;">正常运行</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--divider-subtle);">
            <span class="status-dot" style="background:var(--live);box-shadow:0 0 6px var(--live-glow);"></span>
            <span style="font-size:12px;color:var(--text-tertiary);">连续运行</span>
            <span style="margin-left:auto;font-weight:600;font-size:13px;">4h 23min</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--divider-subtle);">
            <span class="status-dot" style="background:var(--live);box-shadow:0 0 6px var(--live-glow);"></span>
            <span style="font-size:12px;color:var(--text-tertiary);">CPU 温度</span>
            <span style="margin-left:auto;font-weight:600;font-size:13px;">42°C</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--divider-subtle);">
            <span class="status-dot" style="background:var(--live);box-shadow:0 0 6px var(--live-glow);"></span>
            <span style="font-size:12px;color:var(--text-tertiary);">通信状态</span>
            <span style="margin-left:auto;color:var(--live);font-weight:600;font-size:13px;">在线</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px;padding:10px 0;">
            <span class="status-dot" style="background:var(--live);box-shadow:0 0 6px var(--live-glow);"></span>
            <span style="font-size:12px;color:var(--text-tertiary);">信号输出</span>
            <span style="margin-left:auto;font-weight:600;font-size:13px;">正常</span>
          </div>
        </div>
      </div>

      <!-- 左下: 周期配置 -->
      <div class="glass-card" style="cursor:default;">
        <h3 style="font-size:14px;font-weight:600;margin-bottom:16px;color:var(--text-secondary);">周期配置</h3>
        <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--divider-subtle);">
          <span style="font-size:12px;color:var(--text-tertiary);">当前方案</span><span style="font-size:13px;font-weight:600;">工作日方案 A</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--divider-subtle);">
          <span style="font-size:12px;color:var(--text-tertiary);">周期时长</span><span style="font-size:13px;font-weight:600;">120s</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--divider-subtle);">
          <span style="font-size:12px;color:var(--text-tertiary);">相位数</span><span style="font-size:13px;font-weight:600;">4 相位</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:10px 0;">
          <span style="font-size:12px;color:var(--text-tertiary);">方案切换</span><span style="font-size:13px;font-weight:600;color:var(--accent);">手动</span>
        </div>
      </div>

      <!-- 右下: 故障记录 -->
      <div class="glass-card" style="cursor:default;">
        <h3 style="font-size:14px;font-weight:600;margin-bottom:16px;color:var(--text-secondary);">故障记录</h3>
        <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--divider-subtle);">
          <span style="font-size:12px;color:var(--text-tertiary);">今日故障</span><span style="font-size:13px;font-weight:600;color:var(--live);">0</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--divider-subtle);">
          <span style="font-size:12px;color:var(--text-tertiary);">本周故障</span><span style="font-size:13px;font-weight:600;">1</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--divider-subtle);">
          <span style="font-size:12px;color:var(--text-tertiary);">上次故障</span><span style="font-size:13px;font-weight:600;">05-28 14:22</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:10px 0;">
          <span style="font-size:12px;color:var(--text-tertiary);">故障类型</span><span style="font-size:13px;font-weight:600;">灯组异常</span>
        </div>
      </div>
    </div>

    <!-- 悬浮球 -->
    <div id="float-ball" onclick="App.toggleFloatMenu()" style="position:absolute;bottom:28px;right:28px;width:56px;height:56px;border-radius:50%;background:var(--accent-gradient);backdrop-filter:blur(30px) saturate(1.5);border:1px solid rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 8px 32px rgba(0,0,0,0.3),0 0 24px var(--accent-glow);animation:floatBall 3s ease-in-out infinite;">
      <svg style="width:24px;height:24px;color:#fff;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/>
      </svg>
    </div>
    <!-- 悬浮菜单 -->
    <div id="float-menu" style="display:none;position:absolute;bottom:92px;right:20px;background:var(--glass-bg);backdrop-filter:blur(40px) saturate(1.5);border:1px solid var(--glass-border);border-radius:18px;padding:8px;min-width:190px;box-shadow:0 16px 48px rgba(0,0,0,0.5);">
      <div style="display:flex;align-items:center;gap:10px;padding:13px 16px;border-radius:12px;font-size:13px;cursor:pointer;color:var(--text-secondary);" onclick="App.exitRemote()">
        <svg style="width:16px;height:16px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        返回系统
      </div>
      <div style="display:flex;align-items:center;gap:10px;padding:13px 16px;border-radius:12px;font-size:13px;cursor:pointer;color:var(--off);" onclick="App.disconnectRemote()">
        <svg style="width:16px;height:16px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>
        断开连接
      </div>
    </div>
  </div>
</template>

<script>
  // 关键动画
  @keyframes orbFloat {
    0% { transform: translate(0, 0) scale(1); }
    33% { transform: translate(30px, -20px) scale(1.1); }
    66% { transform: translate(-20px, 15px) scale(0.95); }
    100% { transform: translate(10px, -10px) scale(1.05); }
  }
  @keyframes floatBall {
    0%,100% { transform: translateY(0); }
    50% { transform: translateY(-5px); }
  }
</script>

<script>
// 应用核心
const App = {
  state: {
    loggedIn: false,
    currentPage: 'login',
    currentIntersectionId: null,
    currentDevice: null,
    filters: {
      status: 'all',
      deviceType: 'all'
    },
    remoteTimer: null,
    phaseTimer: null,
    remoteSeconds: 0,
    phaseSeconds: 32
  },

  // 初始化
  init() {
    // 加载主题
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    this.updateThemeButtons(savedTheme);

    // 检查登录状态
    const loggedIn = sessionStorage.getItem('loggedIn') === 'true';
    if (loggedIn) {
      this.state.loggedIn = true;
      this.go('intersections');
    } else {
      this.renderLogin();
    }
  },

  // 登录
  login() {
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    if (username && password) {
      this.state.loggedIn = true;
      sessionStorage.setItem('loggedIn', 'true');
      this.go('intersections');
    }
  },

  // 退出登录
  logout() {
    this.state.loggedIn = false;
    sessionStorage.removeItem('loggedIn');
    this.renderLogin();
  },

  // 渲染登录页（全屏覆盖 App Shell）
  renderLogin() {
    const tpl = document.getElementById('tpl-login');
    document.body.innerHTML = '';
    document.body.appendChild(tpl.content.cloneNode(true));
    // 聚焦输入框
    setTimeout(() => {
      const input = document.getElementById('login-username');
      if (input) input.focus();
    }, 100);
  },

  // 页面导航
  go(page) {
    if (!this.state.loggedIn && page !== 'login') return;

    // 更新侧边栏
    document.querySelectorAll('.sidebar-item').forEach(el => {
      el.classList.toggle('active', el.dataset.page === page);
    });

    // 更新页面内容
    const tpl = document.getElementById(`tpl-${page}`);
    const content = document.getElementById('content');
    if (tpl && content) {
      content.innerHTML = '';
      content.appendChild(tpl.content.cloneNode(true));
      this.state.currentPage = page;

      // 页面特有初始化
      if (page === 'intersections') this.renderIntersections();
      if (page === 'devices') this.renderDevices();
      if (page === 'recent') this.renderRecent();
      if (page === 'settings') this.renderSettings();
    }
  },

  // 切换主题
  toggleTheme() {
    const html = document.documentElement;
    const cur = html.getAttribute('data-theme');
    const next = cur === 'light' ? 'dark' : 'light';
    this.setTheme(next);
  },

  setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    this.updateThemeButtons(theme);
  },

  updateThemeButtons(theme) {
    const lightBtn = document.getElementById('theme-light');
    const darkBtn = document.getElementById('theme-dark');
    if (lightBtn && darkBtn) {
      const isLight = theme === 'light';
      lightBtn.style.background = isLight ? 'var(--accent-gradient)' : 'transparent';
      lightBtn.style.color = isLight ? '#fff' : 'var(--text-tertiary)';
      lightBtn.style.boxShadow = isLight ? '0 2px 8px rgba(91,141,239,0.2)' : 'none';
      darkBtn.style.background = !isLight ? 'var(--accent-gradient)' : 'transparent';
      darkBtn.style.color = !isLight ? '#fff' : 'var(--text-tertiary)';
      darkBtn.style.boxShadow = !isLight ? '0 2px 8px rgba(91,141,239,0.2)' : 'none';
    }
  },

  // --- 数据访问 ---

  // 获取模拟路口数据
  getIntersections() {
    return [
      { id: 'NX-001-A', name: '开泰大道-科丰路', road: '开泰大道', status: 'live', isLocal: true, deviceCount: 12, onlineCount: 10 },
      { id: 'NX-002-B', name: '科学大道-神舟路', road: '科学大道', status: 'warn', isLocal: false, deviceCount: 15, onlineCount: 12 },
      { id: 'NX-003-C', name: '揽月路-掬泉路', road: '揽月路', status: 'offline', isLocal: false, deviceCount: 8, onlineCount: 0 },
      { id: 'NX-004-D', name: '开创大道-科翔路', road: '开创大道', status: 'live', isLocal: false, deviceCount: 18, onlineCount: 17 },
      { id: 'NX-005-E', name: '科丰路-映日路', road: '科丰路', status: 'live', isLocal: false, deviceCount: 11, onlineCount: 11 },
      { id: 'NX-006-F', name: '科学大道-开创大道', road: '科学大道', status: 'warn', isLocal: false, deviceCount: 20, onlineCount: 16 },
      { id: 'NX-007-G', name: '光谱西路-科珠路', road: '光谱西路', status: 'live', isLocal: false, deviceCount: 14, onlineCount: 13 },
      { id: 'NX-008-H', name: '科翔路-掬泉路', road: '科翔路', status: 'offline', isLocal: false, deviceCount: 9, onlineCount: 0 },
      { id: 'NX-009-I', name: '开泰大道-光谱西路', road: '开泰大道', status: 'live', isLocal: false, deviceCount: 16, onlineCount: 15 },
      { id: 'NX-010-J', name: '神舟路-科学城大道', road: '神舟路', status: 'live', isLocal: false, deviceCount: 13, onlineCount: 13 }
    ];
  },

  // 获取路口的设备列表
  getDevices(intersectionId) {
    const types = [
      { id: 'controller', name: '信号控制机', icon: '<rect x="6" y="2" width="12" height="20" rx="2"/><line x1="12" y1="18" x2="12" y2="18.01"/>' },
      { id: 'radar', name: '雷视一体机', icon: '<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/>' },
      { id: 'signal', name: '信号灯', icon: '<circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="6.34" y2="6.34"/><line x1="17.66" y1="17.66" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="6.34" y2="17.66"/><line x1="17.66" y1="6.34" x2="19.07" y2="4.93"/>' },
      { id: 'ai', name: 'AI视频检测器', icon: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>' },
      { id: 'camera', name: '卡口电警', icon: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>' },
      { id: 'display', name: '交通诱导屏', icon: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>' }
    ];
    const statuses = ['connected', 'connected', 'connected', 'pending', 'pending', 'offline'];
    const devices = [];
    const intersection = this.getIntersections().find(i => i.id === intersectionId);
    const count = intersection ? intersection.deviceCount : 12;

    for (let i = 0; i < count; i++) {
      const typeIdx = i % types.length;
      const type = types[typeIdx];
      const status = statuses[i % statuses.length];
      const num = Math.floor(i / types.length) + 1;
      devices.push({
        id: `${intersectionId}-${type.id}-${i}`,
        name: `${type.name} #${num}`,
        type: type.id,
        typeName: type.name,
        icon: type.icon,
        status: status,
        ip: `192.168.${(i % 10) + 1}.${(i % 99) + 100}`,
        mac: `00:1A:2B:3C:4D:${(i % 256).toString(16).toUpperCase().padStart(2, '0')}`,
        intersectionId: intersectionId,
        intersectionName: intersection ? intersection.name : '未知路口'
      });
    }
    return devices;
  },

  // 获取最近连接记录
  getRecentConnections() {
    try {
      const raw = localStorage.getItem('recent_connections');
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  },

  // 添加到最近连接
  addToRecent(device) {
    let recent = this.getRecentConnections();
    // 去重：如果已存在，移除旧的
    recent = recent.filter(r => r.id !== device.id);
    // 插入到最前
    recent.unshift({
      ...device,
      connectedAt: Date.now()
    });
    // 截取最大条数
    const max = parseInt(localStorage.getItem('max_recent') || '20', 10);
    recent = recent.slice(0, max);
    localStorage.setItem('recent_connections', JSON.stringify(recent));
  },

  // 清空最近连接
  clearRecent() {
    localStorage.setItem('recent_connections', JSON.stringify([]));
    this.renderRecent();
  },

  // 调整最大记录数
  adjustMaxRecent(delta) {
    let max = parseInt(localStorage.getItem('max_recent') || '20', 10);
    max = Math.max(5, Math.min(100, max + delta));
    localStorage.setItem('max_recent', String(max));
    const el = document.getElementById('max-recent-value');
    if (el) el.textContent = max;
    // 裁剪现有记录
    let recent = this.getRecentConnections();
    if (recent.length > max) {
      recent = recent.slice(0, max);
      localStorage.setItem('recent_connections', JSON.stringify(recent));
    }
  },

  // --- 渲染路口感知 ---

  renderIntersections() {
    const intersections = this.getIntersections();
    const filtered = this.state.filters.status === 'all'
      ? intersections
      : intersections.filter(i => i.status === this.state.filters.status);

    const grid = document.getElementById('intersection-grid');
    const total = document.getElementById('total-intersections');
    if (total) total.textContent = filtered.length;
    if (!grid) return;

    grid.innerHTML = filtered.map(item => `
      <div class="glass-card" onclick="App.openIntersection('${item.id}')">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <div class="status status-${item.status}">
            <span class="status-dot"></span>${item.status.toUpperCase()}
          </div>
          ${item.isLocal ? '<span class="local-badge">本路口</span>' : ''}
        </div>
        <div style="font-size:17px;font-weight:700;margin-bottom:4px;">${item.name}</div>
        <div style="font-size:12px;color:var(--text-tertiary);margin-bottom:16px;">${item.road}</div>
        <div style="display:flex;gap:20px;margin-bottom:14px;">
          <div style="font-size:12px;color:var(--text-tertiary);">设备 <strong style="color:var(--text-secondary);font-weight:600;">${item.deviceCount}</strong></div>
          <div style="font-size:12px;color:var(--text-tertiary);">在线 <strong style="color:var(--text-secondary);font-weight:600;">${item.onlineCount}</strong></div>
        </div>
        <div style="font-size:10px;color:var(--text-tertiary);font-family:'D-DIN',sans-serif;padding:3px 8px;background:var(--surface);border-radius:4px;display:inline-block;letter-spacing:1px;">${item.id}</div>
      </div>
    `).join('');
  },

  filterStatus(status) {
    this.state.filters.status = status;
    // 更新 UI
    document.querySelectorAll('.filter-tag').forEach((el, idx) => {
      const values = ['all', 'live', 'warn', 'offline'];
      el.classList.toggle('active', values[idx] === status);
    });
    this.renderIntersections();
  },

  refreshIntersections() {
    // 模拟刷新：显示重新扫描动画（简单刷新页面内容）
    const btn = event.currentTarget;
    btn.style.opacity = '0.5';
    setTimeout(() => {
      btn.style.opacity = '1';
      this.renderIntersections();
    }, 500);
  },

  openIntersection(id) {
    this.state.currentIntersectionId = id;
    this.go('devices');
  },

  // --- 渲染路口设备 ---

  renderDevices() {
    const intersectionId = this.state.currentIntersectionId;
    const intersection = this.getIntersections().find(i => i.id === intersectionId);
    if (!intersection) return;

    const nameEl = document.getElementById('device-intersection-name');
    const idEl = document.getElementById('device-intersection-id');
    const statusEl = document.getElementById('device-intersection-status');
    if (nameEl) nameEl.textContent = intersection.name;
    if (idEl) idEl.textContent = intersection.id;
    if (statusEl) {
      statusEl.className = `status status-${intersection.status}`;
      statusEl.innerHTML = `<span class="status-dot"></span>${intersection.status.toUpperCase()}`;
    }

    let devices = this.getDevices(intersectionId);
    if (this.state.filters.deviceType !== 'all') {
      devices = devices.filter(d => d.type === this.state.filters.deviceType);
    }

    const grid = document.getElementById('device-grid');
    if (!grid) return;

    grid.innerHTML = devices.map(device => `
      <div class="glass-card" style="cursor:default;">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
          <div class="device-icon-wrap" style="width:44px;height:44px;border-radius:12px;background:linear-gradient(145deg,rgba(91,141,239,0.12),rgba(139,108,246,0.08));border:1px solid rgba(91,141,239,0.12);display:flex;align-items:center;justify-content:center;">
            <svg style="width:22px;height:22px;stroke:var(--accent);fill:none;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;" viewBox="0 0 24 24">${device.icon}</svg>
          </div>
          <div style="flex:1;font-size:15px;font-weight:600;">${device.name}</div>
          <div class="status status-${device.status === 'connected' ? 'live' : device.status === 'pending' ? 'warn' : 'offline'}">
            <span class="status-dot"></span>${device.status === 'connected' ? '已连接' : device.status === 'pending' ? '待连接' : '离线'}
          </div>
        </div>
        <div class="inner-card">
          <div class="info-col">
            <span class="info-label">IP ADDRESS</span>
            <span class="info-value">${device.ip}</span>
          </div>
          <div class="info-divider"></div>
          <div class="info-col">
            <span class="info-label">MAC</span>
            <span class="info-value">${device.mac}</span>
          </div>
        </div>
        <button class="btn ${device.status === 'connected' ? 'btn-primary' : device.status === 'pending' ? 'btn-warn' : 'btn-muted'}" style="width:100%;margin-top:14px;" onclick="App.connectDevice('${device.id}')">
          ${device.status === 'connected' ? '进入设备' : device.status === 'pending' ? '连接设备' : '尝试连接'}
        </button>
      </div>
    `).join('');
  },

  filterDeviceType(type) {
    this.state.filters.deviceType = type;
    // 更新过滤标签 UI
    const filters = document.getElementById('device-type-filters');
    if (filters) {
      const tags = filters.querySelectorAll('.filter-tag');
      const types = ['all', 'controller', 'radar', 'signal', 'ai', 'camera', 'display'];
      tags.forEach((tag, idx) => {
        tag.classList.toggle('active', types[idx] === type);
      });
    }
    this.renderDevices();
  },

  // --- 连接设备 / 进入远程桌面 ---

  connectDevice(deviceId) {
    const intersectionId = this.state.currentIntersectionId;
    const devices = this.getDevices(intersectionId);
    const device = devices.find(d => d.id === deviceId);
    if (!device) return;

    this.state.currentDevice = device;
    // 添加到最近连接
    this.addToRecent(device);
    // 渲染远程桌面全屏页
    this.renderRemote();
  },

  renderRemote() {
    const device = this.state.currentDevice;
    if (!device) return;

    const tpl = document.getElementById('tpl-remote');
    document.body.innerHTML = '';
    document.body.appendChild(tpl.content.cloneNode(true));

    document.getElementById('remote-device-name').textContent = device.name;
    document.getElementById('remote-device-ip').textContent = device.ip;

    // 启动计时器
    this.state.remoteSeconds = 0;
    this.state.phaseSeconds = 32;
    this.state.remoteTimer = setInterval(() => {
      this.state.remoteSeconds++;
      const min = Math.floor(this.state.remoteSeconds / 60);
      const sec = this.state.remoteSeconds % 60;
      const timerEl = document.getElementById('remote-timer');
      if (timerEl) timerEl.textContent = `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    }, 1000);

    this.state.phaseTimer = setInterval(() => {
      this.state.phaseSeconds--;
      if (this.state.phaseSeconds <= 0) this.state.phaseSeconds = 32;
      const phaseEl = document.getElementById('phase-timer');
      if (phaseEl) phaseEl.textContent = this.state.phaseSeconds;
    }, 1000);
  },

  toggleFloatMenu() {
    const menu = document.getElementById('float-menu');
    if (menu) menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
  },

  exitRemote() {
    // 停止计时器
    clearInterval(this.state.remoteTimer);
    clearInterval(this.state.phaseTimer);
    // 返回路口设备页 - 需要重建 App Shell DOM（因为远程桌面覆盖了整个 body）
    this.rebuildAppShell();
    this.go('devices');
  },

  disconnectRemote() {
    clearInterval(this.state.remoteTimer);
    clearInterval(this.state.phaseTimer);
    this.rebuildAppShell();
    this.go('devices');
  },

  // 重建 App Shell（远程桌面返回时）
  rebuildAppShell() {
    document.body.innerHTML = '';
    // 把模板和 CSS 加回来
    const styles = document.querySelectorAll('style');
    const scripts = document.querySelectorAll('script');
    // 重建 HTML 结构
    document.body.innerHTML = `
<div id="app">
  <div class="topbar">
    <div class="topbar-left">
      <img class="topbar-logo" src="交鸿logo.png" alt="Logo">
      <span class="topbar-title">鸿蒙路口智慧屏</span>
    </div>
    <div class="topbar-right">
      <div class="topbar-btn" onclick="App.toggleTheme()" title="切换主题">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
        </svg>
      </div>
      <div class="topbar-avatar">A</div>
    </div>
  </div>
  <div class="app-body">
    <div class="sidebar">
      <div class="sidebar-item active" data-page="intersections" onclick="App.go('intersections')">
        <svg><circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4m-7.07-2.93 2.83-2.83m8.48-8.48 2.83-2.83M2 12h4m12 0h4M4.93 4.93l2.83 2.83m8.48 8.48 2.83 2.83"/></svg>
        路口感知
      </div>
      <div class="sidebar-item" data-page="recent" onclick="App.go('recent')">
        <svg><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        最近连接
      </div>
      <div class="sidebar-item" data-page="settings" onclick="App.go('settings')">
        <svg><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        系统设置
      </div>
      <div class="sidebar-spacer"></div>
      <div class="sidebar-item" onclick="App.logout()">
        <svg><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        退出登录
      </div>
    </div>
    <div class="content-area" id="content"></div>
  </div>
</div>

<template id="tpl-intersections">
  <div class="page-view">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;">
      <div>
        <h2 style="font-size:20px;font-weight:700;letter-spacing:1px;">路口感知</h2>
        <p style="font-size:12px;color:var(--text-tertiary);margin-top:4px;">扫描发现周边路口 · 共 <span id="total-intersections">0</span> 个路口</p>
      </div>
      <button class="btn btn-muted" onclick="App.refreshIntersections()" style="display:flex;align-items:center;gap:6px;">
        <svg style="width:14px;height:14px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
        </svg>
        重新扫描
      </button>
    </div>
    <div class="filter-bar">
      <div class="filter-tag active" onclick="App.filterStatus('all')">全部</div>
      <div class="filter-tag" style="color:var(--live);border-color:rgba(0,229,160,0.2);" onclick="App.filterStatus('live')">● LIVE</div>
      <div class="filter-tag" style="color:var(--warn);border-color:rgba(255,190,46,0.2);" onclick="App.filterStatus('warn')">● WARN</div>
      <div class="filter-tag" style="color:var(--off);border-color:rgba(255,95,95,0.2);" onclick="App.filterStatus('offline')">● OFFLINE</div>
    </div>
    <div id="intersection-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;"></div>
  </div>
</template>

<template id="tpl-devices">
  <div class="page-view">
    <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px;padding-bottom:16px;border-bottom:1px solid var(--divider-subtle);">
      <div class="btn btn-muted" onclick="App.go('intersections')" style="width:40px;height:40px;display:flex;align-items:center;justify-content:center;padding:0;">
        <svg style="width:16px;height:16px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </div>
      <h2 id="device-intersection-name" style="font-size:20px;font-weight:700;letter-spacing:1px;">路口名称</h2>
      <span id="device-intersection-id" class="info-value" style="font-family:'D-DIN', sans-serif;">ID</span>
      <div id="device-intersection-status" class="status status-live" style="margin-left:auto;">
        <span class="status-dot"></span>LIVE
      </div>
    </div>
    <div class="filter-bar" id="device-type-filters">
      <div class="filter-tag active" onclick="App.filterDeviceType('all')">全部</div>
      <div class="filter-tag" onclick="App.filterDeviceType('controller')">信号控制机</div>
      <div class="filter-tag" onclick="App.filterDeviceType('radar')">雷视一体机</div>
      <div class="filter-tag" onclick="App.filterDeviceType('signal')">信号灯</div>
      <div class="filter-tag" onclick="App.filterDeviceType('ai')">AI视频检测器</div>
      <div class="filter-tag" onclick="App.filterDeviceType('camera')">卡口电警</div>
      <div class="filter-tag" onclick="App.filterDeviceType('display')">交通诱导屏</div>
    </div>
    <div id="device-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;"></div>
  </div>
</template>

<template id="tpl-recent">
  <div class="page-view">
    <div style="margin-bottom:24px;">
      <h2 style="font-size:20px;font-weight:700;letter-spacing:1px;">最近连接</h2>
      <p style="font-size:12px;color:var(--text-tertiary);margin-top:4px;">最近操作的设备记录 · 共 <span id="total-recent">0</span> 条</p>
    </div>
    <div id="recent-groups"></div>
    <div id="recent-empty" style="display:none;text-align:center;padding:60px 20px;color:var(--text-tertiary);">
      暂无最近连接记录
    </div>
  </div>
</template>

<template id="tpl-settings">
  <div class="page-view" style="max-width:600px;">
    <h2 style="font-size:20px;font-weight:700;letter-spacing:1px;margin-bottom:24px;">系统设置</h2>
    <div class="glass-card" style="cursor:default;">
      <h3 style="font-size:14px;font-weight:600;margin-bottom:18px;color:var(--text-secondary);">外观设置</h3>
      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 0;border-bottom:1px solid var(--divider-subtle);">
        <span style="font-size:14px;color:var(--text-secondary);">主题模式</span>
        <div style="display:flex;gap:4px;background:var(--surface);border-radius:12px;padding:4px;border:1px solid var(--glass-border-subtle);">
          <button id="theme-light" class="theme-btn" onclick="App.setTheme('light')" style="padding:8px 16px;border-radius:8px;border:none;background:transparent;color:var(--text-tertiary);cursor:pointer;font-size:13px;">☀️ 亮色</button>
          <button id="theme-dark" class="theme-btn active" onclick="App.setTheme('dark')" style="padding:8px 16px;border-radius:8px;border:none;background:var(--accent-gradient);color:#fff;cursor:pointer;font-size:13px;box-shadow:0 2px 8px rgba(91,141,239,0.2);">🌙 暗色</button>
        </div>
      </div>
    </div>
    <div class="glass-card" style="cursor:default;margin-top:14px;">
      <h3 style="font-size:14px;font-weight:600;margin-bottom:18px;color:var(--text-secondary);">连接记录</h3>
      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 0;border-bottom:1px solid var(--divider-subtle);">
        <span style="font-size:14px;color:var(--text-secondary);">最大记录数</span>
        <div style="display:flex;align-items:center;gap:8px;">
          <button class="btn btn-muted" onclick="App.adjustMaxRecent(-1)" style="width:34px;height:34px;padding:0;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:bold;">−</button>
          <span id="max-recent-value" style="font-size:15px;font-weight:700;min-width:48px;text-align:center;">20</span>
          <button class="btn btn-muted" onclick="App.adjustMaxRecent(1)" style="width:34px;height:34px;padding:0;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:bold;">+</button>
        </div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 0;">
        <span style="font-size:14px;color:var(--text-secondary);">清空连接记录</span>
        <button class="btn" onclick="App.clearRecent()" style="background:rgba(255,95,95,0.08);color:var(--off);border:1px solid rgba(255,95,95,0.2);">🗑️ 清空所有记录</button>
      </div>
    </div>
    <div class="glass-card" style="cursor:default;margin-top:14px;">
      <h3 style="font-size:14px;font-weight:600;margin-bottom:18px;color:var(--text-secondary);">关于系统</h3>
      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 0;border-bottom:1px solid var(--divider-subtle);">
        <span style="font-size:14px;color:var(--text-secondary);">系统名称</span><span style="font-size:13px;color:var(--text-tertiary);">鸿蒙路口智慧屏</span>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 0;">
        <span style="font-size:14px;color:var(--text-secondary);">版本号</span><span style="font-size:13px;color:var(--text-tertiary);">v1.0.0</span>
      </div>
    </div>
  </div>
</template>

<template id="tpl-login">
  <div style="width:100vw;height:100vh;background:var(--bg-primary);position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;">
    <div style="position:absolute;top:10%;left:5%;width:400px;height:400px;background:var(--accent-glow);border-radius:50%;filter:blur(80px);animation:orbFloat 12s ease-in-out infinite alternate;"></div>
    <div style="position:absolute;bottom:10%;right:15%;width:300px;height:300px;background:rgba(139,108,246,0.08);border-radius:50%;filter:blur(80px);animation:orbFloat 15s ease-in-out infinite alternate 2s;"></div>
    <div style="position:absolute;top:50%;left:60%;width:200px;height:200px;background:var(--live-glow);border-radius:50%;filter:blur(80px);animation:orbFloat 10s ease-in-out infinite alternate 4s;"></div>
    <div style="position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,0.015) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.015) 1px,transparent 1px);background-size:80px 80px;"></div>
    <div class="glass-card" style="width:420px;cursor:default;padding:48px 44px;">
      <div style="text-align:center;margin-bottom:16px;"><img src="交鸿logo.png" alt="Logo" style="height:28px;"></div>
      <h1 style="text-align:center;font-size:26px;font-weight:700;margin:20px 0 4px;letter-spacing:4px;background:linear-gradient(135deg,#fff 30%,rgba(255,255,255,0.7));-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;color:transparent;">鸿蒙路口智慧屏</h1>
      <p style="text-align:center;font-size:11px;color:var(--text-tertiary);margin-bottom:36px;letter-spacing:2px;text-transform:uppercase;">Intersection Intelligent Management</p>
      <div style="margin-bottom:18px;">
        <label style="display:block;font-size:11px;color:var(--text-tertiary);margin-bottom:8px;letter-spacing:1px;text-transform:uppercase;">用户名</label>
        <input id="login-username" type="text" value="admin" placeholder="请输入用户名" style="width:100%;padding:14px 18px;border-radius:14px;background:var(--surface);border:1px solid var(--glass-border-subtle);color:var(--text-primary);font-size:15px;outline:none;transition:all 0.3s;">
      </div>
      <div style="margin-bottom:18px;">
        <label style="display:block;font-size:11px;color:var(--text-tertiary);margin-bottom:8px;letter-spacing:1px;text-transform:uppercase;">密码</label>
        <input id="login-password" type="password" value="admin" placeholder="请输入密码" style="width:100%;padding:14px 18px;border-radius:14px;background:var(--surface);border:1px solid var(--glass-border-subtle);color:var(--text-primary);font-size:15px;outline:none;transition:all 0.3s;">
      </div>
      <button class="btn btn-primary" onclick="App.login()" style="width:100%;margin-top:16px;">登 录</button>
    </div>
  </div>
</template>

<template id="tpl-remote">
  <div style="width:100vw;height:100vh;background:var(--bg-primary);position:relative;overflow:hidden;display:flex;flex-direction:column;">
    <div class="topbar" style="background:rgba(5,6,15,0.8);">
      <div class="topbar-left">
        <img class="topbar-logo" src="交鸿logo.png" alt="Logo">
        <span id="remote-device-name" style="font-size:14px;font-weight:600;">设备名称</span>
        <span id="remote-device-ip" style="font-size:12px;color:var(--text-tertiary);font-family:'D-DIN',sans-serif;">192.168.1.101</span>
      </div>
      <div style="font-size:12px;color:var(--text-tertiary);">
        <span style="color:var(--live);">● 已连接</span>&nbsp;·&nbsp;连接时长 <span id="remote-timer" style="font-family:'D-DIN',sans-serif;">00:00</span>
      </div>
    </div>
    <div style="flex:1;padding:20px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:14px;">
      <div class="glass-card" style="cursor:default;">
        <h3 style="font-size:14px;font-weight:600;margin-bottom:16px;color:var(--text-secondary);">信号相位状态</h3>
        <p style="font-size:12px;color:var(--text-tertiary);margin-bottom:8px;">当前相位 · 南北直行</p>
        <div style="display:flex;gap:14px;margin-bottom:16px;">
          <div style="width:48px;height:48px;border-radius:14px;background:rgba(0,229,160,0.1);border:1px solid rgba(0,229,160,0.25);display:flex;align-items:center;justify-content:center;color:var(--live);font-size:12px;font-weight:700;box-shadow:0 0 16px rgba(0,229,160,0.1);">N</div>
          <div style="width:48px;height:48px;border-radius:14px;background:rgba(0,229,160,0.1);border:1px solid rgba(0,229,160,0.25);display:flex;align-items:center;justify-content:center;color:var(--live);font-size:12px;font-weight:700;box-shadow:0 0 16px rgba(0,229,160,0.1);">S</div>
          <div style="width:48px;height:48px;border-radius:14px;background:rgba(255,95,95,0.08);border:1px solid rgba(255,95,95,0.2);display:flex;align-items:center;justify-content:center;color:var(--off);font-size:12px;font-weight:700;">E</div>
          <div style="width:48px;height:48px;border-radius:14px;background:rgba(255,95,95,0.08);border:1px solid rgba(255,95,95,0.2);display:flex;align-items:center;justify-content:center;color:var(--off);font-size:12px;font-weight:700;">W</div>
          <div style="width:48px;height:48px;border-radius:14px;background:rgba(255,190,46,0.08);border:1px solid rgba(255,190,46,0.2);display:flex;align-items:center;justify-content:center;color:var(--warn);font-size:12px;font-weight:700;">L</div>
        </div>
        <div style="display:flex;gap:24px;">
          <div><p style="font-size:10px;color:var(--text-tertiary);margin-bottom:4px;">剩余时间</p><p style="font-size:28px;font-weight:700;color:var(--live);"><span id="phase-timer">32</span><span style="font-size:14px;color:var(--text-tertiary);">s</span></p></div>
          <div><p style="font-size:10px;color:var(--text-tertiary);margin-bottom:4px;">周期时长</p><p style="font-size:28px;font-weight:700;color:var(--text-primary);">120<span style="font-size:14px;color:var(--text-tertiary);">s</span></p></div>
        </div>
      </div>
      <div class="glass-card" style="cursor:default;">
        <h3 style="font-size:14px;font-weight:600;margin-bottom:16px;color:var(--text-secondary);">运行状态</h3>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--divider-subtle);"><span class="status-dot" style="background:var(--live);box-shadow:0 0 6px var(--live-glow);"></span><span style="font-size:12px;color:var(--text-tertiary);">系统状态</span><span style="margin-left:auto;color:var(--live);font-weight:600;font-size:13px;">正常运行</span></div>
          <div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--divider-subtle);"><span class="status-dot" style="background:var(--live);box-shadow:0 0 6px var(--live-glow);"></span><span style="font-size:12px;color:var(--text-tertiary);">连续运行</span><span style="margin-left:auto;font-weight:600;font-size:13px;">4h 23min</span></div>
          <div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--divider-subtle);"><span class="status-dot" style="background:var(--live);box-shadow:0 0 6px var(--live-glow);"></span><span style="font-size:12px;color:var(--text-tertiary);">CPU 温度</span><span style="margin-left:auto;font-weight:600;font-size:13px;">42°C</span></div>
          <div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--divider-subtle);"><span class="status-dot" style="background:var(--live);box-shadow:0 0 6px var(--live-glow);"></span><span style="font-size:12px;color:var(--text-tertiary);">通信状态</span><span style="margin-left:auto;color:var(--live);font-weight:600;font-size:13px;">在线</span></div>
          <div style="display:flex;align-items:center;gap:10px;padding:10px 0;"><span class="status-dot" style="background:var(--live);box-shadow:0 0 6px var(--live-glow);"></span><span style="font-size:12px;color:var(--text-tertiary);">信号输出</span><span style="margin-left:auto;font-weight:600;font-size:13px;">正常</span></div>
        </div>
      </div>
      <div class="glass-card" style="cursor:default;">
        <h3 style="font-size:14px;font-weight:600;margin-bottom:16px;color:var(--text-secondary);">周期配置</h3>
        <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--divider-subtle);"><span style="font-size:12px;color:var(--text-tertiary);">当前方案</span><span style="font-size:13px;font-weight:600;">工作日方案 A</span></div>
        <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--divider-subtle);"><span style="font-size:12px;color:var(--text-tertiary);">周期时长</span><span style="font-size:13px;font-weight:600;">120s</span></div>
        <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--divider-subtle);"><span style="font-size:12px;color:var(--text-tertiary);">相位数</span><span style="font-size:13px;font-weight:600;">4 相位</span></div>
        <div style="display:flex;justify-content:space-between;padding:10px 0;"><span style="font-size:12px;color:var(--text-tertiary);">方案切换</span><span style="font-size:13px;font-weight:600;color:var(--accent);">手动</span></div>
      </div>
      <div class="glass-card" style="cursor:default;">
        <h3 style="font-size:14px;font-weight:600;margin-bottom:16px;color:var(--text-secondary);">故障记录</h3>
        <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--divider-subtle);"><span style="font-size:12px;color:var(--text-tertiary);">今日故障</span><span style="font-size:13px;font-weight:600;color:var(--live);">0</span></div>
        <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--divider-subtle);"><span style="font-size:12px;color:var(--text-tertiary);">本周故障</span><span style="font-size:13px;font-weight:600;">1</span></div>
        <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--divider-subtle);"><span style="font-size:12px;color:var(--text-tertiary);">上次故障</span><span style="font-size:13px;font-weight:600;">05-28 14:22</span></div>
        <div style="display:flex;justify-content:space-between;padding:10px 0;"><span style="font-size:12px;color:var(--text-tertiary);">故障类型</span><span style="font-size:13px;font-weight:600;">灯组异常</span></div>
      </div>
    </div>
    <div id="float-ball" onclick="App.toggleFloatMenu()" style="position:absolute;bottom:28px;right:28px;width:56px;height:56px;border-radius:50%;background:var(--accent-gradient);backdrop-filter:blur(30px) saturate(1.5);border:1px solid rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 8px 32px rgba(0,0,0,0.3),0 0 24px var(--accent-glow);animation:floatBall 3s ease-in-out infinite;">
      <svg style="width:24px;height:24px;color:#fff;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/>
      </svg>
    </div>
    <div id="float-menu" style="display:none;position:absolute;bottom:92px;right:20px;background:var(--glass-bg);backdrop-filter:blur(40px) saturate(1.5);border:1px solid var(--glass-border);border-radius:18px;padding:8px;min-width:190px;box-shadow:0 16px 48px rgba(0,0,0,0.5);">
      <div style="display:flex;align-items:center;gap:10px;padding:13px 16px;border-radius:12px;font-size:13px;cursor:pointer;color:var(--text-secondary);" onclick="App.exitRemote()">
        <svg style="width:16px;height:16px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>返回系统
      </div>
      <div style="display:flex;align-items:center;gap:10px;padding:13px 16px;border-radius:12px;font-size:13px;cursor:pointer;color:var(--off);" onclick="App.disconnectRemote()">
        <svg style="width:16px;height:16px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>断开连接
      </div>
    </div>
  </div>
</template>

<style>
  @keyframes orbFloat { 0% { transform: translate(0, 0) scale(1); } 33% { transform: translate(30px, -20px) scale(1.1); } 66% { transform: translate(-20px, 15px) scale(0.95); } 100% { transform: translate(10px, -10px) scale(1.05); } }
  @keyframes floatBall { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
</style>
    `;
  },

  // --- 渲染最近连接 ---

  renderRecent() {
    const recent = this.getRecentConnections();
    const totalEl = document.getElementById('total-recent');
    const groupsEl = document.getElementById('recent-groups');
    const emptyEl = document.getElementById('recent-empty');

    if (totalEl) totalEl.textContent = recent.length;
    if (!groupsEl) return;

    if (recent.length === 0) {
      if (emptyEl) emptyEl.style.display = 'block';
      groupsEl.innerHTML = '';
      return;
    }
    if (emptyEl) emptyEl.style.display = 'none';

    // 按路口分组
    const byIntersection = {};
    recent.forEach(device => {
      const interId = device.intersectionId || 'unknown';
      if (!byIntersection[interId]) {
        byIntersection[interId] = {
          name: device.intersectionName || '未知路口',
          devices: []
        };
      }
      byIntersection[interId].devices.push(device);
    });

    let html = '';
    Object.entries(byIntersection).forEach(([interId, { name, devices }]) => {
      // 猜测路口状态（用第一个设备）
      const firstDevice = devices[0];
      const statusClass = firstDevice.status === 'connected' ? 'live' : firstDevice.status === 'pending' ? 'warn' : 'offline';

      html += `
        <div style="margin-bottom:24px;">
          <div style="display:flex;align-items:center;gap:10px;font-size:14px;font-weight:600;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid var(--divider-subtle);color:var(--text-secondary);">
            <svg style="width:16px;height:16px;" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4m-7.07-2.93 2.83-2.83m8.48-8.48 2.83-2.83M2 12h4m12 0h4M4.93 4.93l2.83 2.83m8.48 8.48 2.83 2.83"/></svg>
            ${name}
            <div class="status status-${statusClass}" style="font-size:10px;padding:2px 8px;"><span class="status-dot"></span>${statusClass.toUpperCase()}</div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;">
            ${devices.map(device => `
              <div class="glass-card" style="cursor:default;">
                <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
                  <div class="device-icon-wrap" style="width:44px;height:44px;border-radius:12px;background:linear-gradient(145deg,rgba(91,141,239,0.12),rgba(139,108,246,0.08));border:1px solid rgba(91,141,239,0.12);display:flex;align-items:center;justify-content:center;">
                    <svg style="width:22px;height:22px;stroke:var(--accent);fill:none;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;" viewBox="0 0 24 24">${device.icon || '<rect x="6" y="2" width="12" height="20" rx="2"/>'}</svg>
                  </div>
                  <div style="flex:1;font-size:15px;font-weight:600;">${device.name}</div>
                  <div class="status status-${device.status === 'connected' ? 'live' : device.status === 'pending' ? 'warn' : 'offline'}">
                    <span class="status-dot"></span>${device.status === 'connected' ? '已连接' : device.status === 'pending' ? '待连接' : '离线'}
                  </div>
                </div>
                <div class="inner-card">
                  <div class="info-col">
                    <span class="info-label">IP ADDRESS</span>
                    <span class="info-value">${device.ip}</span>
                  </div>
                  <div class="info-divider"></div>
                  <div class="info-col">
                    <span class="info-label">MAC</span>
                    <span class="info-value">${device.mac}</span>
                  </div>
                </div>
                <button class="btn ${device.status === 'connected' ? 'btn-primary' : device.status === 'pending' ? 'btn-warn' : 'btn-muted'}" style="width:100%;margin-top:14px;" onclick="App.connectDevice('${device.id}')">
                  ${device.status === 'connected' ? '进入设备' : device.status === 'pending' ? '连接设备' : '尝试连接'}
                </button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    });
    groupsEl.innerHTML = html;
  },

  // --- 渲染设置 ---

  renderSettings() {
    const max = parseInt(localStorage.getItem('max_recent') || '20', 10);
    const el = document.getElementById('max-recent-value');
    if (el) el.textContent = max;
    // 同步主题按钮
    const theme = localStorage.getItem('theme') || 'dark';
    this.updateThemeButtons(theme);
  }
};

// 启动应用
document.addEventListener('DOMContentLoaded', () => App.init());
</script>
</body>
</html>