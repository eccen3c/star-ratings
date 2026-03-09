import React, { useState, useCallback } from "react";
import styles from "../styles/stars.module.css";
import { Rating, RATINGS } from "../utils/constants";

const STAR_PATH =
  "M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14 2 9.27l6.91-1.01L12 2z";

interface StarsProps {
  rating: Rating | null;
  onRate?: (rating: Rating) => void;
  onRemove?: () => void;
  readonly?: boolean;
  size?: "small" | "default" | "large";
}

export const Stars: React.FC<StarsProps> = ({
  rating,
  onRate,
  onRemove,
  readonly = false,
  size = "default",
}) => {
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  const handleHalf = useCallback(
    (starIndex: number, half: "left" | "right") => {
      if (readonly) return;
      const value = starIndex + (half === "left" ? 0.5 : 1.0);
      setHoverRating(value);
    },
    [readonly]
  );

  const handleClick = useCallback(
    (starIndex: number, half: "left" | "right") => {
      if (readonly) return;
      if (rating !== null && onRemove) {
        onRemove();
        return;
      }
      const value = starIndex + (half === "left" ? 0.5 : 1.0);
      if (onRate && RATINGS.includes(value as Rating)) {
        onRate(value as Rating);
      }
    },
    [readonly, onRate, onRemove, rating]
  );

  const handleMouseLeave = useCallback(() => {
    setHoverRating(null);
  }, []);

  const getStarState = (starIndex: number): "empty" | "full" | "half" => {
    const displayRating = hoverRating ?? rating ?? 0;
    const starValue = starIndex + 1;

    if (displayRating >= starValue) return "full";
    if (displayRating >= starValue - 0.5) return "half";
    return "empty";
  };

  const containerClass = [
    styles.container,
    readonly ? styles.readonly : "",
    size !== "default" ? styles[size] : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={containerClass} onMouseLeave={handleMouseLeave}>
      {[0, 1, 2, 3, 4].map((starIndex) => {
        const state = getStarState(starIndex);

        return (
          <span key={starIndex} className={styles.star}>
            <svg className={styles.starBg} viewBox="0 0 24 24">
              <path d={STAR_PATH} />
            </svg>

            <svg
              className={[
                styles.starIcon,
                state === "full" ? styles.filled : "",
                state === "half" ? styles.halfFilled : "",
              ]
                .filter(Boolean)
                .join(" ")}
              viewBox="0 0 24 24"
            >
              <path d={STAR_PATH} />
            </svg>

            {!readonly && (
              <>
                <span
                  className={`${styles.halfHitbox} ${styles.left}`}
                  onMouseEnter={() => handleHalf(starIndex, "left")}
                  onClick={() => handleClick(starIndex, "left")}
                />
                <span
                  className={`${styles.halfHitbox} ${styles.right}`}
                  onMouseEnter={() => handleHalf(starIndex, "right")}
                  onClick={() => handleClick(starIndex, "right")}
                />
              </>
            )}
          </span>
        );
      })}
    </span>
  );
};
