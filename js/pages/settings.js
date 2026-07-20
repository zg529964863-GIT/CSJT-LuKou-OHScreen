/**
 * 系统设置页
 */

function renderSettings() {
  const max = parseInt(localStorage.getItem(MAX_RECENT_STORAGE_KEY) || String(DEFAULT_MAX_RECENT), 10);
  const el = document.getElementById('max-recent-value');
  if (el) el.textContent = max;

  const theme = localStorage.getItem('theme') || 'dark';
  updateThemeButtons(theme);
}

function adjustMaxRecent(delta) {
  let max = parseInt(localStorage.getItem(MAX_RECENT_STORAGE_KEY) || String(DEFAULT_MAX_RECENT), 10);
  max = Math.max(5, Math.min(100, max + delta));
  localStorage.setItem(MAX_RECENT_STORAGE_KEY, String(max));

  const el = document.getElementById('max-recent-value');
  if (el) el.textContent = max;

  // 裁剪现有记录
  let recent = getRecentConnections();
  if (recent.length > max) {
    recent = recent.slice(0, max);
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recent));
  }
}

function updateThemeButtons(theme) {
  const lightBtn = document.getElementById('theme-light');
  const darkBtn = document.getElementById('theme-dark');
  if (lightBtn && darkBtn) {
    lightBtn.style.background = theme === 'light' ? 'var(--accent-gradient)' : 'transparent';
    lightBtn.style.color = theme === 'light' ? '#fff' : 'var(--text-tertiary)';
    lightBtn.style.boxShadow = theme === 'light' ? '0 2px 8px rgba(91,141,239,0.2)' : 'none';
    darkBtn.style.background = theme === 'dark' ? 'var(--accent-gradient)' : 'transparent';
    darkBtn.style.color = theme === 'dark' ? '#fff' : 'var(--text-tertiary)';
    darkBtn.style.boxShadow = theme === 'dark' ? '0 2px 8px rgba(91,141,239,0.2)' : 'none';
  }
}
