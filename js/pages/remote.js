/**
 * 远程桌面页 — 多标签版
 */

let collapseTimer = null;
let timerInterval = null;
let dragState = null;

const BALL = 56;
const MARGIN = 24;
const HIDDEN = 10;

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ========== 主渲染 ==========

function renderRemote() {
  const devices = App.state.connectedDevices;
  if (!devices.length) return;

  // 确保 activeDeviceId 有效
  const activeId = App.state.activeDeviceId;
  const activeEntry = devices.find(d => d.device.id === activeId) || devices[0];
  App.state.activeDeviceId = activeEntry.device.id;

  // 标签 HTML
  const tabsHtml = devices.map(entry => {
    const d = entry.device;
    const isActive = d.id === activeEntry.device.id;
    return `
      <div class="remote-tab ${isActive ? 'active' : ''}" onclick="App.switchTab('${d.id}'); renderRemote();">
        <span class="remote-tab-name">${d.name}</span>
        <span class="remote-tab-close" onclick="event.stopPropagation(); closeRemoteTab('${d.id}')" title="断开连接">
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
      <!-- 远程顶栏：三段式 -->
      <div class="remote-topbar" id="remote-topbar">
        <!-- 左侧：Logo + 系统名称 -->
        <div class="remote-topbar-left">
          <img class="remote-topbar-logo" src="交鸿logo.png" alt="Logo">
          <span class="remote-topbar-sysname">鸿蒙路口智慧屏</span>
        </div>
        <!-- 中部：标签列表 -->
        <div class="remote-topbar-center">
          <div class="remote-tabs">
            ${tabsHtml}
            <div class="remote-tab-add" onclick="addRemoteTab()" title="连接新设备">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </div>
          </div>
        </div>
        <!-- 右侧：当前设备信息 -->
        <div class="remote-topbar-right">
          <span class="remote-info-tag status-live-tag"><span class="status-dot"></span>已连接 · <span id="remote-timer">${formatTime(App.state.connectionTimers[activeEntry.device.id] || 0)}</span></span>
          <span class="remote-info-tag remote-info-name">${activeEntry.device.name}</span>
          <span class="remote-info-tag remote-info-ip">${activeEntry.device.ip}</span>
          <span class="remote-info-tag">${activeEntry.device.intersectionName}</span>
        </div>
      </div>

      <!-- 4 宫格面板 -->
      <div class="remote-content">
        ${renderRemotePanels(activeEntry.device)}
      </div>

      <!-- 悬浮球 -->
      <div class="float-ball-wrap" data-edge="right">
        <div class="float-ball">
          <svg><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>
        </div>
      </div>
    </div>
  `;

  // 启动计时器
  startRemoteTimer(activeEntry.device.id);

  // 收起联动（先移除旧监听避免重复绑定）
  clearTimeout(collapseTimer);
  document.removeEventListener('mousemove', onTopEdgeCheck);
  document.removeEventListener('pointermove', onBallPointerMove);
  document.removeEventListener('pointerup', onBallPointerUp);
  const ball = document.querySelector('.float-ball');
  const wrap = document.querySelector('.float-ball-wrap');
  const topbar = document.getElementById('remote-topbar');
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

// ========== 4 宫格面板 ==========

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

// ========== 计时器 ==========

function startRemoteTimer(deviceId) {
  clearInterval(timerInterval);
  App.state._phaseSeconds = 32;
  timerInterval = setInterval(() => {
    App.state.connectionTimers[deviceId] = (App.state.connectionTimers[deviceId] || 0) + 1;
    const el = document.getElementById('remote-timer');
    if (el) el.textContent = formatTime(App.state.connectionTimers[deviceId]);
    // 相位倒计时
    App.state._phaseSeconds = (App.state._phaseSeconds || 32) - 1;
    if (App.state._phaseSeconds <= 0) App.state._phaseSeconds = 32;
    const phaseEl = document.getElementById('phase-timer');
    if (phaseEl) phaseEl.textContent = App.state._phaseSeconds;
  }, 1000);
}

// ========== 收起/展开联动 ==========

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

// ========== 标签交互 ==========

function closeRemoteTab(deviceId) {
  const entry = App.state.connectedDevices.find(d => d.device.id === deviceId);
  const deviceName = entry ? entry.device.name : '该设备';
  const isLast = App.state.connectedDevices.length === 1;

  showModal({
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>',
    title: '断开连接',
    desc: isLast ? `断开「${deviceName}」后将退出远程桌面，确定要断开吗？` : `确定要断开「${deviceName}」的连接吗？`,
    confirmText: '断开',
    confirmClass: 'btn-danger',
    onConfirm: () => {
      if (isLast) {
        App.state.activeDeviceId = null;
        App.state.connectedDevices = [];
        App.state.connectionTimers = {};
        stopRemoteTimers();
        App.rebuildShell();
        App.go('intersections');
      } else {
        const ok = App.closeTab(deviceId);
        if (ok) renderRemote();
      }
    }
  });
}

function addRemoteTab() {
  showModal({
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>',
    title: '连接新设备',
    desc: '返回路口系统，选择新的设备进行远程连接？',
    confirmText: '返回系统',
    confirmClass: 'btn-primary',
    onConfirm: () => {
      stopRemoteTimers();
      App.rebuildShell();
      App.go('devices');
    }
  });
}

// ========== 悬浮球菜单 ==========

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
    onConfirm: () => exitRemote(),
    onCancel: () => disconnectRemote()
  });
}

