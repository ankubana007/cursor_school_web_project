(() => {
  const KEY_STORAGE_NAME = "kv_admin_key";
  const form = document.getElementById("adminLoginForm");
  const input = document.getElementById("adminKeyInput");
  const status = document.getElementById("adminStatus");
  const refreshBtn = document.getElementById("refreshBtn");
  const logoutBtn = document.getElementById("logoutBtn");
  const tableBody = document.getElementById("messagesTableBody");

  function setStatus(text, isError = false) {
    if (!status) return;
    status.textContent = text;
    status.style.color = isError ? "#b91c1c" : "";
  }

  function getSavedKey() {
    try {
      return localStorage.getItem(KEY_STORAGE_NAME) || "";
    } catch {
      return "";
    }
  }

  function saveKey(value) {
    try {
      localStorage.setItem(KEY_STORAGE_NAME, value);
    } catch {
      // ignore storage failures
    }
  }

  function clearKey() {
    try {
      localStorage.removeItem(KEY_STORAGE_NAME);
    } catch {
      // ignore storage failures
    }
  }

  function formatDate(dateValue) {
    if (!dateValue) return "-";
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return "-";
    return date.toLocaleString();
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function renderMessages(messages) {
    if (!tableBody) return;
    if (!messages.length) {
      tableBody.innerHTML = '<tr><td colspan="4" class="muted">No messages found.</td></tr>';
      return;
    }

    tableBody.innerHTML = messages
      .map((item) => {
        return `
          <tr>
            <td>${escapeHtml(formatDate(item.createdAt))}</td>
            <td>${escapeHtml(item.name || "-")}</td>
            <td>${escapeHtml(item.phone || "-")}</td>
            <td>${escapeHtml(item.message || "-")}</td>
          </tr>
        `;
      })
      .join("");
  }

  async function loadMessages(key) {
    setStatus("Loading messages...");
    try {
      const response = await fetch("/api/admin/messages", {
        headers: {
          "x-admin-key": key,
        },
      });

      if (response.status === 401) {
        throw new Error("Unauthorized: admin key is invalid.");
      }
      if (!response.ok) {
        throw new Error("Failed to fetch messages.");
      }

      const data = await response.json();
      renderMessages(Array.isArray(data.messages) ? data.messages : []);
      setStatus(`Loaded ${data.count || 0} message(s).`);
    } catch (error) {
      renderMessages([]);
      setStatus(error.message || "Could not load messages.", true);
    }
  }

  if (form instanceof HTMLFormElement && input instanceof HTMLInputElement) {
    const saved = getSavedKey();
    if (saved) {
      input.value = saved;
      loadMessages(saved);
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const key = input.value.trim();
      if (!key) {
        setStatus("Please enter admin key.", true);
        return;
      }
      saveKey(key);
      loadMessages(key);
    });
  }

  if (refreshBtn instanceof HTMLButtonElement && input instanceof HTMLInputElement) {
    refreshBtn.addEventListener("click", () => {
      const key = input.value.trim() || getSavedKey();
      if (!key) {
        setStatus("Please enter admin key first.", true);
        return;
      }
      loadMessages(key);
    });
  }

  if (logoutBtn instanceof HTMLButtonElement && input instanceof HTMLInputElement) {
    logoutBtn.addEventListener("click", () => {
      clearKey();
      input.value = "";
      renderMessages([]);
      setStatus("Admin key cleared.");
    });
  }
})();

