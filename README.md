# Spatial Slides Template

Template presentasi web interaktif berbasis *spatial canvas* (efek *pan* & *zoom* mirip Prezi) yang dibangun menggunakan Vanilla HTML, CSS, dan JavaScript. 

Proyek ini memisahkan data materi (*content*) dengan *engine* presentasi (*code*), sehingga template ini bisa dipakai berulang kali untuk berbagai topik presentasi tanpa perlu mengubah skrip utama.

---

## 📁 Struktur Proyek

```text
spatial-slides-template/
├── index.html       # Entry point utama (shell HTML)
├── css/
│   └── style.css    # Styling visual, kartu slide, & perbaikan High-DPI
├── js/
│   └── app.js       # Engine kamera, animasi kurva SVG, & state controller
└── data/
    └── slides.json  # Data teks, poin, dan koordinat posisi slide