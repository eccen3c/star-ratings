import { RatingManager } from "../core/rating-manager";
import { Rating, RATINGS } from "../utils/constants";

const PROCESSED_ATTR = "data-star-rating";
const ROW_SELECTOR = '.main-trackList-trackListRow';

function getTrackURIFromRow(row: HTMLElement): string | null {
  try {
    const trackLink = row.querySelector<HTMLAnchorElement>('a[href*="/track/"]');
    if (trackLink) {
      const match = trackLink.href.match(/\/track\/([a-zA-Z0-9]+)/);
      if (match) {
        return `spotify:track:${match[1]}`;
      }
    }

    // Fallback: extract URI from React Fiber
    const fiberKey = Object.keys(row).find((key) => key.startsWith("__reactFiber$"));
    if (!fiberKey) return null;

    let fiber = (row as any)[fiberKey];
    for (let i = 0; i < 20 && fiber; i++) {
      const props = fiber.memoizedProps ?? fiber.pendingProps;
      if (props?.uri && typeof props.uri === "string" && props.uri.startsWith("spotify:track:")) {
        return props.uri;
      }
      if (props?.item?.uri && props.item.uri.startsWith("spotify:track:")) {
        return props.item.uri;
      }
      fiber = fiber.return;
    }
  } catch (err) {
    // Row might not be a track (header, separator, etc.)
  }

  return null;
}

function createStarsElement(rating: Rating | null): HTMLSpanElement {
  const ratingValue = rating ?? 0;
  const container = document.createElement("span");
  container.setAttribute("data-star-widget", "true");
  container.style.cssText =
    "display:inline-flex;align-items:center;gap:1px;margin-left:8px;flex-shrink:0;";

  for (let i = 1; i <= 5; i++) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "12");
    svg.setAttribute("height", "12");
    svg.style.flexShrink = "0";
    svg.style.overflow = "visible";
    svg.style.background = "transparent";

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute(
      "d",
      "M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14 2 9.27l6.91-1.01L12 2z"
    );

    if (ratingValue >= i) {
      path.setAttribute("fill", "#f5b500");
    } else if (ratingValue >= i - 0.5) {
      const gradientId = `star-grad-${i}-${Math.random().toString(36).slice(2, 6)}`;
      const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
      const gradient = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
      gradient.setAttribute("id", gradientId);

      const stop1 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
      stop1.setAttribute("offset", "50%");
      stop1.setAttribute("stop-color", "#f5b500");

      const stop2 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
      stop2.setAttribute("offset", "50%");
      stop2.setAttribute("stop-color", "rgba(255,255,255,0.2)");

      gradient.appendChild(stop1);
      gradient.appendChild(stop2);
      defs.appendChild(gradient);
      svg.appendChild(defs);

      path.setAttribute("fill", `url(#${gradientId})`);
    } else {
      path.setAttribute("fill", "rgba(255,255,255,0.2)");
    }

    svg.appendChild(path);
    container.appendChild(svg);
  }

  return container;
}

function processRow(row: HTMLElement, ratingManager: RatingManager): void {
  if (row.hasAttribute(PROCESSED_ATTR)) return;

  const trackURI = getTrackURIFromRow(row);
  if (!trackURI) return;

  const rating = ratingManager.getRating(trackURI);
  row.setAttribute(PROCESSED_ATTR, rating?.toString() ?? "none");

  // Find duration cell by matching "X:XX" text pattern
  const children = Array.from(row.children) as HTMLElement[];
  let durationCell: HTMLElement | null = null;
  for (const child of children) {
    const text = child.textContent?.trim() ?? "";
    if (/^\d{1,3}:\d{2}$/.test(text)) {
      durationCell = child;
      break;
    }
  }

  if (durationCell) {
    const starsEl = createStarsElement(rating);
    durationCell.style.display = "flex";
    durationCell.style.alignItems = "center";
    durationCell.style.gap = "8px";
    durationCell.insertBefore(starsEl, durationCell.firstChild);
  }
}

function processAllRows(ratingManager: RatingManager): void {
  const rows = document.querySelectorAll<HTMLElement>(ROW_SELECTOR);
  rows.forEach((row) => processRow(row, ratingManager));
}

function updateTrackRow(trackURI: string, rating: Rating | null, ratingManager: RatingManager): void {
  const rows = document.querySelectorAll<HTMLElement>(ROW_SELECTOR);
  for (const row of rows) {
    const rowURI = getTrackURIFromRow(row);
    if (rowURI === trackURI) {
      const oldStars = row.querySelector("[data-star-widget]");
      if (oldStars) oldStars.remove();
      row.removeAttribute(PROCESSED_ATTR);
      processRow(row, ratingManager);
    }
  }
}

export function initTracklistRatings(ratingManager: RatingManager): () => void {
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  const debouncedProcess = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => processAllRows(ratingManager), 100);
  };

  processAllRows(ratingManager);

  ratingManager.onChange((trackURI, rating) => {
    updateTrackRow(trackURI, rating, ratingManager);
  });

  const observer = new MutationObserver((mutations) => {
    let hasNewRows = false;

    for (const mutation of mutations) {
      if (mutation.type === "childList" && mutation.addedNodes.length > 0) {
        hasNewRows = true;
        break;
      }
    }

    if (hasNewRows) {
      debouncedProcess();
    }
  });

  const mainContainer = document.querySelector(".main-view-container__scroll-node-child")
    ?? document.querySelector(".Root__main-view")
    ?? document.body;

  observer.observe(mainContainer, {
    childList: true,
    subtree: true,
  });

  Spicetify.Player.addEventListener("appchange", debouncedProcess);

  return () => {
    observer.disconnect();
    if (debounceTimer) clearTimeout(debounceTimer);
  };
}
