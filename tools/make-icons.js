// Draws the extension icon on <canvas> elements and lets you download each size as a PNG file.

const SIZES = [16, 48, 128];

// Ocean blue: the brand colors. The same values are in shared/base.css and icons/source/logo.svg.
const OCEAN_LIGHT = '#0ea5e9';
const OCEAN_DARK = '#2563eb';
const INK = '#1d4ed8';
const WHITE = '#ffffff';

// Fills the whole canvas with a rounded square and the blue gradient.
function drawBackground(ctx, size, radius) {
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, OCEAN_LIGHT);
  gradient.addColorStop(1, OCEAN_DARK);

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, radius);
  ctx.fill();
}

// The 48 and 128 icons: a work ID badge on a strap.
// We draw on a 128 x 128 grid (the same numbers as icons/source/logo.svg) and scale it down.
function drawLargeIcon(ctx, size) {
  ctx.save();
  ctx.scale(size / 128, size / 128);

  drawBackground(ctx, 128, 28);

  // Strap at the top, half see-through.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(56, 8, 16, 26);

  // The card.
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.roundRect(30, 28, 68, 86, 11);
  ctx.fill();

  // The slot where the strap clips in.
  ctx.fillStyle = 'rgba(29, 78, 216, 0.35)';
  ctx.beginPath();
  ctx.roundRect(52, 36, 24, 7, 3.5);
  ctx.fill();

  // The person: head and shoulders.
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(64, 66, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(64, 106, 22, 16, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // The face: two white eyes and a smile.
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.arc(58, 63, 3, 0, Math.PI * 2);
  ctx.arc(70, 63, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(57, 71);
  ctx.quadraticCurveTo(64, 77, 71, 71);
  ctx.stroke();

  ctx.restore();
}

// The 16 icon. Drawn directly in real pixels, with fewer details,
// so it stays sharp and does not become blurry.
function drawSmallIcon(ctx) {
  drawBackground(ctx, 16, 3);

  // Strap.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.fillRect(7, 0, 2, 3);

  // The card (x 4 to 11, y 3 to 13), with its 4 corner pixels cut off so it looks rounded.
  ctx.fillStyle = WHITE;
  ctx.fillRect(5, 3, 6, 11);
  ctx.fillRect(4, 4, 8, 9);

  // Person: a round 6 x 6 head (rows 5 to 10), then shoulders (rows 12 and 13).
  // There is no slot at this size: the face needs the room.
  ctx.fillStyle = INK;
  ctx.fillRect(6, 5, 4, 1);
  ctx.fillRect(5, 6, 6, 4);
  ctx.fillRect(6, 10, 4, 1);
  ctx.fillRect(5, 12, 6, 2);

  // Face: one white pixel for each eye, and a smile whose corners go up.
  ctx.fillStyle = WHITE;
  ctx.fillRect(6, 6, 1, 1);
  ctx.fillRect(9, 6, 1, 1);
  ctx.fillRect(6, 8, 1, 1);
  ctx.fillRect(9, 8, 1, 1);
  ctx.fillRect(7, 9, 2, 1);
}

function createIconCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d');
  if (size <= 16) {
    drawSmallIcon(ctx);
  } else {
    drawLargeIcon(ctx, size);
  }

  return canvas;
}

// Turns the canvas into a PNG file and makes the browser download it.
function downloadCanvas(canvas, fileName) {
  canvas.toBlob(function (blob) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }, 'image/png');
}

function createPreview(size, theme, zoom) {
  const box = document.createElement('div');
  box.className = 'preview ' + theme;

  const canvas = createIconCanvas(size);
  if (zoom) {
    canvas.className = 'zoom';
  }
  box.appendChild(canvas);

  const label = document.createElement('span');
  label.textContent = zoom ? 'Zoomed' : theme === 'light' ? 'Light theme' : 'Dark theme';
  box.appendChild(label);

  return box;
}

function createCard(size) {
  const fileName = 'icon' + size + '.png';

  const card = document.createElement('section');
  card.className = 'card';

  const title = document.createElement('h2');
  title.textContent = size + ' × ' + size;
  card.appendChild(title);

  const previews = document.createElement('div');
  previews.className = 'previews';
  previews.appendChild(createPreview(size, 'light', false));
  previews.appendChild(createPreview(size, 'dark', false));
  if (size < 128) {
    previews.appendChild(createPreview(size, 'light', true));
  }
  card.appendChild(previews);

  // This canvas is never shown. It is only used to make the PNG file.
  const downloadSource = createIconCanvas(size);

  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Download ' + fileName;
  button.addEventListener('click', function () {
    downloadCanvas(downloadSource, fileName);
  });
  card.appendChild(button);

  return card;
}

const container = document.getElementById('icons');
SIZES.forEach(function (size) {
  container.appendChild(createCard(size));
});
