importScripts('extractors.js');
// Service Worker (Manifest V3) - BSolutions Parley Sync v1.0.4
const API_BASE = "https://calcparley.bsolutions.dev/api.php";

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function waitForTabLoad(tabId, timeoutMs = 12000) {
  return new Promise(resolve => {
    let resolved = false;
    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    }, timeoutMs);

    function listener(id, info) {
      if (id === tabId && info.status === 'complete') {
        if (!resolved) {
          resolved = true;
          clearTimeout(timer);
          chrome.tabs.onUpdated.removeListener(listener);
          resolve();
        }
      }
    }

    chrome.tabs.onUpdated.addListener(listener);
    chrome.tabs.get(tabId).then(tab => {
      if (tab.status === 'complete') listener(tabId, {status: 'complete'});
    }).catch(() => listener(tabId, {status: 'complete'}));
  });
}

function isBetonlineRheUrl(url) {
  if (!url) return false;
  try {
    const u = new URL(url);
    return /(^|\.)betonline\.ag$/i.test(u.hostname) &&
      /^\/sportsbook\/baseball\/r\+h\+e(?:\/|$)/i.test(decodeURIComponent(u.pathname));
  } catch (e) {
    return false;
  }
}

// 1. Sincronizar BetOnline
async function syncBetonline(targetApi) {
  const apiUrl = targetApi ? `${targetApi}?action=save_hce_betonline` : `${API_BASE}?action=save_hce_betonline`;
  
  const allTabs = await chrome.tabs.query({});
  let bolTab = allTabs.find(t => isBetonlineRheUrl(t.url));
  let createdTab = false;

  if (!bolTab) {
    const anyBol = allTabs.find(t => t.url && t.url.includes('betonline.ag'));
    if (anyBol) {
      bolTab = anyBol;
      await chrome.tabs.update(bolTab.id, { url: "https://www.betonline.ag/sportsbook/baseball/r+h+e", active: true });
      await waitForTabLoad(bolTab.id);
      await delay(4000);
    } else {
      bolTab = await chrome.tabs.create({
        url: "https://www.betonline.ag/sportsbook/baseball/r+h+e",
        active: true
      });
      createdTab = true;
      await waitForTabLoad(bolTab.id);
      await delay(4000);
    }
  }

  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: bolTab.id },
      func: scrapeBetonlineDOM
    });

    let res = results[0]?.result;
    // A direct R+H+E navigation can leave the sportsbook shell empty. MLB bootstraps it.
    if (!res?.games?.length) {
      await chrome.tabs.update(bolTab.id, {url: 'https://www.betonline.ag/sportsbook/baseball/mlb'});
      await waitForTabLoad(bolTab.id);
      const retry = await chrome.scripting.executeScript({target: {tabId: bolTab.id}, func: scrapeBetonlineDOM});
      res = retry[0]?.result;
    }
    const games = res?.games || [];

    if (games.length > 0) {
      await saveGames(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ games })
      });
      if (createdTab) {
        try { await chrome.tabs.remove(bolTab.id); } catch(e) {}
      }
      return { success: true, count: games.length, details: res };
    } else {
      return { success: false, count: 0, message: `BetOnline detectado (${bolTab.url}), pero la página tardó en cargar las líneas. Vuelve a intentarlo.` };
    }
  } catch (e) {
    console.error('[BSolutions Sync] Error ejecutando script en BetOnline:', e);
    return { success: false, count: 0, error: e.message };
  }
}

// 2. Sincronizar Betcris
async function syncBetcris(targetApi) {
  const apiUrl = targetApi ? `${targetApi}?action=save_hce_betcris` : `${API_BASE}?action=save_hce_betcris`;

  const allTabs = await chrome.tabs.query({});
  const crisTab = allTabs.find(t => /^https:\/\/be\.betcris\.(?:do|com)\/sportsbook\//i.test(t.url || ''));

  if (!crisTab) {
    return {
      success: false,
      count: 0,
      message: "No se detectó pestaña de Betcris abierta. Abre tu sesión en https://be.betcris.do"
    };
  }

  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: crisTab.id },
      func: scrapeBetcrisDOM
    });

    const res = results[0]?.result;
    const games = res?.games || [];

    if (games.length > 0) {
      await saveGames(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ games, append: true })
      });
      return { success: true, count: games.length, details: res,
        message: res.errors?.length ? 'Betcris: escaneo parcial. ' + res.errors.join('; ') : null };
    } else {
      const uuids = res?.uuidsFound || 0;
      if (res?.errors?.length) return {success: false, count: 0, message: 'Betcris: ' + res.errors.join('; ')};
      return {
        success: false,
        count: 0,
        message: uuids > 0
          ? `Betcris: Se detectaron ${uuids} partidos pero ninguno tiene la línea HCE disponible aún.`
          : `Pestaña Betcris detectada en (${res?.url || crisTab.url}). No se detectaron partidos. Si entraste a un juego, haz clic en Props.`
      };
    }
  } catch (e) {
    console.error('[BSolutions Sync] Error ejecutando script en Betcris:', e);
    return { success: false, count: 0, error: e.message };
  }
}

// Escuchar peticiones
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'SYNC_BETCRIS') {
    syncBetcris().then(sendResponse).catch(e => sendResponse({count: 0, error: e.message}));
    return true;
  }
  if (request.action === 'START_FULL_SYNC') {
    (async () => {
      try {
        const [bolRes, crisRes] = await Promise.all([
          syncBetonline(request.targetApi).catch(e => ({count: 0, error: e.message})),
          syncBetcris(request.targetApi).catch(e => ({count: 0, error: e.message}))
        ]);

        sendResponse({
          success: bolRes.count > 0 || crisRes.count > 0,
          betonlineCount: bolRes.count,
          betcrisCount: crisRes.count,
          crisNote: crisRes.message || crisRes.error || null,
          bolNote: bolRes.message || bolRes.error || null
        });
      } catch (err) {
        sendResponse({
          success: false,
          error: err.message
        });
      }
    })();
    return true;
  }

  if (request.action === 'CHECK_STATUS') {
    (async () => {
      const allTabs = await chrome.tabs.query({});
      const crisTab = allTabs.find(t => t.url && t.url.includes('betcris'));
      const bolTab = allTabs.find(t => t.url && t.url.includes('betonline'));
      sendResponse({
        crisOpen: !!crisTab,
        bolOpen: !!bolTab,
        crisUrl: crisTab?.url || null,
        bolUrl: bolTab?.url || null
      });
    })();
    return true;
  }
});

async function saveGames(url, options) {
  const response = await fetch(url, {...options, signal: AbortSignal.timeout(12000)});
  if (!response.ok) throw new Error('No se guardaron las líneas: HTTP ' + response.status);
  const data = await response.json();
  if (data.status !== 'success') throw new Error(data.message || 'El servidor no confirmó el guardado');
  return data;
}
