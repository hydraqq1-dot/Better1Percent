const CATEGORIES = [
  { id: "speaking", label: "Speaking & Phrases", mm: "နေ့စဉ်သုံး စကားပြော", day: "Mon", icon: "💬", file: "data/speaking.json" },
  { id: "vocabulary", label: "Vocabulary", mm: "ဝေါဟာရအသစ်များ", day: "Tue", icon: "📚", file: "data/vocabulary.json" },
  { id: "grammar", label: "Grammar", mm: "သဒ္ဒါ နှိုင်းယှဉ်ချက်", day: "Wed", icon: "🧩", file: "data/grammar.json" },
  { id: "listening", label: "Listening", mm: "နားထောင်မှု လေ့ကျင့်ခန်း", day: "Thu", icon: "🎧", file: "data/listening.json" },
  { id: "reading", label: "Reading", mm: "စာဖတ်စွမ်းရည်", day: "Fri", icon: "📖", file: "data/reading.json" },
  { id: "writing", label: "Writing", mm: "အရေးအသား ပြင်ဆင်ချက်", day: "Fri", icon: "✍️", file: "data/writing.json" },
  { id: "quizzes", label: "Weekend Quizzes", mm: "စနေ၊ တနင်္ဂနွေ ဉာဏ်စမ်း", day: "Sat–Sun", icon: "🏆", file: "data/quizzes.json" }
];

const SCHEDULE = [
  { dayIndex: 1, day: "Monday", category: "speaking", title: "Speaking & Daily Phrases", mm: "နေ့စဉ်သုံး စကားပြောနှင့် အသုံးအနှုန်းများ" },
  { dayIndex: 2, day: "Tuesday", category: "vocabulary", title: "Vocabulary", mm: "အလုပ်နှင့် နေ့စဉ်ဘဝသုံး ဝေါဟာရများ" },
  { dayIndex: 3, day: "Wednesday", category: "grammar", title: "Grammar", mm: "အမှားများတတ်သည့် သဒ္ဒါ နှိုင်းယှဉ်ချက်" },
  { dayIndex: 4, day: "Thursday", category: "listening", title: "Listening Lab", mm: "သဘာဝကျကျ နားထောင်မှု လေ့ကျင့်ခန်း" },
  { dayIndex: 5, day: "Friday", category: "reading", title: "Reading & Writing", mm: "စာဖတ်နားလည်မှုနှင့် အရေးအသား ပြင်ဆင်ချက်" },
  { dayIndex: 6, day: "Saturday", category: "quizzes", title: "Weekend Quiz (Part 1)", mm: "တစ်ပတ်စာ ပြန်လည်စစ်ဆေးမှု ဉာဏ်စမ်း (၁)" },
  { dayIndex: 0, day: "Sunday", category: "quizzes", title: "Weekend Quiz (Part 2) & Recap", mm: "တစ်ပတ်စာ အနှစ်ချုပ်နှင့် ဉာဏ်စမ်း (၂)" }
];

const STORAGE_KEYS = {
  theme: "b1p_theme",
  done: "b1p_completed_lessons",
  saved: "b1p_saved_lessons"
};

let siteConfig = {};
let allLessons = [];
let activeCategory = "all";
let searchQuery = "";
let sortOrder = "newest";
let showBilingual = true;
let currentModalLesson = null;

function readSet(key) {
  try {
    return new Set(JSON.parse(localStorage.getItem(key) || "[]"));
  } catch {
    return new Set();
  }
}

function saveSet(key, set) {
  localStorage.setItem(key, JSON.stringify([...set]));
}

let completedSet = readSet(STORAGE_KEYS.done);
let savedSet = readSet(STORAGE_KEYS.saved);

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.add("hidden"), 2200);
}

async function fetchJsonSafe(path, fallback) {
  try {
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) return fallback;
    return await res.json();
  } catch {
    return fallback;
  }
}

function getYoutubeEmbedUrl(url = "") {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      const id = parsed.pathname.slice(1);
      return id ? `https://www.youtube.com/embed/${id}` : "";
    }
    if (parsed.hostname.includes("youtube.com")) {
      const v = parsed.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (parsed.pathname.startsWith("/shorts/")) {
        const id = parsed.pathname.replace("/shorts/", "").split("/")[0];
        return id ? `https://www.youtube.com/embed/${id}` : "";
      }
      if (parsed.pathname.startsWith("/embed/")) return url;
    }
  } catch {
    return "";
  }
  return "";
}

