// A chart of the page as a PNG file, with its title, in the colours and the font of the page.
const EDGE = 28, HEAD = 78, SHARP = 3; // space around the chart, height of the title, pixels per unit
/** svg: the chart. title and note: the two lines above it. name: the file name without the ending. */
export async function savePicture(svg, {title, note, name}){
  const {width, height} = svg.viewBox.baseVal, probe = document.body.appendChild(document.createElement('span')), font = getComputedStyle(document.body).fontFamily;
  const color = value => { probe.style.color = value; return getComputedStyle(probe).color }, ink = color('var(--ink)'), soft = color('var(--soft)'), paper = color('var(--panel)');
  // The shapes go through a picture. Texts are drawn one by one: a picture has no access to the font of the page.
  const shapes = svg.cloneNode(true);
  for (const text of shapes.querySelectorAll('text,title')) text.remove();
  shapes.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); shapes.setAttribute('width', width * SHARP); shapes.setAttribute('height', height * SHARP);
  const drawn = new XMLSerializer().serializeToString(shapes).replace(/var\(--\w+\)/g, color), image = new Image();
  probe.remove();
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(drawn);
  await Promise.all([image.decode(), document.fonts.ready]);
  const canvas = Object.assign(document.createElement('canvas'), {width: (width + 2 * EDGE) * SHARP, height: (height + HEAD + EDGE) * SHARP}), c = canvas.getContext('2d');
  c.scale(SHARP, SHARP);
  c.fillStyle = paper; c.fillRect(0, 0, canvas.width, canvas.height);
  const write = (text, x, y, size, weight, fill, align = 'left') => { c.font = `${weight} ${size}px ${font}`; c.fillStyle = fill; c.textAlign = align; c.fillText(text, x, y) };
  write(title, EDGE, 42, 20, 700, ink); write(note, EDGE, 64, 14, 400, soft);
  c.drawImage(image, EDGE, HEAD, width, height);
  for (const t of svg.querySelectorAll('text')) write(t.textContent, EDGE + +t.getAttribute('x'), HEAD + +t.getAttribute('y'), 13, t.classList.contains('v') ? 700 : 400, t.classList.contains('v') ? ink : soft, t.getAttribute('text-anchor') === 'end' ? 'right' : 'left');
  const file = await new Promise(done => canvas.toBlob(done, 'image/png')), link = Object.assign(document.createElement('a'), {href: URL.createObjectURL(file), download: `${name}.png`});
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
