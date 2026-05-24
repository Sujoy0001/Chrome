// Injected at document_start to notify the companion portal that the AuraPaper Extension is active
document.documentElement.dataset.extensionInstalled = "true";

// Custom event listener for when the web portal applies a wallpaper
window.addEventListener("APPLY_WALLPAPER_TO_EXTENSION", (event) => {
  const wallpaperData = event.detail;
  
  if (chrome.runtime && chrome.storage) {
    chrome.storage.local.set({ 
      activeWallpaper: wallpaperData,
      // Sync user profile if logged in
      userProfile: wallpaperData.userProfile || null
    }, () => {
      // Dispatch success response back to the website
      window.dispatchEvent(new CustomEvent("WALLPAPER_APPLICATION_SUCCESS", {
        detail: {
          url: wallpaperData.url,
          name: wallpaperData.name
        }
      }));
    });
  }
});

// Listener to handle website checking connection explicitly
window.addEventListener("CHECK_EXTENSION_CONNECTION", () => {
  window.dispatchEvent(new CustomEvent("EXTENSION_CONNECTION_RESPONSE", {
    detail: { installed: true, version: "1.2.0" }
  }));
});
