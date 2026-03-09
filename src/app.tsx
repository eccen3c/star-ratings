import { PlaylistManager } from "./core/playlist-manager";
import { RatingManager } from "./core/rating-manager";
import { initPlayerBarWidget } from "./ui/player-bar-widget";
import { initTracklistRatings } from "./ui/tracklist-ratings";

async function waitForSpicetify(): Promise<void> {
  while (
    !Spicetify?.Player?.data ||
    !Spicetify?.Platform?.PlaylistAPI ||
    !Spicetify?.Platform?.RootlistAPI ||
    !Spicetify?.Platform?.History ||
    !Spicetify?.Playbar?.Widget ||
    !Spicetify?.ReactDOM
  ) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

async function main(): Promise<void> {
  await waitForSpicetify();

  console.log("[StarRatings] Initializing...");

  try {
    const playlistManager = new PlaylistManager();
    await playlistManager.init();

    const ratingManager = new RatingManager(playlistManager);
    await ratingManager.init();

    initPlayerBarWidget(ratingManager);
    initTracklistRatings(ratingManager);

    console.log("[StarRatings] Ready!");
    Spicetify.showNotification("Star Ratings loaded!");
  } catch (err) {
    console.error("[StarRatings] Failed to initialize:", err);
    Spicetify.showNotification("Star Ratings: initialization error", true);
  }
}

export default main;
