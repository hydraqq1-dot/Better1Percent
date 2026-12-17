# Better 1% — Bilingual English & Myanmar Learning Website

A zero-build-step static educational website designed for **GitHub + Cloudflare Pages** automatic daily updates.

## Folder Structure

```text
├── index.html          # Main page layout
├── styles.css          # Winter Aesthetic responsive theme + Noto Sans Myanmar
├── app.js              # Loads all category JSON files automatically
├── assets/
│   ├── better_1_percent_logo.png   # Drop your official logo PNG here
│   └── lessons/                    # Drop daily lesson photo cards here
└── data/
    ├── site.json       # Brand logo path, YouTube/TikTok links, Interactive Apps Hub
    ├── speaking.json   # Mon — Speaking & Daily Phrases
    ├── vocabulary.json # Tue — Vocabulary
    ├── grammar.json    # Wed — Grammar
    ├── listening.json  # Thu — Listening
    ├── reading.json    # Fri — Reading
    ├── writing.json    # Fri — Writing
    └── quizzes.json    # Sat–Sun — Weekend Quizzes
```

## How to Add a Daily Lesson (Automatic Cloudflare Pages Deploy)

1. (Optional) Upload your illustrated lesson card image into `assets/lessons/` (e.g., `2026-12-18-speaking.png`).
2. Open the matching file in `data/` (for example, `data/speaking.json`).
3. Add a new JSON object at the **top** of the array `[...]`:

```json
{
  "id": "spk-2026-12-18",
  "date": "2026-12-18",
  "title": "Your Lesson Title",
  "summary_mm": "မြန်မာဘာသာ အနှစ်ချုပ်",
  "image": "assets/lessons/2026-12-18-speaking.png",
  "youtubeUrl": "https://www.youtube.com/watch?v=YOUR_VIDEO_ID",
  "tiktokUrl": "https://www.tiktok.com/@yourhandle/video/YOUR_ID",
  "phrases": [
    {
      "en": "English phrase here",
      "mm": "သဘာဝကျသော မြန်မာအဓိပ္ပာယ်",
      "example": "Example sentence in English."
    }
  ]
}
```

4. Commit and push to GitHub. Cloudflare Pages automatically rebuilds and updates the live website in seconds.

## Cloudflare Pages Setup (Zero Build Step)

- **Framework preset**: `None`
- **Build command**: *(leave empty)*
- **Build output directory**: `/` (root)
