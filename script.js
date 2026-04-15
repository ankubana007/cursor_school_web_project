(() => {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  const navLinks = nav ? Array.from(nav.querySelectorAll("a")) : [];

  function setNavOpen(isOpen) {
    if (!navToggle || !nav) return;
    navToggle.setAttribute("aria-expanded", String(isOpen));
    nav.classList.toggle("is-open", isOpen);
  }

  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      const isOpen = navToggle.getAttribute("aria-expanded") === "true";
      setNavOpen(!isOpen);
    });

    navLinks.forEach((a) => {
      a.addEventListener("click", () => setNavOpen(false));
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setNavOpen(false);
    });

    document.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (!nav.classList.contains("is-open")) return;
      if (nav.contains(target) || navToggle.contains(target)) return;
      setNavOpen(false);
    });
  }

  // Faculty filter
  const chips = Array.from(document.querySelectorAll(".chip"));
  const facultyGrid = document.getElementById("facultyGrid");
  const people = facultyGrid ? Array.from(facultyGrid.querySelectorAll("[data-group]")) : [];

  function applyFacultyFilter(filter) {
    people.forEach((card) => {
      const group = card.getAttribute("data-group");
      const show = filter === "all" || group === filter;
      card.style.display = show ? "" : "none";
    });
  }

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const filter = chip.getAttribute("data-filter") || "all";
      chips.forEach((c) => c.classList.toggle("is-active", c === chip));
      applyFacultyFilter(filter);
    });
  });

  // Contact form submission to backend API
  const form = document.getElementById("contactForm");
  const hint = document.getElementById("formHint");

  if (form instanceof HTMLFormElement) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const phone = String(data.get("phone") || "").trim();
      const message = String(data.get("message") || "").trim();

      if (!message) return;

      if (hint) hint.textContent = "Submitting your message...";

      try {
        const response = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, phone, message }),
        });

        if (!response.ok) {
          throw new Error("Unable to submit right now.");
        }

        if (hint) {
          hint.textContent = name
            ? `Thanks, ${name}! Your message has been saved successfully.`
            : "Thanks! Your message has been saved successfully.";
        }
        form.reset();
      } catch (error) {
        if (hint) {
          hint.textContent =
            "Could not submit your message. Please try again in a moment.";
        }
      }
    });
  }
})();

