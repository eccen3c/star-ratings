# Star Ratings for Spotify

A Spicetify extension that adds a 5-star (0.5 step) rating system to Spotify. Ratings are stored entirely in Spotify playlists — no external database or localStorage needed.

## Features

- **Player bar widget** — interactive star rating next to the current track
- **Tracklist stars** — ratings displayed inline next to track duration in all playlists and liked songs
- **Half-star precision** — rate from 0.5 to 5.0 in 0.5 increments
- **Playlist-based storage** — creates a "⭐ Star Ratings" folder with 10 playlists ([0.5] Stars through [5.0] Stars)
- **Auto-generated covers** — each rating playlist gets a unique star cover image
- **Real-time sync** — rating changes update everywhere instantly

## How it works

When you rate a track, the extension adds it to the corresponding playlist (e.g. 3.5 stars → [3.5] Stars playlist). Changing a rating moves the track between playlists. Removing a rating removes the track from its playlist.

All data lives in your Spotify library — if you uninstall the extension, your playlists and ratings remain.

## Install

### From Marketplace

1. Install [Spicetify Marketplace](https://github.com/spicetify/marketplace)
2. Search for "Star Ratings"
3. Click Install

### Manual

1. Download `star-ratings.js` from [Releases](../../releases)
2. Place it in your Spicetify extensions folder
3. Run `spicetify config extensions star-ratings.js && spicetify apply`

## Screenshot

![Star Ratings screenshot](screenshot.png)

## License

MIT
