# 远程桌面多标签切换 - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 远程桌面支持多设备同时连接，顶栏显示多标签切换，类似 TeamViewer/向日葵体验。

**Architecture:** 在 App.state 中新增 connectedDevices 数组和 activeDeviceId，connectDevice() 改为追加模式。remote.js 重写 renderRemote()，顶栏渲染为设备标签列表，标签支持切换/关闭/新增，每个设备独立计时。顶栏 CSS 从 48px 增至 64px（双行）。

**Tech Stack:** 原生 HTML/CSS/JS，CSS 变量主题系统。

---

## File Structure

| 文件 | 职责 |
|------|------|
| `js/app.js` | App.state 新增字段 + 连接/切换/关闭逻辑 |
| `js/pages/remote.js` | 重写远程桌面渲染：多标签顶栏 + 独立计时 + 收起联动 |
| `css/style.css` | 新增标签样式 + 顶栏双行布局 |

---

### Task 1: App.state 新增多桌面数据字段

**Files:**
- Modify: `js/app.js:5-15`

- [ ] **Step 1: 在 App.state 中添加多桌面相关字段**

```javascript
const App = {
  state: {
    loggedIn: true,
    currentPage: 'intersections',
    currentIntersectionId: null,
    currentDevice: null,
    connectedDevices: [],      // [{ device, connectedAt }]
    activeDeviceId: null,      // 当前活跃标签的设备 ID
    connectionTimers: {},      // { [deviceId]: seconds }
    filters: {
      status: 'all',
      deviceType: 'all'
    }
  },
```

- [ ] **Step 2: 提交**

```bash
git add js/app.js
git commit -m "feat: App.state 新增多桌面数据字段"
```

---

### Task 2: connectDevice 改为追加模式 + 去重

**Files:**
- Modify: `js/app.js:74-117`

- [ ] **Step 1: 重写 connectDevice 方法**

```javascript
  connectDevice(deviceId) {
    // 查找设备（先从当前路口，再从最近连接）
    let device = null;
    const intersectionId = this.state.currentIntersectionId;
    if (intersectionId) {
      device = getDevices(intersectionId).find(d => d.id === deviceId);
    }
    if (!device) {
      device = getRecentConnections().find(d => d.id === deviceId);
    }
    if (!device) return;

    // 去重：已在连接列表中则直接切换到该标签
    const existing = this.state.connectedDevices.find(
      d => d.device.id === device.id
    );
    if (existing) {
      this.state.activeDeviceId = device.id;
      this.go('devices');  // 重新进入远程组装多标签顶栏
      return;
    }

    // 处理离线设备
    if (device.status === 'offline') {
      showModal({
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>',
        title: '设备离线',
        desc: `${device.name} 当前处于离线状态，无法建立远程连接。`,
        confirmText: '知道了',
        confirmClass: 'btn-muted'
      });
      return;
    }

    // 处理待连接设备：模拟连接
    const doConnect = (targetDevice) => {
      targetDevice.status = 'connected';
      this.state.connectedDevices.push({
        device: { ...targetDevice },
        connectedAt: Date.now()
      });
      this.state.activeDeviceId = targetDevice.id;
      this.state.connectionTimers[targetDevice.id] = 0;
      addToRecent(targetDevice);
      this.go('devices');
    };

    if (device.status === 'pending') {
      const button = window.event && window.event.currentTarget;
      if (button) {
        button.textContent = '连接中...';
        button.disabled = true;
        button.style.opacity = '0.7';
      }
      setTimeout(() => doConnect(device), 600);
      return;
    }

    doConnect(device);
  },
```

- [ ] **Step 2: 新增 closeTab 方法到 App**

在 `connectDevice` 后面追加：

```javascript
  closeTab(deviceId) {
    const idx = this.state.connectedDevices.findIndex(
      d => d.device.id === deviceId
    );
    if (idx === -1) return;
    this.state.connectedDevices.splice(idx, 1);
    delete this.state.connectionTimers[deviceId];

    if (this.state.connectedDevices.length === 0) {
      // 最后一个标签关闭 → 退出远程
      this.state.activeDeviceId = null;
      // 由 remote.js 调用 rebuildShell + go('intersections')
      return false;  // 返回 false 表示需要退出
    }

    // 切换到相邻标签
    const newIdx = Math.min(idx, this.state.connectedDevices.length - 1);
    this.state.activeDeviceId = this.state.connectedDevices[newIdx].device.id;
    return true;  // 返回 true 表示仍在远程中
  },
```

