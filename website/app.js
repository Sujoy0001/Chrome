// AuraPaper Web Portal Hub - Application Controller
document.addEventListener("DOMContentLoaded", () => {
  // Initialize Lucide Icons
  if (typeof lucide !== "undefined") {
    lucide.createIcons();
  }

  // --- Configuration ---
  const BACKEND_URL = "http://localhost:8000";
  
  // Firebase placeholder credentials
  const firebaseConfig = {
    apiKey: "YOUR_API_KEY_HERE",
    authDomain: "YOUR_AUTH_DOMAIN_HERE",
    projectId: "YOUR_PROJECT_ID_HERE",
    storageBucket: "YOUR_STORAGE_BUCKET_HERE",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID_HERE",
    appId: "YOUR_APP_ID_HERE"
  };

  // --- Static Preset Fallbacks (If FastAPI server is offline) ---
  const staticWallpapers = [
    {
      id: "cyberpunk-city",
      name: "Cyber Neon Grid",
      category: "Cyberpunk",
      url: "https://images.unsplash.com/photo-1578894381163-e72c17f2d45f?auto=format&fit=crop&w=1200&q=80",
      photographer: "Kamil S.",
      premium: false
    },
    {
      id: "minimal-mountain",
      name: "Minimalist Mountain Dusk",
      category: "Minimalist",
      url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
      photographer: "Daniel L.",
      premium: false
    },
    {
      id: "abstract-wave",
      name: "Abstract Silk Flow",
      category: "Abstract",
      url: "https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1200&q=80",
      photographer: "Ilya P.",
      premium: true
    },
    {
      id: "cosmic-nebula",
      name: "Celestial Orion Nebula",
      category: "Space",
      url: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1200&q=80",
      photographer: "NASA Space",
      premium: true
    },
    {
      id: "zen-garden",
      name: "Zen Bonsai Sanctuary",
      category: "Nature",
      url: "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=1200&q=80",
      photographer: "Veeterzy",
      premium: false
    },
    {
      id: "rainy-cafe",
      name: "Rainy Kyoto Street Glow",
      category: "Nature",
      url: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80",
      photographer: "Sora S.",
      premium: true
    }
  ];

  // --- State Variables ---
  let activeWallpapers = [...staticWallpapers];
  let isExtensionConnected = false;
  let isBackendOnline = false;
  let currentUser = null;
  let isFirebaseInitialized = false;

  // --- Element Selectors ---
  const extensionStatus = document.getElementById("extension-status");
  const serverStatus = document.getElementById("server-status");
  const wallpapersGrid = document.getElementById("wallpapers-grid");
  const categoryFilters = document.getElementById("category-filters");
  
  const loginBtn = document.getElementById("login-btn");
  const userMenu = document.getElementById("user-menu");
  const profileName = document.getElementById("profile-name");
  const profileTier = document.getElementById("profile-tier");
  const profileAvatar = document.getElementById("profile-avatar");
  const logoutBtn = document.getElementById("logout-btn");
  
  const customUrlInput = document.getElementById("custom-url-input");
  const customFileInput = document.getElementById("custom-file-input");
  const fileTrigger = document.getElementById("file-trigger");
  const applyCustomBtn = document.getElementById("apply-custom-btn");
  const previewWallpaper = document.getElementById("preview-wallpaper");
  
  const mockAuthModal = document.getElementById("mock-auth-modal");
  const authModalClose = document.getElementById("auth-modal-close");
  const mockAccountItems = document.querySelectorAll(".mock-account-item");
  const toastContainer = document.getElementById("toast-container");
  
  const installExtBtn = document.getElementById("install-ext-btn");

  // --- Toast Notification Overlay ---
  function showToast(message, iconName = "sparkles") {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `
      <i data-lucide="${iconName}"></i>
      <span>${message}</span>
    `;
    toastContainer.appendChild(toast);
    
    if (typeof lucide !== "undefined") {
      lucide.createIcons();
    }
    
    setTimeout(() => {
      toast.style.animation = "slideInLeft 0.3s ease reverse forwards";
      setTimeout(() => {
        toast.remove();
      }, 300);
    }, 3500);
  }

  // --- Extension Presence Detection ---
  function checkExtensionPresence() {
    const isTokenPresent = document.documentElement.dataset.extensionInstalled === "true";
    if (isTokenPresent) {
      setExtensionState(true);
    } else {
      window.dispatchEvent(new CustomEvent("CHECK_EXTENSION_CONNECTION"));
    }
  }

  window.addEventListener("EXTENSION_CONNECTION_RESPONSE", (e) => {
    if (e.detail && e.detail.installed) {
      setExtensionState(true);
    }
  });

  function setExtensionState(connected) {
    if (connected === isExtensionConnected) return;
    isExtensionConnected = connected;

    if (connected) {
      extensionStatus.className = "badge-ext connected";
      extensionStatus.innerHTML = `
        <i data-lucide="check-circle" class="badge-icon"></i>
        <span>Extension Connected</span>
      `;
      showToast("AuraWorkspace Extension active!", "check-circle");
    } else {
      extensionStatus.className = "badge-ext disconnected";
      extensionStatus.innerHTML = `
        <i data-lucide="info" class="badge-icon animate-pulse"></i>
        <span>Extension Offline</span>
      `;
    }
    if (typeof lucide !== "undefined") {
      lucide.createIcons();
    }
  }

  checkExtensionPresence();
  setInterval(checkExtensionPresence, 2000);

  installExtBtn.addEventListener("click", () => {
    showToast("To load extension: open chrome://extensions, enable Developer Mode, click 'Load unpacked', and select the 'extension' directory!", "info");
  });

  // --- FastAPI Server Connection ---
  async function connectToBackend() {
    try {
      const response = await fetch(`${BACKEND_URL}/api/wallpapers`);
      if (response.ok) {
        const wallpapers = await response.json();
        if (wallpapers) {
          activeWallpapers = wallpapers;
          setBackendState(true);
          renderWallpapers("All");
          return;
        }
      }
      throw new Error("HTTP failure");
    } catch (err) {
      console.warn("FastAPI Server offline. Falling back to static assets.", err);
      activeWallpapers = [...staticWallpapers];
      setBackendState(false);
      renderWallpapers("All");
    }
  }

  function setBackendState(online) {
    isBackendOnline = online;
    if (online) {
      serverStatus.className = "badge-status-server online";
      serverStatus.innerHTML = `<span class="status-dot"></span> Central Active`;
    } else {
      serverStatus.className = "badge-status-server offline";
      serverStatus.innerHTML = `<span class="status-dot"></span> Central Offline`;
    }
  }

  connectToBackend();

  // --- Firebase Auth & High-Fidelity Demo Fallbacks ---
  function initializeFirebase() {
    if (firebaseConfig.apiKey.startsWith("YOUR_API")) {
      console.info("AuraPaper: Firebase keys missing. Running in simulated Demo Mode.");
      loadLocalSession();
      return;
    }

    try {
      firebase.initializeApp(firebaseConfig);
      isFirebaseInitialized = true;
      console.info("AuraPaper: Live Firebase client initialized.");

      firebase.auth().onAuthStateChanged((user) => {
        if (user) {
          const profile = {
            name: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
            premium: true
          };
          loginUser(profile);
        } else {
          logoutUser();
        }
      });
    } catch (err) {
      console.error("Firebase SDK init failure. Falling back to Demo Mode.", err);
      loadLocalSession();
    }
  }

  function loadLocalSession() {
    const cachedUser = localStorage.getItem("aurapaper_user");
    if (cachedUser) {
      loginUser(JSON.parse(cachedUser), false);
    }
  }

  loginBtn.addEventListener("click", () => {
    if (isFirebaseInitialized) {
      const provider = new firebase.auth.GoogleAuthProvider();
      firebase.auth().signInWithPopup(provider)
        .then((result) => {
          showToast(`Signed in as ${result.user.displayName}`, "check-circle");
        })
        .catch((error) => {
          console.error("Google Auth failed: ", error);
          showToast("Auth failed.", "alert-circle");
        });
    } else {
      mockAuthModal.classList.add("open");
    }
  });

  logoutBtn.addEventListener("click", () => {
    if (isFirebaseInitialized) {
      firebase.auth().signOut()
        .then(() => {
          showToast("Logged out.", "log-out");
        });
    } else {
      logoutUser();
      showToast("Logged out from simulated mode.", "log-out");
    }
  });

  mockAccountItems.forEach(item => {
    item.addEventListener("click", () => {
      const profile = {
        name: item.getAttribute("data-name"),
        email: item.getAttribute("data-email"),
        photoURL: item.getAttribute("data-avatar"),
        premium: item.querySelector(".mock-badge").textContent === "Premium"
      };
      loginUser(profile, true);
      mockAuthModal.classList.remove("open");
    });
  });

  authModalClose.addEventListener("click", () => {
    mockAuthModal.classList.remove("open");
  });

  function loginUser(profile, triggerToast = true) {
    currentUser = profile;
    localStorage.setItem("aurapaper_user", JSON.stringify(profile));
    
    loginBtn.classList.add("hidden");
    userMenu.classList.remove("hidden");
    profileName.textContent = profile.name;
    profileTier.textContent = profile.premium ? "Premium Sync" : "Basic Sync";
    profileAvatar.src = profile.photoURL;

    syncProfileToExtension();
    syncStateToBackend();

    if (triggerToast) {
      showToast(`Welcome back, ${profile.name}!`, "sparkles");
    }
  }

  function logoutUser() {
    currentUser = null;
    localStorage.removeItem("aurapaper_user");

    loginBtn.classList.remove("hidden");
    userMenu.classList.add("hidden");

    if (isExtensionConnected) {
      window.dispatchEvent(new CustomEvent("APPLY_WALLPAPER_TO_EXTENSION", {
        detail: {
          url: null,
          userProfile: null
        }
      }));
    }
    showToast("Signed out successfully.", "log-out");
  }

  function syncProfileToExtension() {
    if (!isExtensionConnected || !currentUser) return;

    window.dispatchEvent(new CustomEvent("APPLY_WALLPAPER_TO_EXTENSION", {
      detail: {
        url: previewWallpaper.style.backgroundImage.replace(/url\(['"]?(.*?)['"]?\)/i, '$1'),
        userProfile: currentUser
      }
    }));
  }

  async function syncStateToBackend() {
    if (!isBackendOnline || !currentUser) return;

    try {
      const activeUrl = previewWallpaper.style.backgroundImage.replace(/url\(['"]?(.*?)['"]?\)/i, '$1');
      const activeId = activeWallpapers.find(w => w.url === activeUrl)?.id || "custom-upload";

      const payload = {
        user: currentUser,
        activeWallpaperId: activeId,
        activeWallpaperUrl: activeUrl,
        optics: { blur: 10, dim: 30 },
        theme: "neon"
      };

      await fetch(`${BACKEND_URL}/api/user/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    } catch (err) {
      console.warn("Failed to synchronize layout to backend.", err);
    }
  }

  // --- Render Wallpaper Grid Library ---
  function renderWallpapers(category = "All") {
    wallpapersGrid.innerHTML = "";
    
    const filtered = category === "All" 
      ? activeWallpapers 
      : activeWallpapers.filter(w => w.category === category);
      
    if (filtered.length === 0) {
      wallpapersGrid.innerHTML = `
        <div class="empty-state" style="grid-column: span 3; text-align:center; padding: 4rem; color:var(--text-muted)">
          <i data-lucide="image-off" style="width:48px; height:48px; margin-bottom:1rem; opacity:0.5;"></i>
          <p>No wallpapers found in this category.</p>
        </div>
      `;
      if (typeof lucide !== "undefined") lucide.createIcons();
      return;
    }

    filtered.forEach(wp => {
      const card = document.createElement("div");
      card.className = "wallpaper-card glass";
      card.innerHTML = `
        <div class="card-image-wrapper">
          <img src="${wp.url}" alt="${wp.name}" loading="lazy">
          <div class="card-overlay">
            ${wp.premium ? '<span class="badge badge-premium">Premium</span>' : '<span class="badge badge-tag">Free</span>'}
            <span class="badge badge-tag">${wp.category}</span>
          </div>
        </div>
        <div class="card-body">
          <div class="card-meta">
            <h3>${wp.name}</h3>
            <p>Shot by ${wp.photographer || 'Aura Studio'}</p>
          </div>
          <button class="btn-card-apply" data-url="${wp.url}" data-name="${wp.name}" data-id="${wp.id}">
            <i data-lucide="sparkles"></i> Apply Aura
          </button>
        </div>
      `;

      const applyBtn = card.querySelector(".btn-card-apply");
      applyBtn.addEventListener("click", () => {
        if (wp.premium && (!currentUser || !currentUser.premium)) {
          showToast("A Premium Account is required for this wallpaper!", "info");
          mockAuthModal.classList.add("open");
          return;
        }

        applyWallpaperToWorkspace(wp.url, wp.name, applyBtn);
      });

      wallpapersGrid.appendChild(card);
    });

    if (typeof lucide !== "undefined") {
      lucide.createIcons();
    }
  }

  function applyWallpaperToWorkspace(url, name, buttonEl = null) {
    previewWallpaper.style.backgroundImage = `url('${url}')`;

    if (isExtensionConnected) {
      const detailPayload = {
        url: url,
        name: name,
        userProfile: currentUser || null
      };
      
      window.dispatchEvent(new CustomEvent("APPLY_WALLPAPER_TO_EXTENSION", {
        detail: detailPayload
      }));
    } else {
      showToast("Wallpaper selected in preview portal.", "info");
    }

    if (buttonEl) {
      document.querySelectorAll(".btn-card-apply").forEach(btn => {
        btn.classList.remove("applied");
        btn.innerHTML = `<i data-lucide="sparkles"></i> Apply Aura`;
      });
      
      buttonEl.classList.add("applied");
      buttonEl.innerHTML = `<i data-lucide="check"></i> Applied`;
      if (typeof lucide !== "undefined") lucide.createIcons();
    }

    syncStateToBackend();
  }

  window.addEventListener("WALLPAPER_APPLICATION_SUCCESS", (e) => {
    if (e.detail) {
      showToast(`Applied "${e.detail.name}" to your extension!`, "check-circle");
    }
  });

  categoryFilters.addEventListener("click", (e) => {
    if (e.target.classList.contains("filter-btn")) {
      document.querySelectorAll(".filter-btn").forEach(btn => btn.classList.remove("active"));
      e.target.classList.add("active");
      
      const cat = e.target.getAttribute("data-category");
      renderWallpapers(cat);
    }
  });

  applyCustomBtn.addEventListener("click", () => {
    const url = customUrlInput.value.trim();
    if (url === "") {
      showToast("Please enter a valid image URL.", "alert-circle");
      return;
    }
    applyWallpaperToWorkspace(url, "Custom Wallpaper");
    customUrlInput.value = "";
  });

  fileTrigger.addEventListener("click", () => {
    customFileInput.click();
  });

  customFileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Please select an image file.", "alert-circle");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64Url = event.target.result;
      applyWallpaperToWorkspace(base64Url, file.name);
      showToast("Local file uploaded!", "check-circle");
    };
    reader.readAsDataURL(file);
  });

  // Start initialization
  initializeFirebase();
});
