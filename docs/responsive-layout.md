# Responsive portfolio layout

`assets/css/editorial.css` owns page composition and is loaded after the
shared colour, animation and viewer styles. The introduction spans the page;
work reads as an open timeline; projects use a featured case followed by
fluid columns. Facts and technology labels are inline rather than panels.

The reading frame is deliberately more compact at normal browser zoom. Its
1600px maximum width and section spacing are scoped to `.layout`; the masthead
keeps its existing 1920px frame, type, height and navigation spacing. Desktop
section headings cap at 42px, the featured project title at 36px, and reading
copy uses 14px. Hero type, portrait, card spacing and timeline rows follow the
same smaller proportions. Narrow-screen copy stays readable and touch controls
retain their usable sizes. This uses responsive dimensions, without CSS zoom
or a transform on the page, so browser zoom remains available to visitors.

Hackathons use three compact entries from 1200px, two columns on smaller tablets, and one column at 760px and below. Event names are the main headings; project names are secondary. Clicking or tapping “View project” opens a native dialog with project details, original photos, prototype images, labelled thumbnails and source links. Hover does not open it. The gallery takes no space in the reading grid and does not overlap other sections as floating scraps. Phones present the introduction, gallery and longer context in that order. Escape, the close button or the backdrop dismisses it and restores focus. Reduced motion removes transitions; source links remain usable without JavaScript.

Selected work and hackathon entries animate within the page's existing rules.
A single 1px accent line draws across the top divider, followed by a slightly
delayed underline on the primary link; other links underline on direct hover
or keyboard focus. Reversing hover reverses the same transition without a new
entrance animation. The surfaces, text, logos and arrows stay still, with no
background glow, shadows or pointer tracking. These entries also use a simple
opacity reveal on scroll, without blur or vertical movement. Photos remain
click-to-open; touch keeps its single-tap controls, and reduced motion removes
transitions. The stylesheet and motion script URLs have a version suffix so a
normal reload fetches the new treatment instead of a cached older effect.

The hero photo opens a compact centered portrait card against a blurred
backdrop. Its arched photograph, copper outline and tinted portrait panel
frame the original image and background. The portrait retains restrained
local depth and pointer response; text and controls stay flat. Phones stack
the panels and scroll vertically with a sticky close control. There is no
rotating card, reverse face, city navigation or scatter control. No Facebook
biography quotation or inferred hobbies are shown.

WhatsApp and LinkedIn are direct links. A compact QR area offers the same two
connections with a consistent destination, copy/share payload and PNG download.
LinkedIn is selected each time the card opens. Instagram, Facebook, GitHub,
X and email are ordinary secondary links. No phone number or external QR
service is used. The native dialog keeps focus inside, supports Escape and a
sticky close button, and restores focus to the hero photo. Phones stack the
portrait and connections with natural vertical scrolling; all tested widths
fit horizontally. WebGL failure leaves the original photograph and every
contact action usable. Reduced motion retains the same content without
continuous portrait movement or the small entrance transition.

The page overflow had two sources: 330px grid minima on narrow screens, and
oversized globe / decorative layers contributing to document scroll width.
Reading grids now use `minmax(0, 1fr)`. The hero clips its decoration locally;
the journey clips horizontal overflow and feathers its vertical bounds with
a mask, preserving the globe and its locator during the section entrance.
The globe accepts pointer input only while the journey is visible; its
transparent canvas cannot intercept the hero portrait's click target.
The viewport also uses `overflow-x: clip` as a guard. Browser checks disable
that guard to verify the actual layout still fits.

- Above 1100px, navigation is a horizontal masthead. Compact layouts use a
  vertical disclosure menu with Escape, outside-click and link-close support.
- At 1024px and above, the globe has a fluid lane beside the timeline. Globe
  placement stays in a CSS-defined frame, including the first role entering
  before its sticky parent has pinned. Hover and scroll change its camera
  orientation, never its position. The city scene also has one viewport-based
  position; its lane reads the resolved margin rather than parsing a CSS clamp.
  The skyline starts below the focal marker with a responsive 22–48px gap,
  while short viewports scale the artwork to retain its label and chat clearance.
- Below 1024px, the same globe remains visible as a quieter, cropped background,
  without reserving a content lane or intercepting scrolling. Each role keeps
  its location label, animated landmark and skyline; only the currently read
  role runs its scene. The redundant flat mini-map is hidden once the globe is
  ready, and remains available if WebGL cannot start.
- Small screens stack reading columns and allow long labels and addresses
  to wrap. The existing certificate and chat viewers remain available.
- Reading surfaces reveal with vertical movement. The globe and portrait
  retain their depth, and reduced-motion preferences are respected.

City scenes in `assets/js/city-scenes.js` use one SVG and one shared horizon
for the skyline, animated landmark, river and transport. The floating scene
overlaps outgoing and incoming layers during city changes, retaining the
current scene when successive roles share a city. Globe entrance and exit
opacity follow section visibility continuously, independent of row reveals.
The renderer and coastline data are pinned local assets in `assets/vendor/`.
The SVG atlas remains visible until a complete globe has painted, so a failed
dependency does not replace the fallback map with an empty canvas.

Validation covers every section at 20 widths from 320px to 2560px, with the
viewport guard disabled; menu interactions; expanded roles; keyboard-opened
certificates; chat; all three palettes; and skyline clearance from the
masthead, viewport edges and chat launcher.
