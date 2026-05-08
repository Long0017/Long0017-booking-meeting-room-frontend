<template>
  <router-view />
</template>

<style>
/* ── Font ─────────────────────────────────────────────────────────
   Load Lao font first so it's available immediately.
   Three-layer strategy to beat Element Plus specificity:
   1) --el-font-family  → Element Plus reads this variable internally
   2) html + * inherit  → cascade for all regular elements
   3) [class*="el-"]    → explicit override for every EP component
───────────────────────────────────────────────────────────────── */
@font-face {
  font-family: 'NotoSansLao';
  src: url('@/assets/font/DefagoNotoSansLao-Regular.ttf') format('truetype');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

:root {
  --el-font-family: 'NotoSansLao', 'Noto Sans Lao', sans-serif;
  --el-font-size-base: 14px;
}

*,
*::before,
*::after { box-sizing: border-box; }

html {
  font-family: 'NotoSansLao', 'Noto Sans Lao', sans-serif;
}

/* make everything inherit from html */
* { font-family: inherit; }

/* catch any Element Plus component that doesn't inherit */
[class*="el-"] {
  font-family: 'NotoSansLao', 'Noto Sans Lao', sans-serif !important;
}

/* ── Modern dialog ─────────────────────────────────────────────── */
.el-dialog {
  border-radius: 16px !important;
  overflow: hidden;
  box-shadow: 0 25px 50px -12px rgba(0,0,0,0.28) !important;
  border: none !important;
}
.el-dialog__header {
  padding: 18px 24px 16px !important;
  background: linear-gradient(135deg, #1e3a5f 0%, #2563a6 100%) !important;
  margin-right: 0 !important;
}
.el-dialog__title {
  color: #fff !important;
  font-size: 15px !important;
  font-weight: 700 !important;
}
.el-dialog__headerbtn { top: 16px !important; right: 20px !important; }
.el-dialog__headerbtn .el-dialog__close  { color: rgba(255,255,255,0.8) !important; font-size: 18px !important; }
.el-dialog__headerbtn:hover .el-dialog__close { color: #fff !important; }
.el-dialog__body   { padding: 22px 24px 16px !important; }
.el-dialog__footer { padding: 14px 24px 20px !important; border-top: 1px solid #f1f5f9 !important; }

/* ── Form labels ───────────────────────────────────────────────── */
.el-form-item__label {
  color: #475569 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
}

/* ── Inputs & selects ──────────────────────────────────────────── */
.el-input__inner,
.el-textarea__inner,
.el-input-number__input { font-size: 14px !important; }

.el-input__wrapper,
.el-textarea__wrapper {
  border-radius: 10px !important;
  box-shadow: 0 0 0 1px #e2e8f0 !important;
  transition: box-shadow 0.15s !important;
}
.el-input__wrapper:hover,
.el-textarea__wrapper:hover { box-shadow: 0 0 0 1px #94a3b8 !important; }
.el-input__wrapper.is-focus,
.el-textarea__wrapper.is-focus { box-shadow: 0 0 0 2px #3b82f6 !important; }

/* ── Descriptions ──────────────────────────────────────────────── */
.el-descriptions__label {
  background: #f8fafc !important;
  color: #64748b !important;
  font-weight: 600 !important;
  font-size: 13px !important;
  min-width: 120px;
}
.el-descriptions__content { font-size: 13px !important; color: #1e293b !important; }

/* ── Buttons ───────────────────────────────────────────────────── */
.el-button { font-size: 13px !important; font-weight: 600 !important; }

/* ── Message toast ─────────────────────────────────────────────── */
.el-message { font-size: 14px !important; border-radius: 10px !important; }

/* ── Select dropdown ───────────────────────────────────────────── */
.el-select-dropdown__item { font-size: 13px !important; }
</style>
