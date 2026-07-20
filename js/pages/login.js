/**
 * 登录页
 */

function renderLogin() {
  // 隐藏 App Shell，全屏显示登录页
  const app = document.getElementById('app');
  app.style.display = 'none';

  // 创建登录页 DOM
  let loginPage = document.getElementById('login-page');
  if (!loginPage) {
    loginPage = document.createElement('div');
    loginPage.id = 'login-page';
    loginPage.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:var(--bg-primary);overflow:hidden;';
    loginPage.innerHTML = `
      <!-- 背景 Orb -->
      <div style="position:absolute;top:10%;left:5%;width:400px;height:400px;background:var(--accent-glow);border-radius:50%;filter:blur(80px);animation:orbFloat 12s ease-in-out infinite alternate;"></div>
      <div style="position:absolute;bottom:10%;right:15%;width:300px;height:300px;background:rgba(139,108,246,0.08);border-radius:50%;filter:blur(80px);animation:orbFloat 15s ease-in-out infinite alternate 2s;"></div>
      <div style="position:absolute;top:50%;left:60%;width:200px;height:200px;background:var(--live-glow);border-radius:50%;filter:blur(80px);animation:orbFloat 10s ease-in-out infinite alternate 4s;"></div>
      <!-- 网格纹理 -->
      <div style="position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,0.015) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.015) 1px,transparent 1px);background-size:80px 80px;pointer-events:none;"></div>

      <!-- 左上角 Logo -->
      <img src="交鸿logo.png" alt="Logo" style="position:absolute;top:32px;left:32px;height:28px;z-index:10;">

      <div class="glass-card no-click" style="width:440px;padding:48px 48px 44px;z-index:1;">
        <!-- 标题 -->
        <h1 style="text-align:center;font-size:26px;font-weight:700;margin:0 0 4px;letter-spacing:4px;background:linear-gradient(135deg,var(--text-primary) 30%,var(--text-secondary));-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;">鸿蒙路口智慧屏</h1>
        <p style="text-align:center;font-size:11px;color:var(--text-tertiary);margin-bottom:36px;letter-spacing:2px;text-transform:uppercase;">Intersection Intelligent Management</p>

        <!-- 用户名输入组 -->
        <div class="login-input-group" style="margin-bottom:16px;">
          <div class="login-input-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
          </div>
          <input id="login-username" type="text" value="admin" placeholder="请输入用户名" autocomplete="off" spellcheck="false">
        </div>

        <!-- 密码输入组 -->
        <div class="login-input-group" style="margin-bottom:28px;">
          <div class="login-input-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <input id="login-password" type="password" value="admin" placeholder="请输入密码" autocomplete="off" spellcheck="false">
          <div class="login-input-toggle" id="pwd-toggle" onclick="togglePassword()" title="显示密码">
            <svg id="pwd-eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
              <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
              <path d="m14.12 14.12a3 3 0 1 1-4.24-4.24"/>
              <line x1="1" y1="1" x2="23" y2="23"/>
            </svg>
            <svg id="pwd-eye-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="display:none;">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
          </div>
        </div>

        <!-- 登录按钮 -->
        <button class="btn btn-primary login-btn" onclick="doLogin()" style="width:100%;letter-spacing:6px;">
          登 录
        </button>
      </div>
    `;
    document.body.appendChild(loginPage);
  } else {
    loginPage.style.display = 'flex';
  }
}

function togglePassword() {
  const input = document.getElementById('login-password');
  const iconOff = document.getElementById('pwd-eye-off');
  const iconOn = document.getElementById('pwd-eye-on');
  const toggle = document.getElementById('pwd-toggle');

  if (input.type === 'password') {
    input.type = 'text';
    iconOff.style.display = 'none';
    iconOn.style.display = 'block';
    toggle.title = '隐藏密码';
  } else {
    input.type = 'password';
    iconOff.style.display = 'block';
    iconOn.style.display = 'none';
    toggle.title = '显示密码';
  }
}

function doLogin() {
  const username = document.getElementById('login-username').value;
  const password = document.getElementById('login-password').value;
  if (!username || !password) return;

  // 标记已登录
  App.state.loggedIn = true;
  sessionStorage.setItem('loggedIn', 'true');

  // 隐藏登录页，显示 App Shell
  const loginPage = document.getElementById('login-page');
  if (loginPage) loginPage.style.display = 'none';
  const app = document.getElementById('app');
  app.style.display = 'flex';

  // 进入路口感知页
  App.go('intersections');
}
