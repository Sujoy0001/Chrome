// AuraWorkspace - Cupertino Edition Logic Engine
document.addEventListener("DOMContentLoaded", () => {

  // --- Robust Viewport-Safe Storage Wrapper ---
  // If running inside extension, uses chrome.storage.local.
  // If running inside standard browser (local preview), uses localStorage fallback.
  // This absolutely guarantees the javascript will never crash or freeze!
  const storage = {
    get: (keys, callback) => {
      if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(keys, callback);
      } else {
        const res = {};
        keys.forEach(key => {
          const val = localStorage.getItem(key);
          try {
            res[key] = val ? JSON.parse(val) : null;
          } catch {
            res[key] = val;
          }
        });
        callback(res);
      }
    },
    set: (data, callback) => {
      if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set(data, callback);
      } else {
        Object.keys(data).forEach(key => {
          localStorage.setItem(key, JSON.stringify(data[key]));
        });
        if (callback) callback();
      }
    },
    remove: (keys, callback) => {
      if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
        chrome.storage.local.remove(keys, callback);
      } else {
        const keysArray = Array.isArray(keys) ? keys : [keys];
        keysArray.forEach(key => localStorage.removeItem(key));
        if (callback) callback();
      }
    }
  };

  // --- Configuration Defaults ---
  const DEFAULT_WALLPAPER = "https://images.unsplash.com/photo-1518156677180-95a2893f3e9f?auto=format&fit=crop&w=1920&q=80";

  // --- Element Selectors ---
  const wallpaperBg = document.getElementById("wallpaper-bg");
  const wallpaperOverlay = document.getElementById("wallpaper-overlay");
  
  const clockTime = document.getElementById("clock-time");
  const clockSeconds = document.getElementById("clock-seconds");
  const calDate = document.getElementById("cal-date");
  const calDay = document.getElementById("cal-day");
  const calMonth = document.getElementById("cal-month");
  
  // Search bar Selectors
  const searchInput = document.getElementById("search-input");
  const searchClearBtn = document.getElementById("search-clear-btn");
  
  // Settings Drawer Selectors
  const settingsToggle = document.getElementById("settings-toggle");
  const settingsDrawer = document.getElementById("settings-drawer");
  const settingsClose = document.getElementById("settings-close");
  
  const sliderBlur = document.getElementById("slider-blur");
  const sliderDim = document.getElementById("slider-dim");
  const blurValLabel = document.getElementById("blur-val");
  const dimValLabel = document.getElementById("dim-val");
  
  const resetWallpaperBtn = document.getElementById("reset-wallpaper-btn");

  // --- 1. Real-Time Clock & Cupertino Calendar Stack ---
  function updateTimeAndCalendar() {
    const now = new Date();
    
    // Parse time
    let hours = now.getHours();
    let minutes = now.getMinutes();
    let seconds = now.getSeconds();
    
    hours = hours < 10 ? "0" + hours : hours;
    minutes = minutes < 10 ? "0" + minutes : minutes;
    seconds = seconds < 10 ? "0" + seconds : seconds;
    
    clockTime.textContent = `${hours}:${minutes}`;
    clockSeconds.textContent = seconds;
    
    // Parse Date stack
    const dateNum = now.getDate();
    
    const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const dayName = weekdays[now.getDay()];
    
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const monthName = months[now.getMonth()];
    
    calDate.textContent = dateNum;
    calDay.textContent = dayName;
    calMonth.textContent = monthName;
  }
  
  // Start clock loop immediately
  updateTimeAndCalendar();
  setInterval(updateTimeAndCalendar, 1000);

  // --- 2. Google Search Engine integration ---
  searchInput.addEventListener("input", () => {
    if (searchInput.value.trim() !== "") {
      searchClearBtn.classList.add("visible");
    } else {
      searchClearBtn.classList.remove("visible");
    }
  });

  searchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      const q = searchInput.value.trim();
      if (q !== "") {
        window.location.href = `https://www.google.com/search?q=${encodeURIComponent(q)}`;
      }
    }
  });

  searchClearBtn.addEventListener("click", () => {
    searchInput.value = "";
    searchInput.focus();
    searchClearBtn.classList.remove("visible");
  });

  // --- 3. Dynamic Wallpaper Engine ---
  function applyWallpaper(url) {
    if (!url) url = DEFAULT_WALLPAPER;
    const img = new Image();
    img.onload = () => {
      wallpaperBg.style.backgroundImage = `url('${url}')`;
    };
    img.src = url;
  }

  function applyOptics(blurVal, dimVal) {
    wallpaperBg.style.filter = `blur(${blurVal}px)`;
    wallpaperOverlay.style.backgroundColor = `rgba(0, 0, 0, ${dimVal / 100})`;
  }

  // --- 4. Settings Drawer Toggle Animations ---
  settingsToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    settingsDrawer.classList.toggle("open");
  });

  settingsClose.addEventListener("click", () => {
    settingsDrawer.classList.remove("open");
  });

  // Close drawer if clicking outside
  document.addEventListener("click", (e) => {
    if (settingsDrawer.classList.contains("open") && !settingsDrawer.contains(e.target) && !settingsToggle.contains(e.target)) {
      settingsDrawer.classList.remove("open");
    }
  });

  // Save optic preferences to Storage
  function saveOpticPreferences() {
    const blur = parseInt(sliderBlur.value);
    const dim = parseInt(sliderDim.value);
    
    blurValLabel.textContent = `${blur}px`;
    dimValLabel.textContent = `${dim}%`;
    
    applyOptics(blur, dim);
    storage.set({ 
      opticsSettings: { blur, dim } 
    });
  }

  sliderBlur.addEventListener("input", saveOpticPreferences);
  sliderDim.addEventListener("input", saveOpticPreferences);

  // Reset to default presets
  resetWallpaperBtn.addEventListener("click", () => {
    storage.remove("activeWallpaper", () => {
      applyWallpaper(DEFAULT_WALLPAPER);
    });
  });

  // --- 5. Fetch Storage Settings ---
  function loadCupertinoWorkspaceSettings() {
    storage.get(
      ["activeWallpaper", "opticsSettings"],
      (res) => {
        // 1. Apply wallpaper
        if (res.activeWallpaper && res.activeWallpaper.url) {
          applyWallpaper(res.activeWallpaper.url);
        } else {
          applyWallpaper(DEFAULT_WALLPAPER);
        }

        // 2. Apply blur/dim sliders
        if (res.opticsSettings) {
          sliderBlur.value = res.opticsSettings.blur;
          sliderDim.value = res.opticsSettings.dim;
          blurValLabel.textContent = `${res.opticsSettings.blur}px`;
          dimValLabel.textContent = `${res.opticsSettings.dim}%`;
          applyOptics(res.opticsSettings.blur, res.opticsSettings.dim);
        } else {
          sliderBlur.value = 10;
          sliderDim.value = 30;
          applyOptics(10, 30);
        }
      }
    );
  }

  // --- 6. Live storage changes listener ---
  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local") {
        if (changes.activeWallpaper) {
          const newVal = changes.activeWallpaper.newValue;
          if (newVal && newVal.url) {
            applyWallpaper(newVal.url);
          } else {
            applyWallpaper(DEFAULT_WALLPAPER);
          }
        }
      }
    });
  }

  // Start initialization
  loadCupertinoWorkspaceSettings();
});
