const CATEGORIES = [
  { id: "speaking", label: "Speaking & Phrases", mm: "နေ့စဉ်သုံး စကားပြော", day: "Mon", file: "data/speaking.json" },
  { id: "vocabulary", label: "Vocabulary", mm: "ဝေါဟာရအသစ်များ", day: "Tue", file: "data/vocabulary.json" },
  { id: "grammar", label: "Grammar", mm: "သဒ္ဒါ နှိုင်းယှဉ်ချက်", day: "Wed", file: "data/grammar.json" },
  { id: "listening", label: "Listening", mm: "နားထောင်မှု လေ့ကျင့်ခန်း", day: "Thu", file: "data/listening.json" },
  { id: "reading", label: "Reading", mm: "စာဖတ်စွမ်းရည်", day: "Fri", file: "data/reading.json" },
  { id: "writing", label: "Writing", mm: "အရေးအသား တိုးတက်စေခြင်း", day: "Fri", file: "data/writing.json" },
  { id: "quizzes", label: "Weekend Quizzes", mm: "စနေ၊ တနင်္ဂနွေ ဉာဏ်စမ်း", day: "Sat–Sun", file: "data/quizzes.json" }
];

const SCHEDULE = [
  { day: "Monday", category: "speaking", title: "Speaking & Daily Phrases", mm: "နေ့စဉ်သုံး စကားပြောနှင့် အသုံးအနှုန်းများ" },
  { day: "Tuesday", category: "vocabulary", title: "Vocabulary", mm: "အလုပ်နှင့် နေ့စဉ်ဘဝသုံး ဝေါဟာရများ" },
  { day: "Wednesday", category: "grammar", title: "Grammar", mm: "အမှားများတတ်သည့် သဒ္ဒါ နှိုင်းယှဉ်ချက်" },
  { day: "Thursday", category: "listening", title: "Listening Lab", mm: "သဘာဝကျကျ နားထောင်မှု လေ့ကျင့်ခန်း" },
  { day: "Friday", category: "reading", title: "Reading & Writing", mm: "စာဖတ်နားလည်မှုနှင့် အရေးအသား ပြင်ဆင်ချက်" },
  { day: "Saturday", category: "quizzes", title: "Weekend Quiz (Part 1)", mm: "တစ်ပတ်စာ ပြန်လည်စစ်ဆေးမှု ဉာဏ်စမ်း (၁)" },
  { day: "Sunday", category: "quizzes", title: "Weekend Quiz (Part 2) & Recap", mm: "တစ်ပတ်စာ အနှစ်ချုပ်နှင့် ဉာဏ်စမ်း (၂)" }
];

let allLessons = [];
let activeCategory = "all";
let searchQuery = "";
let siteConfig = null;

async function fetchJsonSafe(path, fallback) {
  try {
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) return fallback;
    return await res.json();
  } catch {
    return fallback;
  }
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "en-US";
  utter.rate = 0.92;
  window.speechSynthesis.speak(utter);
}

