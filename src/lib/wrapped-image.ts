// The Wrapped's summary picture (M12), drawn in the browser on a canvas: nothing is sent anywhere. Only text and
// shapes, in the app's colours and fonts: AniList's covers come from another site, and drawing them would make
// the canvas unreadable (no CORS on the covers).

export type WrappedImageText = {
  /** "Il mio 2026 in anime" */
  title: string;
  /** Up to 4 big numbers, each with its caption: anime, hours, episodes, average score. */
  numbers: { value: string; label: string }[];
  /** "Genere preferito: Azione" and similar lines; empty ones are skipped. */
  lines: string[];
  /** "Anime Tracker · dati di AniList" */
  footer: string;
};

export const IMAGE_WIDTH = 1080;
export const IMAGE_HEIGHT = 1350;

/** A CSS variable of the page, read where the canvas is drawn, so the picture follows the theme. */
function cssValue(name: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

/** Shrinks the font until the text fits the width, so a long title never leaves the picture. */
function fit(context: CanvasRenderingContext2D, text: string, font: (size: number) => string, size: number, width: number) {
  let current = size;
  context.font = font(current);
  while (current > 20 && context.measureText(text).width > width) {
    current -= 2;
    context.font = font(current);
  }
}

export async function drawWrappedImage(text: WrappedImageText): Promise<Blob> {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = IMAGE_WIDTH;
  canvas.height = IMAGE_HEIGHT;
  const context = canvas.getContext("2d")!;
  const colors = {
    bg: cssValue("--color-bg", "#0e0a1f"),
    surface: cssValue("--color-surface", "#18122e"),
    ink: cssValue("--color-ink", "#f4f0ff"),
    muted: cssValue("--color-ink-muted", "#b8aed8"),
    pink: cssValue("--color-pink", "#ff5c8a"),
    cyan: cssValue("--color-cyan", "#5ce1e6"),
  };
  const display = cssValue("--font-anton", "Impact, sans-serif");
  const sans = cssValue("--font-space-grotesk", "system-ui, sans-serif");
  const margin = 80;
  const inner = IMAGE_WIDTH - margin * 2;

  // Night background with the halftone dots of the Home's panels.
  context.fillStyle = colors.bg;
  context.fillRect(0, 0, IMAGE_WIDTH, IMAGE_HEIGHT);
  context.fillStyle = colors.surface;
  for (let y = 0; y < IMAGE_HEIGHT; y += 24) {
    for (let x = (y / 24) % 2 ? 12 : 0; x < IMAGE_WIDTH; x += 24) {
      context.beginPath();
      context.arc(x, y, 3, 0, Math.PI * 2);
      context.fill();
    }
  }

  // The panel: ink border with the solid cyan shadow of DESIGN's panels.
  const panel = { x: margin - 24, y: margin - 24, w: inner + 48, h: IMAGE_HEIGHT - margin * 2 + 24 };
  context.fillStyle = colors.cyan;
  context.fillRect(panel.x + 16, panel.y + 16, panel.w, panel.h);
  context.fillStyle = colors.bg;
  context.fillRect(panel.x, panel.y, panel.w, panel.h);
  context.lineWidth = 6;
  context.strokeStyle = colors.ink;
  context.strokeRect(panel.x, panel.y, panel.w, panel.h);

  context.textBaseline = "alphabetic";
  context.fillStyle = colors.cyan;
  context.font = `700 34px ${sans}`;
  context.fillText("WRAPPED", margin, margin + 50);

  context.fillStyle = colors.ink;
  context.shadowColor = colors.pink;
  context.shadowBlur = 24;
  fit(context, text.title.toUpperCase(), (size) => `${size}px ${display}`, 120, inner);
  context.fillText(text.title.toUpperCase(), margin, margin + 190);
  context.shadowBlur = 0;

  // Two columns of big numbers.
  const top = margin + 300;
  text.numbers.slice(0, 4).forEach(({ value, label }, index) => {
    const x = margin + (index % 2) * (inner / 2);
    const y = top + Math.floor(index / 2) * 230;
    context.fillStyle = index % 3 === 0 ? colors.pink : colors.cyan;
    fit(context, value, (size) => `${size}px ${display}`, 130, inner / 2 - 20);
    context.fillText(value, x, y + 120);
    context.fillStyle = colors.muted;
    fit(context, label, (size) => `500 ${size}px ${sans}`, 36, inner / 2 - 20);
    context.fillText(label, x, y + 175);
  });

  let y = top + 520;
  context.fillStyle = colors.ink;
  for (const line of text.lines.filter(Boolean).slice(0, 4)) {
    fit(context, line, (size) => `600 ${size}px ${sans}`, 40, inner);
    context.fillText(line, margin, y);
    y += 64;
  }

  context.fillStyle = colors.muted;
  context.font = `500 28px ${sans}`;
  context.fillText(text.footer, margin, panel.y + panel.h - 40);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Canvas export failed"))), "image/png"),
  );
}
