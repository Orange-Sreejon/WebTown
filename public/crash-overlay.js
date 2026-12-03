// Catch any error before React loads and show it on screen. A plain script (not a module), loaded straight after
// #crash-overlay, so it runs before the app. It lives in a file rather than inline in index.html so the
// Content-Security-Policy can allow scripts from WebTown's own origin only (src/build/security-headers.ts).
const overlay = document.getElementById('crash-overlay')
window.addEventListener('error', (e) => {
  overlay.style.display = 'block'
  overlay.textContent += '[ERROR] ' + e.message + '\n  at ' + e.filename + ':' + e.lineno + '\n'
})
window.addEventListener('unhandledrejection', (e) => {
  overlay.style.display = 'block'
  overlay.textContent += '[PROMISE] ' + String(e.reason) + '\n'
})