function renderSiteConfig() {
  if (!siteConfig) return;
  if (siteConfig.siteTitle) {
    document.getElementById("siteTitle").textContent = siteConfig.siteTitle;
  }
  if (siteConfig.logoPath) {
    const logoWrap = document.getElementById("brandLogoContainer");
    const img = new Image();
    img.src = siteConfig.logoPath;
    img.alt = "Better 1% logo";
    img.onload = () => {
      logoWrap.innerHTML = "";
      logoWrap.style.background = "#ffffff";
      logoWrap.appendChild(img);
    };
  }

  const yt = siteConfig.socialLinks?.youtube || "https://youtube.com";
  const tt = siteConfig.socialLinks?.tiktok || "https://tiktok.com";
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
          <span class="eyebrow">${escapeHtml(app.badge || "Interactive App")}</span>
          <h3>${escapeHtml(app.title)}</h3>
          <p>${escapeHtml(app.description)}</p>
        </div>
        <a class="btn btn-primary" href="${escapeHtml(app.url)}" target="_blank" rel="noopener noreferrer">
          ${escapeHtml(app.buttonLabel || "Open App")}
        </a>
      </article>
    `
    )
    .join("");
}

function renderCategoryChips() {
  const wrap = document.getElementById("categoryChips");
  const items = [{ id: "all", label: "All Categories" }, ...CATEGORIES];
  wrap.innerHTML = items
    .map((cat) => {
      const count =
        cat.id === "all"
          ? allLessons.length
          : allLessons.filter((l) => l.category === cat.id).length;
      return `
        <button
          class="chip ${activeCategory === cat.id ? "active" : ""}"
          data-category="${cat.id}"
          role="tab"
          aria-selected="${activeCategory === cat.id}"
        >
          ${escapeHtml(cat.label)} (${count})
        </button>
      `;
    })
    .join("");

  wrap.querySelectorAll(".chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.category;
      renderCategoryChips();
      renderLessons();
    });
  });
}

function renderFeaturedLesson() {
  const container = document.getElementById("featuredLessonCard");
  if (!allLessons.length) {
    container.innerHTML = `<p class="featured-mm">Your first daily lesson will appear here automatically once added to <code>data/</code>.</p>`;
    return;
  }
  const latest = allLessons[0];
  const cat = CATEGORIES.find((c) => c.id === latest.category);
  container.innerHTML = `
    <span class="featured-badge">Latest Lesson · ${escapeHtml(cat ? cat.label : latest.category)}</span>
    <h2 class="featured-title">${escapeHtml(latest.title)}</h2>
    <p class="featured-mm">${escapeHtml(latest.summary_mm || latest.summary || "")}</p>
    <div class="featured-meta">
      <span>${escapeHtml(latest.date || "")}</span>
      <span>${(latest.phrases || []).length} key items</span>
    </div>
    <button class="btn btn-primary" id="openFeaturedBtn">Open Today's Lesson</button>
  `;
  container.querySelector("#openFeaturedBtn").addEventListener("click", () => openLessonModal(latest));
}

function renderLessons() {
  const grid = document.getElementById("lessonsGrid");
  const empty = document.getElementById("emptyState");
  const q = searchQuery.trim().toLowerCase();

  const filtered = allLessons.filter((lesson) => {
    const matchesCat = activeCategory === "all" || lesson.category === activeCategory;
    if (!matchesCat) return false;
    if (!q) return true;
    const haystack = [
      lesson.title,
      lesson.summary,
      lesson.summary_mm,
      lesson.category,
      ...(lesson.phrases || []).flatMap((p) => [p.en, p.mm, p.example])
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  if (!filtered.length) {
    grid.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }

  empty.classList.add("hidden");
  grid.innerHTML = filtered
    .map((lesson) => {
      const cat = CATEGORIES.find((c) => c.id === lesson.category);
      const coverStyle = lesson.image
        ? `style="background-image:url('${escapeHtml(lesson.image)}')"`
        : "";
      return `
        <article class="lesson-card" data-id="${escapeHtml(lesson.id)}">
          <div class="lesson-cover" ${coverStyle}>
            <span class="card-cat-tag">${escapeHtml(cat ? cat.label : lesson.category)}</span>
            <span class="card-date">${escapeHtml(lesson.date || "")}</span>
          </div>
          <div class="lesson-body">
            <h3 class="lesson-title">${escapeHtml(lesson.title)}</h3>
            <p class="lesson-mm">${escapeHtml(lesson.summary_mm || lesson.summary || "")}</p>
            <div class="lesson-footer">
              <span>${(lesson.phrases || []).length} key items</span>
              <span>View lesson →</span>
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
  const grid = document.getElementById("scheduleGrid");
  grid.innerHTML = SCHEDULE.map(
    (item) => `
      <div class="schedule-card" data-category="${item.category}">
        <div class="schedule-day">${escapeHtml(item.day)}</div>
        <div class="schedule-focus">${escapeHtml(item.title)}</div>
        <div class="schedule-mm">${escapeHtml(item.mm)}</div>
      </div>
    `
  ).join("");

  grid.querySelectorAll(".schedule-card").forEach((card) => {
    card.addEventListener("click", () => {
      activeCategory = card.dataset.category;
      renderCategoryChips();
      renderLessons();
      document.getElementById("lessonsSection").scrollIntoView({ behavior: "smooth" });
    });
  });
}

