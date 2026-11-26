# 🤖 NexCart — AI Product Assistant

A sleek, dark glassmorphism AI-powered product assistant built with **React 18** and **Tailwind CSS v4**.

![NexCart Preview](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react) ![Tailwind](https://img.shields.io/badge/Tailwind-v4-38BDF8?style=flat&logo=tailwindcss) ![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat&logo=vite)

## ✨ Features

- **🧠 AI Chat** — Intelligent product Q&A with contextual recommendations
- **🛍️ Product Grid** — Browse 248+ products with real-time search & category filters
- **⚖️ Compare Panel** — Side-by-side spec comparison for up to 3 products
- **🎨 Dark Glassmorphism UI** — Animated particle background, glowing accents, glass cards
- **📱 Responsive** — Collapsible sidebar, works on all screen sizes

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

## 🗂️ Project Structure

```
src/
├── components/
│   ├── Sidebar.jsx          # Collapsible nav sidebar
│   ├── ChatPanel.jsx        # AI chat interface
│   ├── ProductGrid.jsx      # Product listing with filters
│   ├── ComparePanel.jsx     # Side-by-side comparison
│   ├── SearchBar.jsx        # Global search input
│   └── ParticleBackground.jsx  # Ambient canvas animation
├── data/
│   └── products.js          # Product catalog & AI responses
├── App.jsx                  # Root layout & state
├── main.jsx                 # Entry point
└── index.css                # Tailwind v4 + custom styles
```

## 🛠️ Tech Stack

| Tool | Version | Purpose |
|------|---------|---------|
| React | 18.3 | UI framework |
| Tailwind CSS | v4 | Utility-first styling |
| Vite | 5 | Build tool & dev server |
| Lucide React | 0.383 | Icon library |

## 🎨 Design System

- **Background:** `#080b14` — deep space navy
- **Primary accent:** Violet `#8b5cf6` → Indigo `#6366f1`
- **Secondary accent:** Cyan `#06b6d4`
- **Glass surfaces:** `bg-white/[0.03]` with `backdrop-blur-xl`
- **Borders:** `border-white/8` — `border-white/20`
- **Font:** Inter (system-ui fallback)

## 📸 Sections

### AI Chat
Type any product query and get intelligent responses with product chips. Supports quick suggestion pills.

### Products
Filter by category, sort by price/rating, add to cart, and add to compare with one click.

### Compare
Select up to 3 products and view a detailed spec-by-spec breakdown with best-value highlights.
