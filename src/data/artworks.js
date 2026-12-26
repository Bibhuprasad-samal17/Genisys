// Artworks are served from /public/artworks and listed in artworks-manifest.json.
import manifest from './artworks-manifest.json';

export const ARTWORKS = manifest.map(({ filename, width, height }) => ({
  url: `/artworks/${filename}`,
  width,
  height,
}));