function speakText(text) {
  if (!("speechSynthesis" in window)) {
    showToast("Audio playback is not supported on this browser.");
    return;
  }
  window.speechSynthesis.cancel();
  const rate = Number(document.getElementById("voiceRateSelect")?.value || 0.9);
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "en-US";
  utter.rate = rate;
  window.speechSynthesis.speak(utter);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(STORAGE_KEYS.theme, theme);
}

function renderSiteConfig() {
  if (siteConfig.siteTitle) {
    document.getElementById("siteTitle").textContent = siteConfig.siteTitle;
  }
  if (siteConfig.logoPath) {
    const wrap = document.getElementById("brandLogoContainer");
    const img = new Image();
    img.src = siteConfig.logoPath;
    img.alt = "Better 1% logo";
    img.onload = () => {
      wrap.innerHTML = "";
      wrap.appendChild(img);
    };
  }
  const yt = siteConfig.socialLinks?.youtube || "https://www.youtube.com/";
  const tt = siteConfig.socialLinks?.tiktok || "https://www.tiktok.com/";
  document.getElementById("headerYoutube").href = yt;
  document.getElementById("footerYoutube").href = yt;
  document.getElementById("headerTiktok").href = tt;
  document.getElementById("footerTiktok").href = tt;

  const appsGrid = document.getElementById("appsGrid");
  const apps = siteConfig.interactiveApps || [];
  appsGrid.innerHTML = apps
    .map(
      (app) => `
      <article class="app-card">
        <div>
          <span class="app-badge">${escapeHtml(app.badge || "Interactive App")}</span>
          <h3>${escapeHtml(app.title)}</h3>
          <p>${escapeHtml(app.description)}</p>
        </div>
        <a class="app-cta" href="${escapeHtml(app.url)}" target="_blank" rel="noopener noreferrer">
          ${escapeHtml(app.buttonLabel || "Launch App")} →
        </a>
      </article>
    `
    )
    .join("");
}

function updateStatsAndProgress() {
  const totalLessons = allLessons.length;
  const totalPhrases = allLessons.reduce((acc, l) => acc + (l.phrases || []).length, 0);
  const completedCount = allLessons.filter((l) => completedSet.has(l.id)).length;
  const savedCount = allLessons.filter((l) => savedSet.has(l.id)).length;
  const pct = totalLessons ? Math.round((completedCount / totalLessons) * 100) : 0;

  document.getElementById("statLessons").textContent = String(totalLessons);
  document.getElementById("statPhrases").textContent = String(totalPhrases);
  document.getElementById("statCompleted").textContent = String(completedCount);
  document.getElementById("savedCount").textContent = String(savedCount);
  document.getElementById("doneCount").textContent = String(completedCount);
  document.getElementById("progressSummaryText").textContent =
    `${completedCount} of ${totalLessons} lessons completed (${pct}%)`;
  document.getElementById("progressBarFill").style.width = `${pct}%`;
  document.getElementById("progressBarTrack").setAttribute("aria-valuenow", String(pct));
}

function renderFeaturedLesson() {
  const el = document.getElementById("featuredLessonCard");
  if (!allLessons.length) {
    el.innerHTML = `<div class="spotlight-content"><p class="spotlight-mm">Add your first lesson JSON entry in <code>data/</code> to feature it here.</p></div>`;
    return;
  }
  const latest = allLessons[0];
  const cat = CATEGORIES.find((c) => c.id === latest.category);
  const firstPhrase = (latest.phrases || [])[0];
  const bgStyle = latest.image ? `style="background-image:url('${escapeHtml(latest.image)}')"` : "";

  el.innerHTML = `
    <div class="spotlight-banner" ${bgStyle}>
      <span class="spotlight-tag">Latest · ${escapeHtml(cat ? cat.label : latest.category)}</span>
      <span class="spotlight-date">${escapeHtml(latest.date || "")}</span>
    </div>
    <div class="spotlight-content">
      <h2 class="spotlight-title">${escapeHtml(latest.title)}</h2>
      <p class="spotlight-mm">${escapeHtml(latest.summary_mm || latest.summary || "")}</p>
      ${
        firstPhrase
          ? `<div class="spotlight-preview-phrase">
               <div class="spotlight-preview-en">“${escapeHtml(firstPhrase.en)}”</div>
               <div class="spotlight-preview-mm">${escapeHtml(firstPhrase.mm)}</div>
             </div>`
          : ""
      }
      <div class="spotlight-actions">
        <button class="btn btn-primary" id="openSpotlightBtn" type="button">Open Lesson</button>
        ${firstPhrase ? `<button class="btn btn-glass" id="listenSpotlightBtn" type="button">🔊 Listen</button>` : ""}
      </div>
    </div>
  `;

  el.querySelector("#openSpotlightBtn").addEventListener("click", () => openLessonModal(latest));
  if (firstPhrase) {
    el.querySelector("#listenSpotlightBtn").addEventListener("click", () => speakText(firstPhrase.en));
  }
}

