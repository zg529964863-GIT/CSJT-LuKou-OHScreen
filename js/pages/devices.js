/**
 * 路口设备页
 */

function renderDevices() {
  const intersectionId = App.state.currentIntersectionId;
  const intersection = INTERSECTIONS.find(i => i.id === intersectionId);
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

  let devices = getDevices(intersectionId);
  if (App.state.filters.deviceType !== 'all') {
    devices = devices.filter(d => d.type === App.state.filters.deviceType);
  }

  const grid = document.getElementById('device-grid');
  if (!grid) return;

  grid.innerHTML = devices.map(device => {
    const realStatus = App.getDeviceStatus(device.id) || device.status;
    return `
    <div class="glass-card no-click">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
        <div class="device-icon-wrap"><svg viewBox="0 0 24 24">${device.icon}</svg></div>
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
  `; }).join('');
}

function filterDeviceType(type) {
  App.state.filters.deviceType = type;
  const filters = document.getElementById('device-type-filters');
  if (filters) {
    const tags = filters.querySelectorAll('.filter-tag');
    const types = ['all', 'controller', 'radar', 'signal', 'ai', 'camera', 'display'];
    tags.forEach((tag, idx) => tag.classList.toggle('active', types[idx] === type));
  }
  renderDevices();
}
