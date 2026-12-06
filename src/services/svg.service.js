// Icons live as separate files in assets/icons, one per icon: the bundle keeps
// only their URLs, and the browser fetches (and caches) just the icons on screen.
// `?no-inline` stops Vite from inlining the small files back into the JS as base64.
const iconUrls = import.meta.glob('../assets/icons/*.svg', {
  eager: true,
  query: '?no-inline',
  import: 'default',
})

// { closeIcon: '/assets/closeIcon-<hash>.svg', ... }
export const svgService = Object.fromEntries(
  Object.entries(iconUrls).map(([path, url]) => [path.match(/([^/]+)\.svg$/)[1], url])
)