function renderCategoryBento() {
  const grid = document.getElementById("categoryBento");
  grid.innerHTML = CATEGORIES.map((cat) => {
    const count = allLessons.filter((l) => l.category === cat.id).length;
    return `
      <div class="bento-card" data-category="${cat.id}">
        <div class="bento-top">
          <div class="bento-icon">${cat.icon}</div>
          <span class="bento-day">${cat.day}</span>
        </div>
        <div class="bento-title">${escapeHtml(cat.label)}</div>
        <div class="bento-mm">${escapeHtml(cat.mm)}</div>
        <div class="bento-foot">
          <span>${count} ${count === 1 ? "lesson" : "lessons"}</span>
          <span>Explore →</span>
        </div>
      </div>
    `;
  }).join("");

  grid.querySelectorAll(".bento-card").forEach((card) => {
    card.addEventListener("click", () => {
      activeCategory = card.dataset.category;
      renderCategoryChips();
      renderLessons();
      document.getElementById("lessonsSection").scrollIntoView({ behavior: "smooth" });
    });
  });
}

function renderCategoryChips() {
  const wrap = document.getElementById("categoryChips");
  const chips = [
    { id: "all", label: "All", count: allLessons.length },
    ...CATEGORIES.map((c) => ({
      id: c.id,
      label: `${c.icon} ${c.label}`,
      count: allLessons.filter((l) => l.category === c.id).length
    }))
  ];

  wrap.innerHTML = chips
    .map(
      (c) => `
      <button
        class="chip ${activeCategory === c.id ? "active" : ""}"
        data-category="${c.id}"
        type="button"
        role="tab"
        aria-selected="${activeCategory === c.id}"
      >
        ${escapeHtml(c.label)} (${c.count})
      </button>
    `
    )
    .join("");

  wrap.querySelectorAll(".chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.category;
      syncQuickFilterButtons();
      renderCategoryChips();
      renderLessons();
    });
  });
}

function syncQuickFilterButtons() {
  document.getElementById("viewSavedBtn").classList.toggle("active", activeCategory === "_saved");
  document.getElementById("viewCompletedBtn").classList.toggle("active", activeCategory === "_done");
}

