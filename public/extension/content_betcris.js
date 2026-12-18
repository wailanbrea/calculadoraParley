// Betcris widget delegates extraction and saving to the service worker.
(() => {
  if (!/^be\.betcris\.(do|com)$/i.test(location.hostname)) return;
  if (document.getElementById('bsolutions-parley-float')) return;
  const btn = document.createElement('button');
  btn.id = 'bsolutions-parley-float';
  btn.textContent = '⚡ Sincronizar HCE';
  btn.style.cssText = 'position:fixed;bottom:18px;right:18px;z-index:999999;background:#0369a1;color:white;padding:12px 18px;border:0;border-radius:24px;cursor:pointer';
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    btn.textContent = 'Escaneando HCE...';
    try {
      const result = await chrome.runtime.sendMessage({action: 'SYNC_BETCRIS'});
      btn.textContent = result?.count > 0 ? '✅ ' + result.count + ' líneas guardadas' : (result?.message || result?.error || 'No se encontraron líneas HCE');
    } catch (e) { btn.textContent = 'Error: ' + e.message; }
    btn.disabled = false;
  });
  document.body.appendChild(btn);
})();
