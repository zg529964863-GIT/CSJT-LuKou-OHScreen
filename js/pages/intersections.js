/**
 * 路口感知列表页
 */

function renderIntersections() {
  // 先触发 getDevices 计算 onlineCount
  INTERSECTIONS.forEach(i => getDevices(i.id));

  const filtered = App.state.filters.status === 'all'
    ? INTERSECTIONS
    : INTERSECTIONS.filter(i => i.status === App.state.filters.status);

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
}

function filterStatus(status) {
  App.state.filters.status = status;
  document.querySelectorAll('.filter-bar .filter-tag').forEach((el, idx) => {
    const values = ['all', 'live', 'warn', 'offline'];
    el.classList.toggle('active', values[idx] === status);
  });
  renderIntersections();
}

function refreshIntersections() {
  const btn = event.currentTarget;
  btn.style.opacity = '0.5';
  btn.style.pointerEvents = 'none';
  setTimeout(() => {
    btn.style.opacity = '1';
    btn.style.pointerEvents = 'auto';
    renderIntersections();
  }, 600);
}
