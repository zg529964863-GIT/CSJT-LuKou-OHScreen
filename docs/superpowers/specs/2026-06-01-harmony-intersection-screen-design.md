# 鸿蒙路口智慧屏 - 设计规格文档

**生成日期:** 2026-06-01
**项目:** 鸿蒙路口智慧屏原型 Demo
**状态:** 待用户确认

---

## 1. 项目概述

### 1.1 产品定位
运行在 23 寸触摸平板上的城市交通路口设备管理应用，通过信控柜触摸屏发现周边路口及其设备，并可远程连接操控各设备。

### 1.2 运行环境
- **分辨率:** 1920×1080 ~ 3840×2160（自适应）
- **输入:** 纯触摸操作，无鼠标键盘
- **部署:** 纯 HTML，双击运行，无后端，无需服务器
- **浏览器:** Chromium 内核最佳

---

## 2. 技术架构

### 2.1 单文件架构
```
index.html (单文件)
  ├─ <template id="login"> 登录页模板
  ├─ <template id="intersections"> 路口感知列表
  ├─ <template id="devices"> 路口设备页
  ├─ <template id="recent"> 最近连接页
  ├─ <template id="settings"> 系统设置页
  ├─ <template id="remote"> 远程桌面页
  └─ <script> 路由引擎 + 数据层
```

**特点:**
- 页面切换无白屏，JS 动态替换 DOM
- URL 保持为 `index.html`，无刷新路由
- `file://` 协议兼容，无 CORS 问题
- 所有图片资源本地引用

### 2.2 响应式方案
- `rem` 单位 + `html` 根字体按 viewport 缩放
- 1920px 基准：`1rem = 16px`
- 3840px：自动缩放 ×2
- 卡片/按钮大小保持比例

### 2.3 主题系统
CSS 变量驱动双主题：
```css
:root { /* 暗色 */ }
[data-theme="light"] { /* 亮色 */ }
```
切换逻辑：`localStorage` 持久化，跨会话保持。

---

## 3. 数据结构

### 3.1 模拟数据规模
- **路口:** 10 个（广州科学城真实路口名）
- **每路口设备:** 10-20 个（6 种类型）

### 3.2 路口数据模型
```typescript
interface Intersection {
  id: string;          // "NX-001-A"
  name: string;        // "开泰大道-科丰路"
  road: string;        // "开泰大道"
  status: "live" | "warn" | "offline";
  isLocal: boolean;    // 是否本路口
  deviceCount: number;
  onlineCount: number;
  devices: Device[];
}
```

### 3.3 设备数据模型
```typescript
interface Device {
  id: string;
  name: string;        // "信号控制机 #1"
  type: "controller" | "radar" | "signal" | "ai" | "camera" | "display";
  status: "connected" | "pending" | "offline";
  ip: string;          // "192.168.1.101"
  mac: string;         // "00:1A:2B:3C:4D:01"
  lastConnected?: number; // timestamp
}
```

### 3.4 最近连接存储
```typescript
// localStorage key: "recent_connections"
interface RecentConnection {
  intersectionId: string;
  intersectionName: string;
  device: Device;
  connectedAt: number; // timestamp
}

// localStorage key: "settings"
interface Settings {
  theme: "dark" | "light";
  maxRecentConnections: number; // 默认 20
}
```

---

## 4. 页面层级 & 导航

```
登录页 (全屏无侧边栏)
  ↓
路口感知列表 (App Shell: 顶栏 + 侧边栏 + 内容)
  ↓ 点击路口卡片
路口设备页
  ↓ 点击"进入设备"
远程桌面 (全屏覆盖)
  ↓ 点击悬浮球 → 返回系统
路口感知列表

侧边栏常驻:
  ├─ 路口感知
  ├─ 最近连接
  ├─ 系统设置
  └─ 退出登录
```

---

## 5. 页面详细设计

### 5.1 登录页
- **布局:** 居中毛玻璃卡片（420px 宽）
- **背景:** 深空紫黑 + 3 个浮动发光 Orb + 细网格纹理
- **元素:** Logo + 系统名称 + 用户名输入 + 密码输入 + 登录按钮
- **动效:** Orb 缓慢浮动；输入框 focus 时边框发光；按钮渐变 hover

