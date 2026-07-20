/**
 * 应用核心 - 路由 & 状态管理
 */

const App = {
  state: {
    loggedIn: true,
    currentPage: 'intersections',
    currentIntersectionId: null,
    currentDevice: null,
    connectedDevices: [],      // [{ device, connectedAt }]
    activeDeviceId: null,      // 当前活跃的设备 ID
    connectionTimers: {},      // { [deviceId]: seconds }
    disconnectedIds: new Set(), // 曾断开连接的设备 ID
    filters: {
      status: 'all',
      deviceType: 'all'
    }
  },

  init() {
    // 初始化主题
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeButtons(savedTheme);
    // 预填最近连接示意数据
    ensureMockRecentData();
    // 启动时钟
    this.startClock();

    // 检查登录状态
    if (sessionStorage.getItem('loggedIn') === 'true') {
      this.state.loggedIn = true;
      this.go('intersections');
    } else {
      this.state.loggedIn = false;
      renderLogin();
    }
  },

  startClock() {
    const update = () => {
      const now = new Date();
      const h = String(now.getHours()).padStart(2, '0');
      const m = String(now.getMinutes()).padStart(2, '0');
      const el = document.getElementById('topbar-time');
      if (el) el.textContent = `${h}:${m}`;
    };
    update();
    setInterval(update, 10000); // 每 10 秒更新
  },

  go(page) {
    this.state.currentPage = page;
    // 更新侧边栏状态
    document.querySelectorAll('.sidebar-item').forEach(el => {
      el.classList.toggle('active', el.dataset.page === page);
    });
    // 渲染页面内容
    const content = document.getElementById('content');
    const tpl = document.getElementById(`tpl-${page}`);
    if (tpl && content) {
      content.innerHTML = '';
      content.appendChild(tpl.content.cloneNode(true));
      // 页面特有初始化
      if (page === 'intersections') renderIntersections();
      if (page === 'devices') renderDevices();
      if (page === 'recent') renderRecent();
      if (page === 'settings') renderSettings();
    }
  },

  openIntersection(id) {
    this.state.currentIntersectionId = id;
    this.go('devices');
  },

  connectDevice(deviceId) {
    // 先从当前路口查找设备
    let device = null;
    const intersectionId = this.state.currentIntersectionId;
    if (intersectionId) {
      device = getDevices(intersectionId).find(d => d.id === deviceId);
    }
    // 没找到则从最近连接中查找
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
      renderRemote();
      return;
    }

    if (device.status === 'offline') {
      showModal({
        icon: '<svg><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>',
        title: '设备离线',
        desc: `${device.name} 当前处于离线状态，无法建立远程连接。`,
        confirmText: '知道了',
        confirmClass: 'btn-muted'
      });
      return;
    }

    const doConnect = (targetDevice) => {
      targetDevice.status = 'connected';
      this.state.disconnectedIds.delete(targetDevice.id);
      // 首次进入远程时，自动加载所有路口已 connected 的设备
      if (!this.state.connectedDevices.length) {
        INTERSECTIONS.forEach(inter => {
          getDevices(inter.id).filter(d => d.status === 'connected').forEach(d => {
            if (!this.state.connectedDevices.find(cd => cd.device.id === d.id)) {
              this.state.connectedDevices.push({
                device: { ...d },
                connectedAt: Date.now() - 120000
              });
              this.state.connectionTimers[d.id] = 0;
            }
          });
        });
      }
      // 如果目标设备还没被加入（如从非本路口手动连接），追加上去
      if (!this.state.connectedDevices.find(cd => cd.device.id === targetDevice.id)) {
        this.state.connectedDevices.push({
          device: { ...targetDevice },
          connectedAt: Date.now()
        });
        this.state.connectionTimers[targetDevice.id] = 0;
      }
      this.state.activeDeviceId = targetDevice.id;
      renderRemote();
    };

    if (device.status === 'pending') {
      const button = window.event && window.event.currentTarget;
      if (button) {
        button.textContent = '连接中...';
        button.disabled = true;
        button.style.opacity = '0.7';
      }
      setTimeout(() => doConnect({ ...device, status: 'connected' }), 600);
      return;
    }

    doConnect(device);
  },

  closeTab(deviceId) {
    const idx = this.state.connectedDevices.findIndex(
      d => d.device.id === deviceId
    );
    if (idx === -1) return;
    this.state.connectedDevices.splice(idx, 1);
    delete this.state.connectionTimers[deviceId];
    this.state.disconnectedIds.add(deviceId);

    if (this.state.connectedDevices.length === 0) {
      this.state.activeDeviceId = null;
      return false;
    }

    const newIdx = Math.min(idx, this.state.connectedDevices.length - 1);
    this.state.activeDeviceId = this.state.connectedDevices[newIdx].device.id;
    return true;
  },

  switchTab(deviceId) {
    if (this.state.activeDeviceId === deviceId) return;
    this.state.activeDeviceId = deviceId;
  },

  // 获取设备的实际连接状态（同步远程连接）
  getDeviceStatus(deviceId) {
    if (this.state.connectedDevices.some(cd => cd.device.id === deviceId)) {
      return 'connected';
    }
    if (this.state.disconnectedIds.has(deviceId)) {
      return 'pending';
    }
    return null;
  },

  rebuildShell() {
    // 重建 App Shell（从远程桌面返回时）
    // 只替换 #app 区域，不动 template 标签
    const shellContent = document.getElementById('tpl-shell').innerHTML;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = shellContent;
    const newApp = wrapper.firstElementChild;
    const oldApp = document.getElementById('app');
    oldApp.replaceWith(newApp);
    // 重新绑定事件
    this.bindShellEvents();
  },

  bindShellEvents() {
    // 点击主题按钮
    const themeBtn = document.querySelector('.topbar-right .topbar-btn');
    if (themeBtn) {
      themeBtn.onclick = () => this.toggleTheme();
    }
    // 退出登录按钮（最后一个 sidebar-item）
    const sidebarItems = document.querySelectorAll('.sidebar-item');
    sidebarItems.forEach(item => {
      const page = item.dataset.page;
      if (page === 'logout') {
        item.onclick = () => this.logout();
      } else {
        item.onclick = () => this.go(page);
      }
    });
  },

  toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme');
    this.setTheme(cur === 'light' ? 'dark' : 'light');
  },

  setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    updateThemeButtons(theme);
  },

  logout() {
    showModal({
      icon: '<svg><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
      title: '退出登录',
      desc: '确定要退出当前账号吗？',
      confirmText: '退出',
      confirmClass: 'btn-danger',
      onConfirm: () => {
        this.state.loggedIn = false;
        sessionStorage.removeItem('loggedIn');
        renderLogin();
      }
    });
  }
};

/**
 * 通用系统弹窗
 * @param {Object} options - { icon, title, desc, confirmText, confirmClass, onConfirm, cancelText, cancelClass, onCancel }
 */
function showModal(options) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-card">
      <div class="modal-icon">${options.icon || ''}</div>
      <div class="modal-title">${options.title || '提示'}</div>
      <div class="modal-desc">${options.desc || ''}</div>
      <div class="modal-actions">
        <button class="btn ${options.cancelClass || 'btn-muted'}" id="modal-cancel">${options.cancelText || '取消'}</button>
        <button class="btn ${options.confirmClass || 'btn-primary'}" id="modal-confirm">${options.confirmText || '确定'}</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const close = () => {
    overlay.style.animation = 'modalFadeIn 0.15s ease reverse';
    setTimeout(() => overlay.remove(), 150);
  };

  overlay.querySelector('#modal-cancel').onclick = () => {
    close();
    if (options.onCancel) options.onCancel();
  };
  overlay.querySelector('#modal-confirm').onclick = () => {
    close();
    if (options.onConfirm) options.onConfirm();
  };
  // 点击遮罩关闭
  overlay.onclick = (e) => { if (e.target === overlay) close(); };
}
