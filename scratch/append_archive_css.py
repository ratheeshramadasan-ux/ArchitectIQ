css_append = """
/* =========================================================================
   V4.5 / V4.4 TELEMETRY ARCHIVE & RETENTION (30 - 90 - 120 DAYS)
   ========================================================================= */
.v44-archive-container {
  border: 1px solid var(--border);
  border-radius: 8px;
  background: color-mix(in srgb, var(--card) 95%, var(--background));
  padding: 14px;
  margin-bottom: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.v44-archive-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid color-mix(in srgb, var(--border) 60%, transparent);
}

.v44-archive-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.v44-archive-title-wrap h5 {
  margin: 0;
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--foreground);
}

.v44-archive-scope-bar {
  display: flex;
  align-items: center;
  gap: 4px;
  background: color-mix(in srgb, var(--muted) 25%, transparent);
  padding: 3px;
  border-radius: 6px;
  border: 1px solid var(--border);
}

.v44-archive-scope-btn {
  padding: 3px 8px;
  font-size: 0.65rem;
  font-weight: 600;
  border: none;
  background: transparent;
  color: var(--muted-foreground);
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  transition: all 0.15s ease;
}

.v44-archive-scope-btn:hover {
  color: var(--foreground);
  background: color-mix(in srgb, var(--card) 50%, transparent);
}

.v44-archive-scope-btn.active {
  background: var(--card);
  color: var(--primary);
  font-weight: 700;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.v44-archive-quick-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: color-mix(in srgb, var(--card) 85%, var(--background));
  border: 1px dashed var(--border);
  border-radius: 6px;
  padding: 6px 10px;
  margin-bottom: 12px;
  font-size: 0.68rem;
}

.v44-archive-preset-group {
  display: flex;
  align-items: center;
  gap: 6px;
}

.v44-archive-preset-btn {
  padding: 3px 9px;
  font-size: 0.65rem;
  font-weight: 600;
  border: 1px solid var(--border);
  background: var(--card);
  color: var(--foreground);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.v44-archive-preset-btn:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.v44-archive-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-bottom: 12px;
}

.v44-archive-card {
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--card);
  padding: 10px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: all 0.15s ease;
}

.v44-archive-card:hover {
  border-color: color-mix(in srgb, var(--primary) 40%, var(--border));
}

.v44-archive-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 6px;
}

.v44-archive-card-top h6 {
  margin: 0;
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--foreground);
}

.v44-archive-card-desc {
  font-size: 0.62rem;
  color: var(--muted-foreground);
  line-height: 1.3;
  margin-bottom: 8px;
  min-height: 28px;
}

.v44-archive-pill-group {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  margin-bottom: 6px;
}

.v44-archive-day-pill {
  padding: 5px 2px;
  font-size: 0.66rem;
  font-weight: 600;
  text-align: center;
  border: 1px solid var(--border);
  background: color-mix(in srgb, var(--card) 95%, var(--background));
  color: var(--muted-foreground);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.v44-archive-day-pill:hover {
  background: color-mix(in srgb, var(--muted) 30%, transparent);
  color: var(--foreground);
}

.v44-archive-day-pill.active {
  background: color-mix(in srgb, var(--primary) 12%, var(--card));
  border-color: var(--primary);
  color: var(--primary);
  font-weight: 700;
}

.v44-archive-card-status {
  font-size: 0.60rem;
  color: var(--muted-foreground);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 4px;
  border-top: 1px dashed color-mix(in srgb, var(--border) 60%, transparent);
}

.v44-archive-compliance-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: color-mix(in srgb, var(--card) 90%, var(--background));
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 8px 12px;
  font-size: 0.66rem;
  color: var(--muted-foreground);
}

.v44-archive-level-save-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: color-mix(in srgb, #3b82f6 8%, var(--card));
  border: 1px solid color-mix(in srgb, #3b82f6 30%, transparent);
  border-radius: 6px;
  padding: 8px 12px;
  margin-bottom: 12px;
  font-size: 0.70rem;
}
"""

with open("apps/web-studio/src/ManageFoldersStudio.css", "a", encoding="utf-8") as f:
    f.write(css_append)

print("Appended archive CSS rules successfully!")