### 5.2 路口感知列表
- **布局:** 3 列卡片网格
- **卡片内容:**
  - 顶部：状态标识（LIVE/WARN/OFFLINE）+ 本路口徽章
  - 中间：路口名称（大号）+ 所属道路（小号）
  - 底部：设备数 / 在线数 + 路口 ID
- **状态动效:**
  - LIVE: 绿色脉冲发光
  - WARN: 黄色呼吸闪烁
  - OFFLINE: 红色半透明无动效
- **过滤:** 状态标签栏 + 路口下拉选择 + 刷新按钮

### 5.3 路口设备页
- **布局:** 3 列卡片网格
- **顶部区:** 返回按钮 + 路口名称 + 路口 ID + 状态标识
- **过滤:** 6 种设备类型标签
- **卡片结构（横排）:**
  - 左侧：设备图标 + 设备名称
  - 右侧：状态标识（已连接/待连接/离线）
- **内卡片（下方）:** IP ADDRESS + MAC 左右分栏，标题在上，值在下
- **按钮:** 进入设备 / 连接设备 / 尝试连接（按状态区分颜色）

### 5.4 最近连接页
- 按路口分组展示
- 设备卡片同路口设备页
- 无设备时显示空状态

### 5.5 系统设置页
- **外观设置:** 亮色/暗色主题切换
- **连接记录:** 最大记录数调节器（+/-）+ 清空记录按钮
- **关于系统:** 系统名称 + 版本号

### 5.6 远程桌面
- **布局:** 4 宫格面板示意
  - 左上：信号相位状态
  - 右上：运行状态
  - 左下：周期配置
  - 右下：故障记录
- **悬浮球:** 右下角圆形，带浮动动画，点击弹出菜单
- **菜单:** 返回系统（不断开） / 断开连接

---

## 6. 组件库规范

### 6.1 玻璃卡片 (glass-card)
```css
background: linear-gradient(145deg, rgba(255,255,255,0.07), rgba(255,255,255,0.02));
backdrop-filter: blur(40px) saturate(1.5);
border: 1px solid rgba(255,255,255,0.1);
border-radius: 20px;
```
- 顶部高光线 `::before`
- 角落径向渐变光晕 `::after`
- 按压缩放动画

### 6.2 状态指示器
- **LIVE:** `#00E5A0` + 脉冲发光
- **WARN:** `#FFBE2E` + 呼吸闪烁
- **OFFLINE:** `#FF5F5F` 半透明

### 6.3 主按钮
- 蓝紫渐变背景
- 顶部半透明白色高光
- 按压缩放

### 6.4 内卡片
- 背景透明度更低
- 圆角 12px
- 左右分栏 + 竖线分隔
- 标签 9px 大写浅色，值 12px D-DIN

---

## 7. 交互动效清单

| 动效 | 描述 |
|------|------|
| LIVE 脉冲 | 状态点周期性发光扩散 |
| WARN 呼吸 | 黄色点亮度呼吸起伏 |
| 卡片按压缩放 | 触摸/点击时 scale(0.98) + 边框高亮 |
| 页面过渡 | 新内容淡入 / 旧内容淡出 |
| 侧边栏选中态 | 背景渐变滑入 |
| 登录页 Orb | 三个彩色光球缓慢漂动 |
| 悬浮球 | 上下小幅浮动 + 径向发光 |

---

## 8. 字体

- **D-DIN:** 所有数字、IP、MAC、ID（通过 `unicode-range` 自动应用）
- **PingFang SC / Microsoft YaHei:** 所有中文

---

## 9. 文件结构

```
鸿蒙路口智慧屏/
  ├─ index.html          主文件
  ├─ 交鸿logo.png        Logo
  ├─ fonts/              D-DIN 字体文件
  │   ├─ D-DIN.otf
  │   └─ D-DIN-Bold.otf
  └─ docs/superpowers/specs/
      └─ 2026-06-01-harmony-intersection-screen-design.md  (本文档)
```

---

## 10. 开发优先级

| 优先级 | 模块 |
|--------|------|
| P0 | App Shell + 主题系统 + 路由引擎 |
| P0 | 模拟数据层 |
| P0 | 路口感知列表 |
| P0 | 路口设备页 |
| P1 | 登录页 |
| P1 | 远程桌面 |
| P1 | 最近连接（localStorage） |
| P1 | 系统设置 |
| P2 | 交互动效 |
| P2 | 亮色主题细节调优 |
