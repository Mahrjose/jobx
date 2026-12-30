// The logo of a company as a small tile, or the first letter of its name if there is none.
const letterOf = name => (String(name || '').match(/[\p{L}\d]/u) || ['?'])[0].toUpperCase();
/** Is there anything to see on white? Many logos are made for a dark page and are white themselves. */
function visible(image){
  try {
    const canvas = document.createElement('canvas'), size = 32, pen = canvas.getContext('2d', {willReadFrequently: true});
    canvas.width = canvas.height = size;
    pen.fillStyle = '#fff'; pen.fillRect(0, 0, size, size); pen.drawImage(image, 0, 0, size, size);
    const {data} = pen.getImageData(0, 0, size, size);
    let seen = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] < 660) seen++;
    return seen > 12;
  } catch { return true }
}
/** Shows the picture in the tile once it is loaded and can be seen, otherwise the letter. logo: "id-version". */
export function fillLogo(tile, name, logo){
  const letter = () => { tile.classList.add('letter'); tile.replaceChildren(letterOf(name)) };
  tile.setAttribute('aria-hidden', 'true');
  if (!/^[0-9a-f]{16}-\d+$/.test(logo || '')) return letter();
  const image = Object.assign(document.createElement('img'), {alt: '', width: 44, height: 44, loading: 'lazy', decoding: 'async'});
  image.addEventListener('error', letter);
  image.addEventListener('load', () => { if (!visible(image)) tile.classList.add('dark') });
  image.src = `/api/logo/${logo}`;
  tile.replaceChildren(image);
}
