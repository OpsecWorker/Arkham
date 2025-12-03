// Background Service Worker pour Arkham OSINT Extension

// Installation de l'extension
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('Arkham OSINT Extension installée avec succès');
    
    // Initialiser le storage avec les paramètres par défaut
    chrome.storage.local.set({
      searchHistory: [],
      apiKeys: {
        hunter: '',
        ipinfo: '',
        whoisxml: '',
        abstract: '',
        hibp: ''
      },
      settings: {
        saveHistory: true,
        autoDetectType: true,
        darkMode: true
      }
    });
  } else if (details.reason === 'update') {
    console.log('Arkham OSINT Extension mise à jour');
  }
});

// Gestion des messages depuis le popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'saveSearch') {
    saveSearchToHistory(request.data).then(() => {
      sendResponse({ success: true });
    });
    return true; // Pour réponse asynchrone
  }
  
  if (request.action === 'getHistory') {
    getSearchHistory().then(history => {
      sendResponse({ history: history });
    });
    return true;
  }
  
  if (request.action === 'clearHistory') {
    clearSearchHistory().then(() => {
      sendResponse({ success: true });
    });
    return true;
  }
  
  if (request.action === 'saveApiKeys') {
    saveApiKeys(request.keys).then(() => {
      sendResponse({ success: true });
    });
    return true;
  }
  
  if (request.action === 'getApiKeys') {
    getApiKeys().then(keys => {
      sendResponse({ keys: keys });
    });
    return true;
  }
});

// Sauvegarder une recherche dans l'historique
async function saveSearchToHistory(searchData) {
  const data = await chrome.storage.local.get(['searchHistory', 'settings']);
  
  if (!data.settings || data.settings.saveHistory) {
    let history = data.searchHistory || [];
    
    // Ajouter la nouvelle recherche
    history.unshift({
      query: searchData.query,
      type: searchData.type,
      timestamp: Date.now(),
      results: searchData.results
    });
    
    // Limiter à 100 dernières recherches
    if (history.length > 100) {
      history = history.slice(0, 100);
    }
    
    await chrome.storage.local.set({ searchHistory: history });
  }
}

// Récupérer l'historique des recherches
async function getSearchHistory() {
  const data = await chrome.storage.local.get('searchHistory');
  return data.searchHistory || [];
}

// Effacer l'historique
async function clearSearchHistory() {
  await chrome.storage.local.set({ searchHistory: [] });
}

// Sauvegarder les API keys
async function saveApiKeys(keys) {
  await chrome.storage.local.set({ apiKeys: keys });
}

// Récupérer les API keys
async function getApiKeys() {
  const data = await chrome.storage.local.get('apiKeys');
  return data.apiKeys || {
    hunter: '',
    ipinfo: '',
    whoisxml: '',
    abstract: '',
    hibp: ''
  };
}

// Gestion du clic sur l'icône de l'extension
chrome.action.onClicked.addListener((tab) => {
  // Ouvre le popup (déjà géré par default_popup dans manifest.json)
  console.log('Arkham OSINT ouvert');
});

// Nettoyer les anciennes données (plus de 30 jours)
async function cleanOldData() {
  const data = await chrome.storage.local.get('searchHistory');
  let history = data.searchHistory || [];
  
  const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
  history = history.filter(item => item.timestamp > thirtyDaysAgo);
  
  await chrome.storage.local.set({ searchHistory: history });
}

// Nettoyer les anciennes données toutes les 24h
chrome.alarms.create('cleanOldData', { periodInMinutes: 1440 });

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'cleanOldData') {
    cleanOldData();
  }
});

console.log('Arkham OSINT Background Service Worker actif');