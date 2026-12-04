/**
 * Replaces any image that fails to load with a gradient placeholder showing
 * the initials from its alt text, instead of the browser's broken-image icon.
 * Purely visual: the original src is not touched anywhere else.
 */
const initials = (alt: string) =>
  alt
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "?";

const placeholder = (alt: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366F1"/><stop offset="1" stop-color="#8B5CF6"/></linearGradient></defs>
<rect width="200" height="200" fill="url(#g)"/>
<text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="56" font-weight="700" fill="#ffffff">${initials(alt)}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

export function installImageFallback(): void {
  document.addEventListener(
    "error",
    (event) => {
      const img = event.target;
      if (!(img instanceof HTMLImageElement) || img.classList.contains("img-fallback")) return;
      img.classList.add("img-fallback");
      img.src = placeholder(img.alt || "");
    },
    true // image errors don't bubble, so listen in the capture phase
  );
}