function exitRemote() {
  stopRemoteTimers();
  App.rebuildShell();
  App.go('devices');
}

function disconnectRemote() {
  const count = App.state.connectedDevices.length;
  if (count <= 1) {
    App.state.activeDeviceId = null;
    App.state.connectedDevices = [];
    App.state.connectionTimers = {};
    stopRemoteTimers();
    App.rebuildShell();
    App.go('intersections');
  } else {
    const ok = App.closeTab(App.state.activeDeviceId);
    if (ok) renderRemote();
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

// ========== 悬浮球拖动 ==========

function snapToEdge(wrap) {
  const rect = wrap.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cx = rect.left + BALL / 2;
  const cy = rect.top + BALL / 2;
  const distLeft = cx;
  const distRight = vw - cx;
  const distBottom = vh - cy;
  const minDist = Math.min(distLeft, distRight, distBottom);

  let edge, left, top;
  wrap.style.right = 'auto';
  wrap.style.bottom = 'auto';

  if (minDist === distRight) {
    edge = 'right';
    left = vw - BALL - MARGIN;
    top = Math.max(0, Math.min(vh - BALL, rect.top));
  } else if (minDist === distBottom) {
    edge = 'bottom';
    left = Math.max(0, Math.min(vw - BALL, rect.left));
    top = vh - BALL - MARGIN;
  } else {
    edge = 'left';
    left = MARGIN;
    top = Math.max(0, Math.min(vh - BALL, rect.top));
  }

  wrap.dataset.edge = edge;
  wrap.style.left = left + 'px';
  wrap.style.top = top + 'px';
}

function applyCollapse(wrap) {
  const edge = wrap.dataset.edge || 'right';
  const slide = BALL + MARGIN - HIDDEN;
  if (edge === 'right') wrap.style.transform = `translateX(${slide}px)`;
  else if (edge === 'left') wrap.style.transform = `translateX(-${slide}px)`;
  else wrap.style.transform = `translateY(${slide}px)`;
}

function removeCollapse(wrap) {
  wrap.style.transform = '';
}

function onBallPointerDown(e) {
  const ball = e.currentTarget;
  const wrap = ball.parentElement;
  expandAll();
  ball.setPointerCapture(e.pointerId);
  const rect = wrap.getBoundingClientRect();
  dragState = {
    pointerId: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    origLeft: rect.left,
    origTop: rect.top,
    moved: false
  };
  wrap.classList.add('dragging');
  e.preventDefault();
  e.stopPropagation();
}

function onBallPointerMove(e) {
  if (!dragState || e.pointerId !== dragState.pointerId) return;
  const dx = e.clientX - dragState.startX;
  const dy = e.clientY - dragState.startY;
  if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;
  dragState.moved = true;

  const wrap = document.querySelector('.float-ball-wrap');
  if (!wrap) return;

  let newLeft = dragState.origLeft + dx;
  let newTop = dragState.origTop + dy;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  newLeft = Math.max(-BALL + 8, Math.min(vw - 8, newLeft));
  newTop = Math.max(0, Math.min(vh - 8, newTop));

  wrap.style.right = 'auto';
  wrap.style.bottom = 'auto';
  wrap.style.left = newLeft + 'px';
  wrap.style.top = newTop + 'px';
}

function onBallPointerUp(e) {
  if (!dragState || e.pointerId !== dragState.pointerId) return;
  const ball = document.querySelector('.float-ball');
  const wrap = document.querySelector('.float-ball-wrap');
  if (ball) ball.releasePointerCapture(dragState.pointerId);
  if (wrap) {
    wrap.classList.remove('dragging');
    if (!dragState.moved) {
      toggleFloatMenu();
    }
    snapToEdge(wrap);
    scheduleCollapse();
  }
  dragState = null;
}
