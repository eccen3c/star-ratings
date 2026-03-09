import {
  RATINGS,
  Rating,
  StarPlaylist,
  STAR_FOLDER_NAME,
  getPlaylistName,
  parsePlaylistName,
} from "../utils/constants";
import { generatePlaylistCover } from "../utils/cover-generator";

export class PlaylistManager {
  private playlists = new Map<Rating, string>();
  private folderURI: string | null = null;
  private initialized = false;

  async init(): Promise<void> {
    await this.findExistingFolder();

    if (!this.folderURI) {
      await this.createFolder();
    }

    // Create missing playlists (5.0 first → bottom, 0.5 last → top = ascending order).
    // Delay between creations so Spotify distinguishes chronological order.
    let needDelay = false;
    for (const rating of RATINGS) {
      if (!this.playlists.has(rating)) {
        if (needDelay) await new Promise((r) => setTimeout(r, 800));
        const uri = await this.createPlaylist(rating);
        this.playlists.set(rating, uri);
        needDelay = true;
      }
    }

    this.initialized = true;
    console.log("[StarRatings] Playlists initialized:", Object.fromEntries(this.playlists));
  }

  getPlaylistURI(rating: Rating): string {
    this.assertInitialized();
    const uri = this.playlists.get(rating);
    if (!uri) {
      throw new Error(`[StarRatings] No playlist found for rating ${rating}`);
    }
    return uri;
  }

  getAllPlaylists(): StarPlaylist[] {
    this.assertInitialized();
    return RATINGS.map((rating) => ({
      rating,
      uri: this.playlists.get(rating)!,
    }));
  }

  private async findExistingFolder(): Promise<void> {
    try {
      const rootlist = await Spicetify.Platform.RootlistAPI.getContents();
      for (const item of rootlist.items) {
        if (item.type === "folder" && item.name === STAR_FOLDER_NAME) {
          this.folderURI = item.uri;
          if (item.items) {
            for (const child of item.items) {
              if (child.type === "playlist" && child.name && child.uri) {
                const rating = parsePlaylistName(child.name);
                if (rating !== null) {
                  this.playlists.set(rating, child.uri);
                }
              }
            }
          }
          console.log(`[StarRatings] Found folder: ${this.folderURI}, playlists: ${this.playlists.size}`);
          return;
        }
      }
    } catch (err) {
      console.error("[StarRatings] Failed to read rootlist:", err);
    }
  }

  private async createFolder(): Promise<void> {
    try {
      const result = await Spicetify.Platform.RootlistAPI.createFolder(STAR_FOLDER_NAME, { before: "start" });
      this.folderURI = typeof result === "string" ? result : result?.uri;
      console.log(`[StarRatings] Created folder: ${this.folderURI}`);
    } catch (err) {
      throw new Error(`[StarRatings] Failed to create folder: ${err}`);
    }
  }

  private async createPlaylist(rating: Rating): Promise<string> {
    const name = getPlaylistName(rating);

    try {
      const uri = await Spicetify.Platform.RootlistAPI.createPlaylist(name, { before: "start" });
      if (!uri) {
        throw new Error("No URI returned");
      }

      if (this.folderURI) {
        await Spicetify.Platform.RootlistAPI.move(
          [{ uri }],
          { after: { uri: this.folderURI } }
        );
      }

      try {
        const coverBlob = await generatePlaylistCover(rating);
        const token = await Spicetify.Platform.PlaylistAPI.uploadImage(coverBlob);
        await Spicetify.Platform.PlaylistAPI.updateDetails(uri, { imageUploadToken: token });
        console.log(`[StarRatings] Cover set for "${name}"`);
      } catch (coverErr) {
        console.warn(`[StarRatings] Failed to set cover for "${name}":`, coverErr);
      }

      console.log(`[StarRatings] Created playlist "${name}" → ${uri}`);
      return uri;
    } catch (err) {
      throw new Error(`[StarRatings] Failed to create playlist "${name}": ${err}`);
    }
  }

  private assertInitialized(): void {
    if (!this.initialized) {
      throw new Error("[StarRatings] PlaylistManager is not initialized. Call init() first.");
    }
  }
}