function getFilteredLessons() {
  const q = searchQuery.trim().toLowerCase();
  const list = allLessons.filter((lesson) => {
    if (activeCategory === "_saved" && !savedSet.has(lesson.id)) return false;
    else if (activeCategory === "_done" && !completedSet.has(lesson.id)) return false;
    else if (!["all", "_saved", "_done"].includes(activeCategory) && lesson.category !== activeCategory) return false;

    if (!q) return true;
    const hay = [
      lesson.title,
      lesson.summary,
      lesson.summary_mm,
      lesson.category,
      ...(lesson.phrases || []).flatMap((p) => [p.en, p.mm, p.example])
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });

  if (sortOrder === "oldest") {
    list.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  } else if (sortOrder === "title") {
    list.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
  } else {
    list.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  }
  return list;
}

function renderLessons() {
  const grid = document.getElementById("lessonsGrid");
  const empty = document.getElementById("emptyState");
  const filtered = getFilteredLessons();

  const headingMap = {
    all: "Explore All Lessons",
    _saved: "Your Saved Lessons",
    _done: "Completed Lessons"
  };
  const catObj = CATEGORIES.find((c) => c.id === activeCategory);
  document.getElementById("libraryHeading").textContent =
    headingMap[activeCategory] || (catObj ? catObj.label : "Explore Lessons");

  if (!filtered.length) {
    grid.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }

  empty.classList.add("hidden");
  grid.innerHTML = filtered
    .map((lesson) => {
      const cat = CATEGORIES.find((c) => c.id === lesson.category);
      const isDone = completedSet.has(lesson.id);
      const isSaved = savedSet.has(lesson.id);
      const bgStyle = lesson.image
        ? `style="background-image:url('${escapeHtml(lesson.image)}')"`
        : "";
      const gradClass = lesson.image ? "" : `grad-${escapeHtml(lesson.category)}`;
      return `
        <article class="lesson-card" data-id="${escapeHtml(lesson.id)}">
          <div class="lesson-cover ${gradClass}" ${bgStyle}>
            <div class="cover-top">
              <span class="card-cat-tag">${escapeHtml(cat ? cat.label : lesson.category)}</span>
              <div class="card-status-badges">
                ${isDone ? `<span class="badge-done">✓ Done</span>` : ""}
                ${isSaved ? `<span class="badge-saved">★</span>` : ""}
              </div>
            </div>
            <div class="cover-meta">
              <span>${escapeHtml(lesson.date || "")}</span>
              <span>${(lesson.phrases || []).length} items</span>
            </div>
          </div>
          <div class="lesson-body">
            <h3 class="lesson-title">${escapeHtml(lesson.title)}</h3>
            <p class="lesson-mm">${escapeHtml(lesson.summary_mm || lesson.summary || "")}</p>
            <div class="lesson-footer">
              <span>${isDone ? "Review lesson" : "Open lesson"}</span>
              <span>→</span>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll(".lesson-card").forEach((card) => {
    card.addEventListener("click", () => {
      const item = allLessons.find((l) => l.id === card.dataset.id);
      if (item) openLessonModal(item);
    });
  });
}

function renderSchedule() {
  const todayIdx = new Date().getDay();
  const grid = document.getElementById("scheduleGrid");
  grid.innerHTML = SCHEDULE.map((item) => {
    const isToday = item.dayIndex === todayIdx;
    return `
      <div class="schedule-card ${isToday ? "today" : ""}" data-category="${item.category}">
        <div class="schedule-top">
          <span class="schedule-day">${escapeHtml(item.day)}</span>
          ${isToday ? `<span class="today-pill">Today</span>` : ""}
        </div>
        <div class="schedule-focus">${escapeHtml(item.title)}</div>
        <div class="schedule-mm">${escapeHtml(item.mm)}</div>
      </div>
    `;
  }).join("");

  grid.querySelectorAll(".schedule-card").forEach((card) => {
    card.addEventListener("click", () => {
      activeCategory = card.dataset.category;
      syncQuickFilterButtons();
      renderCategoryChips();
      renderLessons();
      document.getElementById("lessonsSection").scrollIntoView({ behavior: "smooth" });
    });
  });
}

function openLessonModal(lesson) {
  currentModalLesson = lesson;
  const modal = document.getElementById("lessonModal");
  const body = document.getElementById("modalBody");
  const footer = document.getElementById("modalFooterNav");
  const cat = CATEGORIES.find((c) => c.id === lesson.category);
  const embedUrl = getYoutubeEmbedUrl(lesson.youtubeUrl);

  const bmBtn = document.getElementById("modalBookmarkBtn");
  const isSaved = savedSet.has(lesson.id);
  bmBtn.textContent = isSaved ? "★" : "☆";
  bmBtn.classList.toggle("saved", isSaved);

  const phrasesHtml = (lesson.phrases || [])
    .map(
      (p) => `
      <div class="phrase-item">
        <div class="phrase-top">
          <span class="phrase-en">${escapeHtml(p.en)}</span>
          <div class="phrase-btns">
            <button class="mini-action" type="button" data-speak="${escapeHtml(p.en)}">🔊 Listen</button>
            <button class="mini-action" type="button" data-copy="${escapeHtml(p.en)}">Copy</button>
          </div>
        </div>
        <div class="phrase-mm">${escapeHtml(p.mm)}</div>
        ${p.example ? `<div class="phrase-example">Example: ${escapeHtml(p.example)}</div>` : ""}
      </div>
    `
    )
    .join("");

  const quizHtml = lesson.quiz
    ? `
      <div class="quiz-box">
        <div class="quiz-question">Quick Check: ${escapeHtml(lesson.quiz.question)}</div>
        <div class="quiz-options">
          ${(lesson.quiz.options || [])
            .map(
              (opt, idx) =>
                `<button class="quiz-option" type="button" data-idx="${idx}">${escapeHtml(opt)}</button>`
            )
            .join("")}
        </div>
        <div class="quiz-feedback" id="quizFeedback"></div>
      </div>
    `
    : "";

  body.classList.toggle("hide-mm", !showBilingual);
  body.innerHTML = `
    <span class="eyebrow">${escapeHtml(cat ? `${cat.icon} ${cat.label}` : lesson.category)} · ${escapeHtml(lesson.date || "")}</span>
    <h2 class="modal-title" id="modalTitle">${escapeHtml(lesson.title)}</h2>
    <p class="modal-mm">${escapeHtml(lesson.summary_mm || lesson.summary || "")}</p>
    ${lesson.image ? `<img class="modal-image" src="${escapeHtml(lesson.image)}" alt="${escapeHtml(lesson.title)}" />` : ""}
    ${phrasesHtml ? `<h3 class="modal-section-title">Key Phrases &amp; Natural Myanmar Meanings</h3><div class="phrase-list">${phrasesHtml}</div>` : ""}
    ${quizHtml}
    ${embedUrl ? `<h3 class="modal-section-title">Watch the Video Lesson</h3><div class="video-embed"><iframe src="${embedUrl}" title="${escapeHtml(lesson.title)}" allowfullscreen loading="lazy"></iframe></div>` : ""}
    ${
      lesson.youtubeUrl || lesson.tiktokUrl || lesson.driveUrl
        ? `<div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:20px;">
             ${lesson.driveUrl ? `<a class="btn btn-primary" href="${escapeHtml(lesson.driveUrl)}" target="_blank" rel="noopener noreferrer">Open Drive Folder</a>` : ""}
             ${lesson.youtubeUrl ? `<a class="btn btn-glass" href="${escapeHtml(lesson.youtubeUrl)}" target="_blank" rel="noopener noreferrer">Watch on YouTube</a>` : ""}
             ${lesson.tiktokUrl ? `<a class="btn btn-glass" href="${escapeHtml(lesson.tiktokUrl)}" target="_blank" rel="noopener noreferrer">Watch on TikTok</a>` : ""}
           </div>`
        : ""
    }
  `;

  body.querySelectorAll("[data-speak]").forEach((btn) => {
    btn.addEventListener("click", () => speakText(btn.dataset.speak));
  });

  body.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        showToast("Copied phrase to clipboard!");
      } catch {
        showToast("Could not copy automatically.");
      }
    });
  });

  if (lesson.quiz) {
    const answerIdx = lesson.quiz.answerIndex;
    const opts = body.querySelectorAll(".quiz-option");
    const feedback = body.querySelector("#quizFeedback");
    opts.forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = Number(btn.dataset.idx);
        opts.forEach((o) => (o.disabled = true));
        if (chosen === answerIdx) {
          btn.classList.add("correct");
          feedback.textContent = lesson.quiz.explanation || "Correct! Great job practicing today.";
        } else {
          btn.classList.add("wrong");
          if (opts[answerIdx]) opts[answerIdx].classList.add("correct");
          feedback.textContent = lesson.quiz.explanation || "Not quite — check the highlighted correct answer above.";
        }
      });
    });
  }

  const idx = allLessons.findIndex((l) => l.id === lesson.id);
  const prev = allLessons[idx - 1];
  const next = allLessons[idx + 1];
  const isDone = completedSet.has(lesson.id);

  footer.innerHTML = `
    <button class="btn btn-glass" id="prevLessonBtn" type="button" ${prev ? "" : "disabled style='opacity:0.45;cursor:not-allowed'"}>← Previous</button>
    <button class="btn ${isDone ? "btn-success" : "btn-primary"}" id="toggleDoneBtn" type="button">
      ${isDone ? "✓ Completed" : "Mark as Completed"}
    </button>
    <button class="btn btn-glass" id="nextLessonBtn" type="button" ${next ? "" : "disabled style='opacity:0.45;cursor:not-allowed'"}>Next →</button>
  `;

  if (prev) footer.querySelector("#prevLessonBtn").addEventListener("click", () => openLessonModal(prev));
  if (next) footer.querySelector("#nextLessonBtn").addEventListener("click", () => openLessonModal(next));

  footer.querySelector("#toggleDoneBtn").addEventListener("click", () => {
    if (completedSet.has(lesson.id)) {
      completedSet.delete(lesson.id);
      showToast("Marked as not completed");
    } else {
      completedSet.add(lesson.id);
      showToast("Lesson completed! Keep going 1% better.");
    }
    saveSet(STORAGE_KEYS.done, completedSet);
    updateStatsAndProgress();
    renderLessons();
    openLessonModal(lesson);
  });

  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeLessonModal() {
  document.getElementById("lessonModal").classList.add("hidden");
  document.body.style.overflow = "";
  currentModalLesson = null;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

async function init() {
  const savedTheme = localStorage.getItem(STORAGE_KEYS.theme) || "light";
  applyTheme(savedTheme);
  document.getElementById("currentYear").textContent = String(new Date().getFullYear());

  siteConfig = await fetchJsonSafe("data/site.json", {});
  renderSiteConfig();

  const loads = await Promise.all(
    CATEGORIES.map(async (cat) => {
      const items = await fetchJsonSafe(cat.file, []);
      return items.map((item) => ({ ...item, category: item.category || cat.id }));
    })
  );

  allLessons = loads
    .flat()
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  updateStatsAndProgress();
  renderFeaturedLesson();
  renderCategoryBento();
  renderCategoryChips();
  renderLessons();
  renderSchedule();

  document.getElementById("themeToggleBtn").addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
  });

  document.getElementById("mobileMenuBtn").addEventListener("click", () => {
    document.getElementById("mainNav").classList.toggle("open");
  });

  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".nav-link").forEach((l) => l.classList.remove("active"));
      link.classList.add("active");
      document.getElementById("mainNav").classList.remove("open");
    });
  });

  document.getElementById("searchInput").addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderLessons();
  });

  document.getElementById("sortSelect").addEventListener("change", (e) => {
    sortOrder = e.target.value;
    renderLessons();
  });

  document.getElementById("viewSavedBtn").addEventListener("click", () => {
    activeCategory = activeCategory === "_saved" ? "all" : "_saved";
    syncQuickFilterButtons();
    renderCategoryChips();
    renderLessons();
    document.getElementById("lessonsSection").scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("viewCompletedBtn").addEventListener("click", () => {
    activeCategory = activeCategory === "_done" ? "all" : "_done";
    syncQuickFilterButtons();
    renderCategoryChips();
    renderLessons();
    document.getElementById("lessonsSection").scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("resetFilterBtn").addEventListener("click", () => {
    activeCategory = "all";
    searchQuery = "";
    sortOrder = "newest";
    document.getElementById("searchInput").value = "";
    document.getElementById("sortSelect").value = "newest";
    syncQuickFilterButtons();
    renderCategoryChips();
    renderLessons();
  });

  document.getElementById("modalCloseBtn").addEventListener("click", closeLessonModal);
  document.getElementById("lessonModal").addEventListener("click", (e) => {
    if (e.target.id === "lessonModal") closeLessonModal();
  });

  document.getElementById("modalBookmarkBtn").addEventListener("click", () => {
    if (!currentModalLesson) return;
    const id = currentModalLesson.id;
    if (savedSet.has(id)) {
      savedSet.delete(id);
      showToast("Removed from saved lessons");
    } else {
      savedSet.add(id);
      showToast("Saved for later review ★");
    }
    saveSet(STORAGE_KEYS.saved, savedSet);
    updateStatsAndProgress();
    renderLessons();
    const bmBtn = document.getElementById("modalBookmarkBtn");
    const isSaved = savedSet.has(id);
    bmBtn.textContent = isSaved ? "★" : "☆";
    bmBtn.classList.toggle("saved", isSaved);
  });

  document.getElementById("toggleBilingualBtn").addEventListener("click", (e) => {
    showBilingual = !showBilingual;
    e.currentTarget.classList.toggle("active", showBilingual);
    e.currentTarget.textContent = showBilingual ? "EN + MM" : "EN Only (Hover to peek)";
    document.getElementById("modalBody").classList.toggle("hide-mm", !showBilingual);
  });

  document.getElementById("backToTopBtn").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLessonModal();
    if (e.key === "/" && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") {
      e.preventDefault();
      document.getElementById("searchInput").focus();
      document.getElementById("lessonsSection").scrollIntoView({ behavior: "smooth" });
    }
  });
}

init();
