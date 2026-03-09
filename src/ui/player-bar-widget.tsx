import React, { useState, useEffect, useCallback } from "react";
import { Stars } from "./stars";
import { RatingManager } from "../core/rating-manager";
import { Rating } from "../utils/constants";

interface PlayerBarWidgetProps {
  ratingManager: RatingManager;
}

const PlayerBarWidget: React.FC<PlayerBarWidgetProps> = ({ ratingManager }) => {
  const [trackURI, setTrackURI] = useState<string | null>(null);
  const [rating, setRating] = useState<Rating | null>(null);

  const updateCurrentTrack = useCallback(() => {
    const uri = Spicetify.Player.data?.item?.uri ?? null;
    setTrackURI(uri);
    setRating(uri ? ratingManager.getRating(uri) : null);
  }, [ratingManager]);

  useEffect(() => {
    updateCurrentTrack();
    Spicetify.Player.addEventListener("songchange", updateCurrentTrack);
    return () => {
      Spicetify.Player.removeEventListener("songchange", updateCurrentTrack);
    };
  }, [updateCurrentTrack]);

  const handleRate = useCallback(
    async (newRating: Rating) => {
      if (!trackURI) return;
      try {
        await ratingManager.setRating(trackURI, newRating);
        setRating(newRating);
      } catch (err) {
        console.error(`[StarRatings] handleRate failed:`, err);
      }
    },
    [trackURI, ratingManager]
  );

  const handleRemove = useCallback(async () => {
    if (!trackURI) return;
    try {
      await ratingManager.removeRating(trackURI);
      setRating(null);
    } catch (err) {
      console.error(`[StarRatings] handleRemove failed:`, err);
    }
  }, [trackURI, ratingManager]);

  if (!trackURI) return null;

  return <Stars rating={rating} onRate={handleRate} onRemove={handleRemove} size="large" />;
};

const STAR_SVG_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`;

export function initPlayerBarWidget(ratingManager: RatingManager): Spicetify.Playbar.Widget {
  const widget = new Spicetify.Playbar.Widget(
    "Star Rating",
    STAR_SVG_ICON,
    undefined,
    false,
    false,
    true
  );

  widget.element.style.background = "none";
  widget.element.style.backgroundColor = "transparent";
  widget.element.style.border = "none";
  widget.element.style.padding = "0";
  widget.element.style.marginLeft = "8px";
  widget.element.style.boxShadow = "none";
  widget.element.style.display = "flex";
  widget.element.style.alignItems = "center";

  const container = document.createElement("span");
  widget.element.innerHTML = "";
  widget.element.appendChild(container);

  Spicetify.ReactDOM.render(
    <PlayerBarWidget ratingManager={ratingManager} />,
    container
  );

  return widget;
}
