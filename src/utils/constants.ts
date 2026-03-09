export const RATINGS = [5.0, 4.5, 4.0, 3.5, 3.0, 2.5, 2.0, 1.5, 1.0, 0.5] as const;

export type Rating = (typeof RATINGS)[number];

export interface StarPlaylist {
  uri: string;
  rating: Rating;
}

export const STAR_FOLDER_NAME = "⭐ Star Ratings";

export function getPlaylistName(rating: Rating): string {
  return `[${rating.toFixed(1)}] Stars`;
}

export function parsePlaylistName(name: string): Rating | null {
  const match = name.match(/\[(\d\.\d)\]/);
  if (match) {
    const value = parseFloat(match[1]);
    if (RATINGS.includes(value as Rating)) return value as Rating;
  }
  return null;
}
