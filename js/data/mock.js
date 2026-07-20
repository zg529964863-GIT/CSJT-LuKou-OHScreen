/**
 * 模拟数据 - 广州科学城路口及设备
 */

// 设备类型定义
const DEVICE_TYPES = [
  { id: 'controller', name: '信号控制机', icon: '<rect x="6" y="2" width="12" height="20" rx="2"/><line x1="12" y1="18" x2="12" y2="18.01"/>' },
  { id: 'radar', name: '雷视一体机', icon: '<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/>' },
  { id: 'signal', name: '信号灯', icon: '<circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="6.34" y2="6.34"/><line x1="17.66" y1="17.66" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="6.34" y2="17.66"/><line x1="17.66" y1="6.34" x2="19.07" y2="4.93"/>' },
  { id: 'ai', name: 'AI视频检测器', icon: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>' },
  { id: 'camera', name: '卡口电警', icon: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>' },
  { id: 'display', name: '交通诱导屏', icon: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>' }
];

// 10 个广州科学城路口（onlineCount 在 getDevices 中动态计算）
const INTERSECTIONS = [
  { id: 'NX-001-A', name: '开泰大道-科丰路', road: '开泰大道', status: 'live', isLocal: true, deviceCount: 12 },
  { id: 'NX-002-B', name: '科学大道-神舟路', road: '科学大道', status: 'warn', isLocal: false, deviceCount: 15 },
  { id: 'NX-003-C', name: '揽月路-掬泉路', road: '揽月路', status: 'offline', isLocal: false, deviceCount: 8 },
  { id: 'NX-004-D', name: '开创大道-科翔路', road: '开创大道', status: 'live', isLocal: false, deviceCount: 18 },
  { id: 'NX-005-E', name: '科丰路-映日路', road: '科丰路', status: 'live', isLocal: false, deviceCount: 11 },
  { id: 'NX-006-F', name: '科学大道-开创大道', road: '科学大道', status: 'warn', isLocal: false, deviceCount: 20 },
  { id: 'NX-007-G', name: '光谱西路-科珠路', road: '光谱西路', status: 'live', isLocal: false, deviceCount: 14 },
  { id: 'NX-008-H', name: '科翔路-掬泉路', road: '科翔路', status: 'offline', isLocal: false, deviceCount: 9 },
  { id: 'NX-009-I', name: '开泰大道-光谱西路', road: '开泰大道', status: 'live', isLocal: false, deviceCount: 16 },
  { id: 'NX-010-J', name: '神舟路-科学城大道', road: '神舟路', status: 'live', isLocal: false, deviceCount: 13 }
];

// 设备状态分配：根据路口状态决定
// 只有本路口（开泰大道-科丰路）有 connected 设备，其余路口全部 pending 或 offline
// 因为同一时刻只能远程连接一个路口的设备
function getDeviceStatuses(intersectionStatus, deviceCount, intersectionId) {
  const isLocal = intersectionId === 'NX-001-A'; // 开泰大道-科丰路
  const statuses = [];
  for (let i = 0; i < deviceCount; i++) {
    if (isLocal) {
      // 本路口：前 2 个 connected（正在远程），其余 pending
      statuses.push(i < 2 ? 'connected' : 'pending');
    } else if (intersectionStatus === 'live') {
      // 其他 live 路口：全部 pending（在线但未连接）
      statuses.push('pending');
    } else if (intersectionStatus === 'warn') {
      // warn 路口：约一半 pending，约一半 offline
      statuses.push(i < Math.ceil(deviceCount * 0.5) ? 'pending' : 'offline');
    } else {
      // offline 路口：全部 offline
      statuses.push('offline');
    }
  }
  return statuses;
}

/**
 * 获取指定路口的设备列表
 * @param {string} intersectionId 路口 ID
 * @returns {Array} 设备列表
 */
function getDevices(intersectionId) {
  const intersection = INTERSECTIONS.find(i => i.id === intersectionId);
  if (!intersection) return [];

  const count = intersection.deviceCount;
  const devices = [];
  const statusList = getDeviceStatuses(intersection.status, count, intersectionId);

  for (let i = 0; i < count; i++) {
    const typeIdx = i % DEVICE_TYPES.length;
    const type = DEVICE_TYPES[typeIdx];
    const status = statusList[i];
    const num = Math.floor(i / DEVICE_TYPES.length) + 1;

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
      intersectionName: intersection.name
    });
  }

  // 动态计算在线设备数（connected + pending 都算在线）
  intersection.onlineCount = devices.filter(d => d.status !== 'offline').length;

  return devices;
}