- [ ] **Step 3: 新增 switchTab 方法**

```javascript
  switchTab(deviceId) {
    if (this.state.activeDeviceId === deviceId) return;
    // 保存当前设备计时器秒数
    const activeId = this.state.activeDeviceId;
    // remote.js 管理计时器，此处只切换 ID
    this.state.activeDeviceId = deviceId;
  },
```

- [ ] **Step 4: 提交**

```bash
git add js/app.js
git commit -m "feat: connectDevice 追加模式 + closeTab/switchTab"
```

---

### Task 3: 重写 remote.js 渲染函数

**Files:**
- Modify: `js/pages/remote.js` (整个文件重写)

- [ ] **Step 1: 替换全局变量和 timer 管理**

```javascript
/**
 * 远程桌面页 — 多标签版
 */

let collapseTimer = null;
let timerInterval = null;    // 单一 setInterval

// 悬浮球拖拽状态
let dragState = null;

// 悬浮球常量
const BALL = 56;
const MARGIN = 24;
const HIDDEN = 10;
```

- [ ] **Step 2: 编写 renderRemote — 顶栏标签渲染**

```javascript
function renderRemote() {
  const devices = App.state.connectedDevices;
  if (!devices.length) return;

  const activeId = App.state.activeDeviceId;
  const activeEntry = devices.find(d => d.device.id === activeId) || devices[0];

  // 构建标签 HTML
  const tabsHtml = devices.map(entry => {
    const d = entry.device;
    const isActive = d.id === activeEntry.device.id;
    return `
      <div class="remote-tab ${isActive ? 'active' : ''}" onclick="App.switchTab('${d.id}'); renderRemote();">
        <span class="remote-tab-name">${d.name}</span>
        <span class="remote-tab-close" onclick="event.stopPropagation(); closeRemoteTab('${d.id}')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </span>
      </div>
    `;
  }).join('');

  const app = document.getElementById('app');
  app.innerHTML = `
    <div style="width:100%;height:100%;background:var(--bg-primary);position:relative;overflow:hidden;display:flex;flex-direction:column;">
      <!-- 远程顶栏 -->
      <div class="remote-topbar" id="remote-topbar">
        <div class="remote-topbar-row">
          <div class="remote-tabs">
            ${tabsHtml}
            <div class="remote-tab remote-tab-add" onclick="addRemoteTab()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </div>
          </div>
        </div>
        <div class="remote-topbar-info">
          <span style="color:var(--live);">● 已连接</span>
          <span>&nbsp;·&nbsp;${activeEntry.device.intersectionName}</span>
          <span>&nbsp;·&nbsp;连接时长 <span id="remote-timer" style="font-family:'D-DIN',sans-serif;">${formatTime(App.state.connectionTimers[activeEntry.device.id] || 0)}</span></span>
        </div>
      </div>

      <!-- 远程内容区 -->
      <div class="remote-content">
        ${renderRemotePanels(activeEntry.device)}
      </div>

      <!-- 悬浮球 -->
      <div class="float-ball-wrap" data-edge="right">
        <div class="float-ball" onclick="toggleFloatMenu()">
          <svg><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>
        </div>
      </div>
    </div>
  `;

  // 启动计时器
  startRemoteTimer(activeEntry.device.id);

  // 收起联动
  const ball = document.querySelector('.float-ball');
  const wrap = document.querySelector('.float-ball-wrap');
  const topbar = document.querySelector('.remote-topbar');
  if (ball && wrap && topbar) {
    scheduleCollapse();
    ball.addEventListener('mouseenter', expandAll);
    ball.addEventListener('mouseleave', scheduleCollapse);
    document.addEventListener('mousemove', onTopEdgeCheck);
    ball.addEventListener('pointerdown', onBallPointerDown);
    document.addEventListener('pointermove', onBallPointerMove);
    document.addEventListener('pointerup', onBallPointerUp);
  }
}
```