function openLessonModal(lesson) {
  const modal = document.getElementById("lessonModal");
  const body = document.getElementById("modalBody");
  const cat = CATEGORIES.find((c) => c.id === lesson.category);
  const embedUrl = getYoutubeEmbedUrl(lesson.youtubeUrl);

  const phrasesHtml = (lesson.phrases || [])
    .map(
      (p) => `
        <div class="phrase-item">
          <div class="phrase-top">
            <span class="phrase-en">${escapeHtml(p.en)}</span>
            <button class="speak-btn" type="button" data-speak="${escapeHtml(p.en)}">🔊 Listen</button>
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
      </div>
    `
    : "";

  body.innerHTML = `
    <div class="modal-header">
      <span class="eyebrow">${escapeHtml(cat ? cat.label : lesson.category)} · ${escapeHtml(lesson.date || "")}</span>
      <h2 class="modal-title" id="modalTitle">${escapeHtml(lesson.title)}</h2>
      <p class="modal-mm">${escapeHtml(lesson.summary_mm || lesson.summary || "")}</p>
    </div>
    ${lesson.image ? `<img class="modal-image" src="${escapeHtml(lesson.image)}" alt="${escapeHtml(lesson.title)}" />` : ""}
    ${
      phrasesHtml
        ? `<h3 class="modal-section-title">Key Phrases &amp; Explanations</h3><div class="phrase-list">${phrasesHtml}</div>`
        : ""
    }
    ${quizHtml}
    ${
      embedUrl
        ? `<h3 class="modal-section-title">Watch Lesson Video</h3><div class="video-embed"><iframe src="${embedUrl}" title="${escapeHtml(lesson.title)}" allowfullscreen loading="lazy"></iframe></div>`
        : ""
    }
    <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:20px;">
      ${lesson.youtubeUrl ? `<a class="btn btn-primary" href="${escapeHtml(lesson.youtubeUrl)}" target="_blank" rel="noopener noreferrer">Open on YouTube</a>` : ""}
      ${lesson.tiktokUrl ? `<a class="btn btn-secondary" href="${escapeHtml(lesson.tiktokUrl)}" target="_blank" rel="noopener noreferrer">Open on TikTok</a>` : ""}
    </div>
  `;

  body.querySelectorAll(".speak-btn").forEach((btn) => {
    btn.addEventListener("click", () => speakText(btn.dataset.speak));
  });

  if (lesson.quiz) {
    const answerIdx = lesson.quiz.answerIndex;
    const opts = body.querySelectorAll(".quiz-option");
    opts.forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = Number(btn.dataset.idx);
        opts.forEach((o) => (o.disabled = true));
        if (chosen === answerIdx) {
          btn.classList.add("correct");
        } else {
          btn.classList.add("wrong");
          if (opts[answerIdx]) opts[answerIdx].classList.add("correct");
        }
      });
    });
  }

  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeLessonModal() {
  document.getElementById("lessonModal").classList.add("hidden");
  document.body.style.overflow = "";
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

async function init() {
  siteConfig = await fetchJsonSafe("data/site.json", {});
  renderSiteConfig();

  const categoryLoads = await Promise.all(
    CATEGORIES.map(async (cat) => {
      const items = await fetchJsonSafe(cat.file, []);
      return items.map((item) => ({ ...item, category: item.category || cat.id }));
    })
  );

  allLessons = categoryLoads
    .flat()
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  document.getElementById("statLessons").textContent = String(allLessons.length);
  renderFeaturedLesson();
  renderCategoryChips();
  renderLessons();
  renderSchedule();

  document.getElementById("searchInput").addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderLessons();
  });

  document.getElementById("resetFilterBtn").addEventListener("click", () => {
    activeCategory = "all";
    searchQuery = "";
    document.getElementById("searchInput").value = "";
    renderCategoryChips();
    renderLessons();
  });

  document.getElementById("browseLessonsBtn").addEventListener("click", () => {
    document.getElementById("lessonsSection").scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("openAppsBtn").addEventListener("click", () => {
    document.getElementById("appsSection").scrollIntoView({ behavior: "smooth" });
  });

  document.querySelectorAll(".nav-link").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-link").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const view = btn.dataset.view;
      const targetMap = {
        home: "heroSection",
        categories: "lessonsSection",
        apps: "appsSection",
        schedule: "scheduleSection"
      };
      const el = document.getElementById(targetMap[view]);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    });
  });

  document.getElementById("modalCloseBtn").addEventListener("click", closeLessonModal);
  document.getElementById("lessonModal").addEventListener("click", (e) => {
    if (e.target.id === "lessonModal") closeLessonModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLessonModal();
  });
}

init();
