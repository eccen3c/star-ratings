import { RATINGS, Rating } from "../utils/constants";
import { PlaylistManager } from "./playlist-manager";

export type RatingChangeCallback = (trackURI: string, rating: Rating | null) => void;

export class RatingManager {
  private cache = new Map<string, Rating>();
  private initialized = false;
  private listeners: RatingChangeCallback[] = [];

  constructor(private playlistManager: PlaylistManager) {}

  onChange(callback: RatingChangeCallback): void {
    this.listeners.push(callback);
  }

  private notifyChange(trackURI: string, rating: Rating | null): void {
    for (const cb of this.listeners) {
      try { cb(trackURI, rating); } catch (e) { /* ignore */ }
    }
  }

  async init(): Promise<void> {
    const playlists = this.playlistManager.getAllPlaylists();

    const promises = playlists.map(async ({ rating, uri }) => {
      const trackURIs = await this.fetchPlaylistTracks(uri);
      for (const trackURI of trackURIs) {
        this.cache.set(trackURI, rating);
      }
    });

    await Promise.all(promises);

    this.initialized = true;
    console.log(`[StarRatings] Cache loaded: ${this.cache.size} rated tracks`);
  }

  getRating(trackURI: string): Rating | null {
    return this.cache.get(trackURI) ?? null;
  }

  async setRating(trackURI: string, rating: Rating): Promise<void> {
    const currentRating = this.cache.get(trackURI);
    if (currentRating === rating) return;

    console.log(`[StarRatings] Changing rating: ${currentRating ?? "none"} → ${rating} for ${trackURI}`);

    if (currentRating !== undefined) {
      const oldPlaylistURI = this.playlistManager.getPlaylistURI(currentRating);
      try {
        await this.removeTrackFromPlaylist(oldPlaylistURI, trackURI);
      } catch (err) {
        console.error(`[StarRatings] Failed to remove from old playlist:`, err);
      }
    }

    const newPlaylistURI = this.playlistManager.getPlaylistURI(rating);
    await this.addTrackToPlaylist(newPlaylistURI, trackURI);

    this.cache.set(trackURI, rating);
    this.notifyChange(trackURI, rating);
  }

  async removeRating(trackURI: string): Promise<void> {
    const currentRating = this.cache.get(trackURI);
    if (currentRating === undefined) return;

    const playlistURI = this.playlistManager.getPlaylistURI(currentRating);
    await this.removeTrackFromPlaylist(playlistURI, trackURI);

    this.cache.delete(trackURI);
    this.notifyChange(trackURI, null);
  }

  hasRating(trackURI: string): boolean {
    return this.cache.has(trackURI);
  }

  private async fetchPlaylistTracks(playlistURI: string): Promise<string[]> {
    const trackURIs: string[] = [];

    try {
      const contents = await Spicetify.Platform.PlaylistAPI.getContents(playlistURI);
      for (const item of contents.items) {
        if (item.uri) {
          trackURIs.push(item.uri);
        }
      }
    } catch (err) {
      console.error(`[StarRatings] Failed to fetch tracks from ${playlistURI}:`, err);
    }

    return trackURIs;
  }

  private async addTrackToPlaylist(playlistURI: string, trackURI: string): Promise<void> {
    try {
      await Spicetify.Platform.PlaylistAPI.add(playlistURI, [trackURI], { after: "end" });
    } catch (err) {
      console.error(`[StarRatings] Failed to add ${trackURI} to ${playlistURI}:`, err);
      throw err;
    }
  }

  private async removeTrackFromPlaylist(playlistURI: string, trackURI: string): Promise<void> {
    try {
      const contents = await Spicetify.Platform.PlaylistAPI.getContents(playlistURI);
      const item = contents.items.find((i: any) => i.uri === trackURI);
      if (!item?.uid) {
        console.warn(`[StarRatings] Track ${trackURI} not found in ${playlistURI}`);
        return;
      }
      await Spicetify.Platform.PlaylistAPI.remove(playlistURI, [{ uid: item.uid, uri: item.uri }]);
    } catch (err) {
      console.error(`[StarRatings] Failed to remove ${trackURI} from ${playlistURI}:`, err);
    }
  }
}
