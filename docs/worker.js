importScripts('pattern.js', 'vision.js');
onmessage = ({ data: { img, corners, n } }) => {
  try {
    const boards = corners ? [{ corners }] : Vision.locate(img, n);
    for (const b of boards) b.cells = Vision.scan(img, b.corners, n);
    postMessage({ boards });
  } catch {
    postMessage({ error: true });
  }
};
