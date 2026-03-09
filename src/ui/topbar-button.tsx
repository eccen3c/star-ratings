import React from "react";
import { PlaylistManager } from "../core/playlist-manager";
import { RATINGS } from "../utils/constants";
import { Stars } from "./stars";

const TopbarMenu: React.FC<{ playlistManager: PlaylistManager }> = ({ playlistManager }) => {
  const handleClick = (playlistURI: string) => {
    const playlistId = playlistURI.split(":").pop();
    Spicetify.Platform.History.push(`/playlist/${playlistId}`);
    Spicetify.PopupModal.hide();
  };

  const playlists = playlistManager.getAllPlaylists();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
      {playlists.map(({ rating, uri }) => (
        <div
          key={rating}
          onClick={() => handleClick(uri)}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px 12px",
            borderRadius: "4px",
            cursor: "pointer",
            transition: "background-color 0.15s ease",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.backgroundColor =
              "rgba(255, 255, 255, 0.1)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
          }}
        >
          <Stars rating={rating} readonly size="default" />
          <span style={{ color: "var(--spice-subtext)", fontSize: "14px" }}>
            {rating.toFixed(1)}
          </span>
        </div>
      ))}
    </div>
  );
};

export function initTopbarButton(playlistManager: PlaylistManager): Spicetify.Topbar.Button {
  const button = new Spicetify.Topbar.Button(
    "Star Ratings",
    "heart",
    () => {
      const container = document.createElement("div");
      Spicetify.ReactDOM.render(
        <TopbarMenu playlistManager={playlistManager} />,
        container
      );

      Spicetify.PopupModal.display({
        title: "Star Ratings",
        content: container,
      });
    }
  );

  return button;
}
