import { Rating } from "./constants";

const CANVAS_SIZE = 640;
const BG_COLOR = "#121212";
const STAR_GOLD = "#f5b500";
const STAR_EMPTY = "#333333";

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fill: string
): void {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const outerAngle = (Math.PI / 2) * -1 + (i * 2 * Math.PI) / 5;
    const innerAngle = outerAngle + Math.PI / 5;
    if (i === 0) {
      ctx.moveTo(cx + outerR * Math.cos(outerAngle), cy + outerR * Math.sin(outerAngle));
    } else {
      ctx.lineTo(cx + outerR * Math.cos(outerAngle), cy + outerR * Math.sin(outerAngle));
    }
    ctx.lineTo(cx + innerR * Math.cos(innerAngle), cy + innerR * Math.sin(innerAngle));
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawHalfStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fillColor: string,
  emptyColor: string
): void {
  drawStar(ctx, cx, cy, outerR, innerR, emptyColor);
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - outerR, cy - outerR, outerR, outerR * 2);
  ctx.clip();
  drawStar(ctx, cx, cy, outerR, innerR, fillColor);
  ctx.restore();
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to convert canvas to blob"));
      },
      "image/jpeg",
      0.9
    );
  });
}

export async function generatePlaylistCover(rating: Rating): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_SIZE;
  canvas.height = CANVAS_SIZE;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  ctx.fillStyle = STAR_GOLD;
  ctx.font = "bold 80px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(rating.toFixed(1), CANVAS_SIZE / 2, CANVAS_SIZE * 0.3);

  const starOuterR = 40;
  const starInnerR = 18;
  const gap = 100;
  const startX = (CANVAS_SIZE - gap * 4) / 2;
  const starY = CANVAS_SIZE * 0.6;

  for (let i = 1; i <= 5; i++) {
    const cx = startX + (i - 1) * gap;

    if (rating >= i) {
      drawStar(ctx, cx, starY, starOuterR, starInnerR, STAR_GOLD);
    } else if (rating >= i - 0.5) {
      drawHalfStar(ctx, cx, starY, starOuterR, starInnerR, STAR_GOLD, STAR_EMPTY);
    } else {
      drawStar(ctx, cx, starY, starOuterR, starInnerR, STAR_EMPTY);
    }
  }

  return canvasToBlob(canvas);
}