- [ ] **Step 3: 4 宫格面板渲染**

```javascript
function renderRemotePanels(device) {
  return `
    <div class="glass-card no-click">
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
        <div><p style="font-size:10px;color:var(--text-tertiary);margin-bottom:4px;">周期时长</p><p style="font-size:28px;font-weight:700;">120<span style="font-size:14px;color:var(--text-tertiary);">s</span></p></div>
      </div>
    </div>
    <div class="glass-card no-click">
      <h3 style="font-size:14px;font-weight:600;margin-bottom:16px;color:var(--text-secondary);">设备信息</h3>
      <div class="remote-config-row"><span style="font-size:12px;color:var(--text-tertiary);">设备名称</span><span style="font-size:13px;font-weight:600;">${device.name}</span></div>
      <div class="remote-config-row"><span style="font-size:12px;color:var(--text-tertiary);">设备类型</span><span style="font-size:13px;font-weight:600;">${device.typeName}</span></div>
      <div class="remote-config-row"><span style="font-size:12px;color:var(--text-tertiary);">IP ADDRESS</span><span style="font-size:13px;font-weight:600;font-family:'D-DIN',sans-serif;">${device.ip}</span></div>
      <div class="remote-config-row"><span style="font-size:12px;color:var(--text-tertiary);">MAC</span><span style="font-size:13px;font-weight:600;font-family:'D-DIN',sans-serif;">${device.mac}</span></div>
    </div>
    <div class="glass-card no-click">
      <h3 style="font-size:14px;font-weight:600;margin-bottom:16px;color:var(--text-secondary);">运行状态</h3>
      <div class="remote-stat-row"><span class="status-dot" style="background:var(--live);box-shadow:0 0 6px var(--live-glow);"></span><span class="remote-stat-label">系统状态</span><span class="remote-stat-value" style="color:var(--live);">正常运行</span></div>
      <div class="remote-stat-row"><span class="status-dot" style="background:var(--live);box-shadow:0 0 6px var(--live-glow);"></span><span class="remote-stat-label">连续运行</span><span class="remote-stat-value">4h 23min</span></div>
      <div class="remote-stat-row"><span class="status-dot" style="background:var(--live);box-shadow:0 0 6px var(--live-glow);"></span><span class="remote-stat-label">CPU 温度</span><span class="remote-stat-value">42°C</span></div>
      <div class="remote-stat-row"><span class="status-dot" style="background:var(--live);box-shadow:0 0 6px var(--live-glow);"></span><span class="remote-stat-label">通信状态</span><span class="remote-stat-value" style="color:var(--live);">在线</span></div>
      <div class="remote-stat-row"><span class="status-dot" style="background:var(--live);box-shadow:0 0 6px var(--live-glow);"></span><span class="remote-stat-label">信号输出</span><span class="remote-stat-value">正常</span></div>
    </div>
    <div class="glass-card no-click">
      <h3 style="font-size:14px;font-weight:600;margin-bottom:16px;color:var(--text-secondary);">周期配置</h3>
      <div class="remote-config-row"><span style="font-size:12px;color:var(--text-tertiary);">当前方案</span><span style="font-size:13px;font-weight:600;">工作日方案 A</span></div>
      <div class="remote-config-row"><span style="font-size:12px;color:var(--text-tertiary);">周期时长</span><span style="font-size:13px;font-weight:600;">120s</span></div>
      <div class="remote-config-row"><span style="font-size:12px;color:var(--text-tertiary);">相位数</span><span style="font-size:13px;font-weight:600;">4 相位</span></div>
      <div class="remote-config-row"><span style="font-size:12px;color:var(--text-tertiary);">方案切换</span><span style="font-size:13px;font-weight:600;color:var(--accent);">手动</span></div>
    </div>
  `;
}
```

- [ ] **Step 4: 提交**

```bash
git add js/pages/remote.js
git commit -m "feat: 重写 renderRemote 支持多标签顶栏"
```

---

### Task 4: 计时器 + 收起联动 + 标签交互

