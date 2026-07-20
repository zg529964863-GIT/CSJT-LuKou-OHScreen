/**
 * 最近连接页
 */

const RECENT_STORAGE_KEY = 'recent_connections_v5';
const MAX_RECENT_STORAGE_KEY = 'max_recent';
const DEFAULT_MAX_RECENT = 20;

// 首次访问时，预填最近连接的模拟数据
function ensureMockRecentData() {
  const existing = localStorage.getItem(RECENT_STORAGE_KEY);
  if (existing !== null) return;

  const maxRecent = parseInt(localStorage.getItem(MAX_RECENT_STORAGE_KEY) || String(DEFAULT_MAX_RECENT), 10);
  const mockRecent = [];
  const now = Date.now();
  let offset = 0;

  // 从各路口取设备，模拟历史连接记录
  INTERSECTIONS.forEach(intersection => {
    const devices = getDevices(intersection.id);
    devices.forEach(device => {
      if (mockRecent.length < maxRecent) {
        mockRecent.push({
          ...device,
          connectedAt: now - offset * 3600000
        });
        offset++;
      }
    });
  });

  localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(mockRecent));
}

function getRecentConnections() {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function addToRecent(device) {
  let recent = getRecentConnections();
  // 去重：移除同 id 的旧记录
  recent = recent.filter(r => r.id !== device.id);
  // 插入到最前
  recent.unshift({ ...device, connectedAt: Date.now() });
  // 限制最大条数
  const max = parseInt(localStorage.getItem(MAX_RECENT_STORAGE_KEY) || String(DEFAULT_MAX_RECENT), 10);
  recent = recent.slice(0, max);
  localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recent));
}

function clearRecent() {
  showModal({
    icon: '<svg><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    title: '清空记录',
    desc: '确定要清空所有最近连接记录吗？此操作不可恢复。',
    confirmText: '清空',
    confirmClass: 'btn-danger',
    onConfirm: () => {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify([]));
      renderRecent();
    }
  });
}

function renderRecent() {
  let recent = getRecentConnections();

  // 将当前已连接的设备排到最前面（仅会话内，不改 localStorage）
  App.state.connectedDevices.forEach(cd => {
    recent = recent.filter(r => r.id !== cd.device.id);
    recent.unshift({ ...cd.device, connectedAt: cd.connectedAt });
  });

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
      const inter = INTERSECTIONS.find(i => i.id === interId);
      byIntersection[interId] = {
        name: device.intersectionName || (inter ? inter.name : '未知路口'),
        status: inter ? inter.status : 'live',
        devices: []
      };
    }
    byIntersection[interId].devices.push(device);
  });

  let html = '';
  Object.entries(byIntersection).forEach(([interId, { name, status, devices }]) => {
    html += `
      <div style="margin-bottom:24px;">
        <div class="recent-group-header">
          <svg viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
          ${name}
          <div class="status status-${status}" style="font-size:10px;padding:2px 8px;"><span class="status-dot"></span>${status.toUpperCase()}</div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;">
          ${devices.map(device => {
            const realStatus = App.getDeviceStatus(device.id) || device.status;
            return `
            <div class="glass-card no-click">
              <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
                <div class="device-icon-wrap"><svg viewBox="0 0 24 24">${device.icon || '<rect x="6" y="2" width="12" height="20" rx="2"/>'}</svg></div>
                <div style="flex:1;font-size:15px;font-weight:600;">${device.name}</div>
                <div class="status status-${realStatus === 'connected' ? 'live' : realStatus === 'pending' ? 'warn' : 'offline'}">
                  <span class="status-dot"></span>${realStatus === 'connected' ? '已连接' : realStatus === 'pending' ? '待连接' : '离线'}
                </div>
              </div>
              <div class="inner-card">
                <div class="info-col"><span class="info-label">IP ADDRESS</span><span class="info-value">${device.ip}</span></div>
                <div class="info-divider"></div>
                <div class="info-col"><span class="info-label">MAC</span><span class="info-value">${device.mac}</span></div>
              </div>
              <button class="btn ${realStatus === 'connected' ? 'btn-primary' : realStatus === 'pending' ? 'btn-warn' : 'btn-muted'}" style="width:100%;margin-top:14px;" onclick="App.connectDevice('${device.id}')">
                ${realStatus === 'connected' ? '进入设备' : realStatus === 'pending' ? '连接设备' : '尝试连接'}
              </button>
            </div>
          `; }).join('')}
        </div>
      </div>
    `;
  });
  groupsEl.innerHTML = html;
}
