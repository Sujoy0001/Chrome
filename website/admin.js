// AuraPaper Admin Panel - Console Controller Logic
document.addEventListener("DOMContentLoaded", () => {
  // Initialize Lucide Icons
  if (typeof lucide !== "undefined") {
    lucide.createIcons();
  }

  // --- Configuration ---
  const BACKEND_URL = "http://localhost:8000";

  // --- Element Selectors ---
  const serverStatus = document.getElementById("server-status");
  const catalogCount = document.getElementById("catalog-count");
  const adminListGrid = document.getElementById("admin-list-grid");
  const addWallpaperForm = document.getElementById("add-wallpaper-form");
  const toastContainer = document.getElementById("toast-container");

  // Form Inputs
  const wpIdInput = document.getElementById("wp-id");
  const wpNameInput = document.getElementById("wp-name");
  const wpCategoryInput = document.getElementById("wp-category");
  const wpPhotographerInput = document.getElementById("wp-photographer");
  const wpUrlInput = document.getElementById("wp-url");
  const wpPremiumCheckbox = document.getElementById("wp-premium");
  const submitBtn = document.getElementById("submit-btn");

  // --- Toast Notification Overlay ---
  function showToast(message, iconName = "check") {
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

  // --- Fetch and Render Central Database ---
  async function fetchCatalogDatabase() {
    try {
      const response = await fetch(`${BACKEND_URL}/api/wallpapers`);
      if (response.ok) {
        const wallpapers = await response.json();
        setServerState(true);
        renderAdminCatalog(wallpapers);
      } else {
        throw new Error("HTTP failure");
      }
    } catch (err) {
      console.error("FastAPI server offline: ", err);
      setServerState(false);
      renderOfflinePlaceholder();
    }
  }

  function setServerState(online) {
    if (online) {
      serverStatus.className = "badge-status-server online";
      serverStatus.innerHTML = `<span class="status-dot"></span> Backend Active`;
      submitBtn.removeAttribute("disabled");
      submitBtn.innerHTML = `<i data-lucide="cloud-upload"></i> Upload & Sync`;
    } else {
      serverStatus.className = "badge-status-server offline";
      serverStatus.innerHTML = `<span class="status-dot"></span> Backend Offline`;
      submitBtn.setAttribute("disabled", "true");
      submitBtn.innerHTML = `<i data-lucide="alert-circle"></i> Connect server to upload`;
    }
    if (typeof lucide !== "undefined") {
      lucide.createIcons();
    }
  }

  function renderAdminCatalog(wallpapers) {
    adminListGrid.innerHTML = "";
    catalogCount.textContent = `${wallpapers.length} wallpaper${wallpapers.length !== 1 ? 's' : ''}`;

    if (wallpapers.length === 0) {
      adminListGrid.innerHTML = `
        <div style="grid-column: span 3; text-align:center; padding: 4rem; color:var(--text-muted)">
          <i data-lucide="image-off" style="width:48px; height:48px; margin-bottom:1rem; opacity:0.5;"></i>
          <p>The wallpaper database catalog is empty.</p>
        </div>
      `;
      if (typeof lucide !== "undefined") lucide.createIcons();
      return;
    }

    wallpapers.forEach(wp => {
      const card = document.createElement("div");
      card.className = "admin-card";
      card.innerHTML = `
        <div class="admin-card-img-wrapper">
          <img src="${wp.url}" alt="${wp.name}" loading="lazy">
          <div class="card-overlay" style="top: 0.5rem; right: 0.5rem;">
            ${wp.premium ? '<span class="badge badge-premium" style="font-size:0.55rem; padding:0.15rem 0.4rem;">Premium</span>' : '<span class="badge badge-tag" style="font-size:0.55rem; padding:0.15rem 0.4rem;">Free</span>'}
          </div>
        </div>
        <div class="admin-card-body">
          <div class="admin-card-meta">
            <h4>${wp.name}</h4>
            <p>Style: ${wp.category} | Credit: ${wp.photographer}</p>
            <p style="font-size: 0.65rem; color:var(--text-muted); font-family:monospace; margin-top: 0.25rem;">ID: ${wp.id}</p>
          </div>
          <button class="btn-admin-delete" data-id="${wp.id}" data-name="${wp.name}">
            <i data-lucide="trash-2"></i> Delete Wallpaper
          </button>
        </div>
      `;

      // Hook delete button
      card.querySelector(".btn-admin-delete").addEventListener("click", (e) => {
        const id = e.currentTarget.getAttribute("data-id");
        const name = e.currentTarget.getAttribute("data-name");
        deleteWallpaperFromDatabase(id, name);
      });

      adminListGrid.appendChild(card);
    });

    if (typeof lucide !== "undefined") {
      lucide.createIcons();
    }
  }

  function renderOfflinePlaceholder() {
    catalogCount.textContent = "Offline";
    adminListGrid.innerHTML = `
      <div style="grid-column: span 3; text-align:center; padding: 4rem; color:var(--text-muted); background:rgba(239, 68, 68, 0.02); border: 1px dashed rgba(239, 68, 68, 0.15); border-radius:18px;">
        <i data-lucide="alert-circle" style="width:48px; height:48px; margin-bottom:1rem; color:#f87171; opacity:0.8;"></i>
        <h3 style="color:#ffffff; margin-bottom:0.5rem;">FastAPI Server Disconnected</h3>
        <p style="max-width: 480px; margin: 0 auto; font-size: 0.8rem;">Please start the FastAPI server to access your database console. Open your terminal in <code>server/</code> and run <code>python main.py</code>, then refresh this panel.</p>
      </div>
    `;
    if (typeof lucide !== "undefined") {
      lucide.createIcons();
    }
  }

  // --- 3. Upload & Save Wallpaper Form Handler ---
  addWallpaperForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const id = wpIdInput.value.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "");
    const name = wpNameInput.value.trim();
    const category = wpCategoryInput.value;
    const photographer = wpPhotographerInput.value.trim();
    const url = wpUrlInput.value.trim();
    const premium = wpPremiumCheckbox.checked;

    if (!id || !name || !url || !photographer) {
      showToast("Please fill in all required form values.", "alert-circle");
      return;
    }

    const payload = { id, name, category, photographer, url, premium };

    try {
      submitBtn.setAttribute("disabled", "true");
      submitBtn.innerHTML = `<i data-lucide="loader" class="animate-spin"></i> Uploading...`;
      if (typeof lucide !== "undefined") lucide.createIcons();

      const response = await fetch(`${BACKEND_URL}/api/wallpapers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        showToast(`Wallpaper "${name}" registered successfully!`, "check-circle");
        addWallpaperForm.reset();
        fetchCatalogDatabase();
      } else {
        const errorData = await response.json();
        showToast(errorData.detail || "Upload failed.", "alert-circle");
        setServerState(true); // Restore button
      }
    } catch (err) {
      console.error("Upload call failed: ", err);
      showToast("Failed to communicate with FastAPI backend.", "x-circle");
      setServerState(false);
    }
  });

  // --- 4. Delete Wallpaper Database Action ---
  async function deleteWallpaperFromDatabase(id, name) {
    if (!confirm(`Are you absolutely sure you want to remove "${name}" from the database catalog?`)) {
      return;
    }

    try {
      const response = await fetch(`${BACKEND_URL}/api/wallpapers/${id}`, {
        method: "DELETE"
      });

      if (response.ok) {
        showToast(`Wallpaper "${name}" successfully deleted!`, "trash-2");
        fetchCatalogDatabase();
      } else {
        const errorData = await response.json();
        showToast(errorData.detail || "Deletion failed.", "alert-circle");
      }
    } catch (err) {
      console.error("Delete call failed: ", err);
      showToast("Failed to connect to the backend server.", "x-circle");
    }
  }

  // --- Load and Poll Server Status ---
  fetchCatalogDatabase();
  setInterval(fetchCatalogDatabase, 5000); // Poll status/list updates every 5 seconds
});