**Files:**
- Modify: `js/pages/remote.js`（继续追加函数）

- [ ] **Step 1: 独立计时器管理**

```javascript
function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function startRemoteTimer(deviceId) {
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    App.state.connectionTimers[deviceId] = (App.state.connectionTimers[deviceId] || 0) + 1;
    const el = document.getElementById('remote-timer');
    if (el) el.textContent = formatTime(App.state.connectionTimers[deviceId]);
    // 相位倒计时
    const phaseEl = document.getElementById('phase-timer');
    if (phaseEl) {
      let ps = (App.state._phaseSeconds || 32) - 1;
      if (ps <= 0) ps = 32;
      App.state._phaseSeconds = ps;
      phaseEl.textContent = ps;
    }
  }, 1000);
}
```

- [ ] **Step 2: 顶栏+悬浮球收起联动**

```javascript
function expandAll() {
  clearTimeout(collapseTimer);
  const wrap = document.querySelector('.float-ball-wrap');
  const topbar = document.getElementById('remote-topbar');
  if (wrap) { removeCollapse(wrap); wrap.classList.remove('collapsed'); }
  if (topbar) topbar.classList.remove('collapsed');
}

function scheduleCollapse() {
  clearTimeout(collapseTimer);
  collapseTimer = setTimeout(() => {
    const wrap = document.querySelector('.float-ball-wrap');
    const topbar = document.getElementById('remote-topbar');
    if (wrap) { applyCollapse(wrap); wrap.classList.add('collapsed'); }
    if (topbar) topbar.classList.add('collapsed');
  }, 3000);
}

function onTopEdgeCheck(e) {
  if (e.clientY <= 6) expandAll();
  else if (e.clientY > 64) scheduleCollapse();
}
```

- [ ] **Step 3: 标签关闭和新增交互**

```javascript
function closeRemoteTab(deviceId) {
  const count = App.state.connectedDevices.length;
  if (count === 1) {
    // 最后一个标签 → 确认弹框
    showModal({
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>',
      title: '断开连接',
      desc: '断开后将退出远程桌面，确定要断开吗？',
      confirmText: '断开',
      confirmClass: 'btn-danger',
      onConfirm: () => {
        App.state.activeDeviceId = null;
        App.state.connectedDevices = [];
        App.state.connectionTimers = {};
        stopRemoteTimers();
        App.rebuildShell();
        App.go('intersections');
      }
    });
  } else {
    // 多个标签 → 直接关闭
    App.closeTab(deviceId);
    renderRemote();
  }
}

function addRemoteTab() {
  showModal({
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>',
    title: '连接新设备',
    desc: '返回系统设备列表，选择新的设备进行远程连接？',
    confirmText: '返回系统',
    confirmClass: 'btn-primary',
    onConfirm: () => {
      stopRemoteTimers();
      App.rebuildShell();
      App.go('devices');
    }
  });
}
```

- [ ] **Step 4: 悬浮球菜单（更新：断开仅影响当前设备）**

```javascript
function toggleFloatMenu() {
  const activeEntry = App.state.connectedDevices.find(
    d => d.device.id === App.state.activeDeviceId
  );
  const deviceName = activeEntry ? activeEntry.device.name : '当前设备';

  showModal({
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    title: deviceName,
    desc: '选择要执行的操作',
    confirmText: '返回系统',
    confirmClass: 'btn-primary',
    cancelText: '断开连接',
    cancelClass: 'btn-danger',
    onConfirm: () => {
      stopRemoteTimers();
      App.rebuildShell();
      App.go('devices');
    },
    onCancel: () => {
      // 断开当前活跃设备
      const count = App.state.connectedDevices.length;
      if (count <= 1) {
        App.state.activeDeviceId = null;
        App.state.connectedDevices = [];
        App.state.connectionTimers = {};
        stopRemoteTimers();
        App.rebuildShell();
        App.go('intersections');
      } else {
        App.closeTab(App.state.activeDeviceId);
        renderRemote();
      }
    }
  });
}
```

- [ ] **Step 5: exitRemote/disconnectRemote/stopRemoteTimers 更新**

