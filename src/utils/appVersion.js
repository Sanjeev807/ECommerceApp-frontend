// App version and cache management
const APP_VERSION = '1.0.0-' + Date.now(); // Unique version with timestamp

export const checkAndClearOutdatedCache = () => {
  console.log('🔍 Checking app version and cache status...');
  
  const lastVersion = localStorage.getItem('app_version');
  const currentVersion = APP_VERSION;
  
  console.log('Last version:', lastVersion);
  console.log('Current version:', currentVersion);
  
  if (!lastVersion || lastVersion !== currentVersion) {
    console.log('🧹 Version changed - clearing all caches...');
    
    // Clear all localStorage except critical data
    const criticalKeys = ['token', 'user'];
    const allKeys = Object.keys(localStorage);
    allKeys.forEach(key => {
      if (!criticalKeys.includes(key)) {
        localStorage.removeItem(key);
      }
    });
    
    // Update version
    localStorage.setItem('app_version', currentVersion);
    localStorage.setItem('last_cache_clear', new Date().toISOString());
    
    console.log('✅ Cache cleared and version updated');
    return true; // Cache was cleared
  }
  
  console.log('✅ App version is current - no cache clearing needed');
  return false; // Cache was not cleared
};

export const forceRefreshApp = () => {
  console.log('🔄 Force refreshing app...');
  
  // Clear version to force cache clear on next load
  localStorage.removeItem('app_version');
  
  // Force reload
  window.location.reload(true);
};

export const getAppInfo = () => {
  return {
    version: APP_VERSION,
    lastCacheClear: localStorage.getItem('last_cache_clear'),
    apiEndpoint: process.env.REACT_APP_API_URL || 'http://localhost:5000'
  };
};

export default {
  checkAndClearOutdatedCache,
  forceRefreshApp,
  getAppInfo
};