```javascript
function exitRemote() {
  stopRemoteTimers();
  App.rebuildShell();
  App.go('devices');
}

function disconnectRemote() {
  // 断开当前活跃设备
  const count = App.state.connectedDevices.length;
  if (count <= 1) {
    App.state.activeDeviceId = null;
    App.state.connectedDevices = [];
    App.state.connectionTimers = {};
    stopRemoteTimers();
    App.rebuildShell();
    App.go('intersections');
  } else {
    App.closeTab(App.state.activeDeviceId);
    renderRemote();
  }
}

function stopRemoteTimers() {
  clearInterval(timerInterval);
  clearTimeout(collapseTimer);
  timerInterval = null;
  collapseTimer = null;
  dragState = null;
  document.removeEventListener('mousemove', onTopEdgeCheck);
  document.removeEventListener('pointermove', onBallPointerMove);
  document.removeEventListener('pointerup', onBallPointerUp);
}
```

- [ ] **Step 6: 提交**

```bash
git add js/pages/remote.js
git commit -m "feat: 独立计时器 + 收起联动 + 标签交互 + 悬浮球更新"
```

---

### Task 5: 悬浮球拖拽逻辑（保持不变，略作适配）

**Files:**
- Modify: `js/pages/remote.js`（移植现有拖拽函数，无需改动）

- [ ] **Step 1: 从当前 remote.js 复制拖拽相关函数**

保持以下函数不变，直接放入新 remote.js 末尾：
- `snapToEdge(wrap)`
- `applyCollapse(wrap)`
- `removeCollapse(wrap)`
- `onBallPointerDown(e)`
- `onBallPointerMove(e)`
- `onBallPointerUp(e)`

无需修改任何代码，因为拖拽逻辑与多标签无关。

- [ ] **Step 2: 提交**

```bash
git add js/pages/remote.js
git commit -m "feat: 移植悬浮球拖拽函数到多标签版本"
```

---

### Task 6: CSS 新增标签样式 + 顶栏双行布局

**Files:**
- Modify: `css/style.css:279-283`

- [ ] **Step 1: 更新 .remote-topbar 样式**

```css
/* Remote desktop */
.remote-topbar {
  height: 64px; display: flex; flex-direction: column; justify-content: center; gap: 6px;
  padding: 0 20px; flex-shrink: 0;
  background: rgba(5,6,15,0.8); backdrop-filter: blur(30px); border-bottom: 1px solid var(--divider-subtle);
  transition: transform 0.5s cubic-bezier(0.25, 0.8, 0.25, 1.2);
  z-index: 50;
}
.remote-topbar.collapsed {
  transform: translateY(-100%);
}

/* 标签行 */
.remote-topbar-row {
  display: flex; align-items: center; height: 30px;
}

/* 标签列表 */
.remote-tabs {
  display: flex; align-items: center; gap: 6px; flex: 1; overflow-x: auto;
  scrollbar-width: none; -ms-overflow-style: none;
}
.remote-tabs::-webkit-scrollbar { display: none; }

/* 信息行 */
.remote-topbar-info {
  display: flex; align-items: center; font-size: 11px; color: var(--text-tertiary);
  padding-left: 2px;
}
```

- [ ] **Step 2: 标签胶囊样式**

```css
/* 设备标签 */
.remote-tab {
  display: flex; align-items: center; gap: 6px;
  padding: 5px 10px 5px 14px;
  border-radius: 8px; font-size: 13px; font-weight: 500; cursor: pointer;
  color: var(--text-tertiary); background: transparent;
  border: 1px solid transparent;
  white-space: nowrap; user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition: all 0.25s ease;
}
.remote-tab:hover { color: var(--text-secondary); background: var(--surface); }
.remote-tab:active { transform: scale(0.96); }

/* 活跃标签 */
.remote-tab.active {
  background: var(--accent-gradient); color: #fff; font-weight: 600;
  border-color: transparent;
  box-shadow: 0 2px 12px var(--accent-glow);
}

/* 关闭按钮 */
.remote-tab-close {
  display: flex; align-items: center; justify-content: center;
  width: 22px; height: 22px; border-radius: 6px; flex-shrink: 0;
  transition: all 0.2s;
}
.remote-tab-close svg { width: 14px; height: 14px; stroke: currentColor; pointer-events: none; }
.remote-tab-close:hover { background: rgba(255,95,95,0.15); color: var(--off); }
.remote-tab-close:active { background: rgba(255,95,95,0.3); }

/* 活跃标签的关闭按钮用白色 */
.remote-tab.active .remote-tab-close { color: rgba(255,255,255,0.6); }
.remote-tab.active .remote-tab-close:hover { background: rgba(255,255,255,0.15); color: #fff; }

/* + 按钮 */
.remote-tab-add {
  display: flex; align-items: center; justify-content: center;
  width: 32px; height: 32px; border-radius: 8px; cursor: pointer;
  color: var(--text-tertiary); flex-shrink: 0;
  transition: all 0.25s ease;
  -webkit-tap-highlight-color: transparent;
}
.remote-tab-add svg { width: 16px; height: 16px; stroke: currentColor; pointer-events: none; }
.remote-tab-add:hover { color: var(--accent); background: var(--surface); }
.remote-tab-add:active { transform: scale(0.92); }
```

- [ ] **Step 3: 提交**

```bash
git add css/style.css
git commit -m "style: 远程多标签顶栏样式"
```

---

### Task 7: App.rebuildShell 适配

**Files:**
- Modify: `js/app.js:120-175`

- [ ] **Step 1: 确保 rebuildShell 在新旧路径中都能工作**

`rebuildShell()` 会从 `#tpl-shell` 模板重建 App Shell。远程页面渲染时 `connectedDevices` 保存在 `App.state` 中，不受 DOM 重建影响。无需修改 `rebuildShell`，但需要验证从远程返回设备页再进入远程时，标签正确恢复。

- [ ] **Step 2: 提交**

```bash
git commit --allow-empty -m "doc: rebuildShell 多标签适配说明（无需改动）"
```

---

### Task 8: 端到端验证

- [ ] **Step 1: 验证基础流程**

打开 `index.html`，逐项检查：
1. 登录 → 进入路口感知
2. 点击开泰大道-科丰路 → 看到 2 台 connected 设备
3. 点击「进入设备」→ 进入远程，顶栏显示 2 个标签
4. 标签显示为「信号控制机 #1」「信号控制机 #2」（或其他 2 台 connected 设备）
5. 活跃标签有渐变高亮，非活跃标签半透明
6. 右侧显示「● 已连接 · 开泰大道-科丰路 · 连接时长 00:00」

- [ ] **Step 2: 验证标签切换**

1. 点击非活跃标签 → 切换到另一个设备
2. 右下侧设备信息面板更新（设备名、IP、MAC 变化）
3. 连接时长正常计时
4. 顶栏信息区更新为当前设备的路口名

- [ ] **Step 3: 验证关闭标签**

1. 关闭一个标签（点击 ×）→ 标签消失，自动切换到另一个
2. 关闭最后一个标签 → 弹出确认框 → 确认后回到路口列表

- [ ] **Step 4: 验证 + 按钮**

1. 点击顶栏 [+] 按钮 → 弹确认框 → 点「返回系统」
2. 回到设备页 → 连接一个新设备（如另一个路口的 pending 设备）
3. 自动进入远程 → 新标签出现在列表中

- [ ] **Step 5: 验证收起/展开联动**

1. 进入远程 → 3 秒后顶栏上滑消失 + 悬浮球半隐藏
2. 鼠标移到屏幕顶部 6px → 顶栏下滑 + 悬浮球展开
3. 鼠标离开顶部 → 3 秒后收起

- [ ] **Step 6: 验证悬浮球**

1. 拖拽悬浮球 → 吸附到最近边 → 3 秒后半隐藏
2. 点击悬浮球 → 弹操作框 →「返回系统」/「断开连接」
3. 「断开连接」断开当前活跃设备

- [ ] **Step 7: 验证去重**

1. 同一台设备再次点击「进入设备」→ 不重复添加，直接切换到已有标签

---

### Task 9: 最终提交

- [ ] **Step 1: 提交所有剩余变更**

```bash
git add -A
git commit -m "feat: 远程桌面多标签切换完整实现"
```
