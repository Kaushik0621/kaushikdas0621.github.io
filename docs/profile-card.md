# Personal portrait card

The hero photo opens a compact, centered card against a blurred backdrop.
An arched photograph sits in a softly tinted panel, with an offset copper
outline, fine framing, a subtle shadow and location caption. The original
photographic background is retained so the portrait has a deliberate setting
instead of a floating cutout. Contact actions and QR choices share the other
half. Phones stack the two panels with natural vertical scrolling and a sticky
close control. The card and its HTML text stay flat; there are no city tabs,
biography quotation, scatter controls or drag-to-rotate gesture.

## Personal content

The Facebook biography quotation was removed at the owner's request. No
replacement personal statement or inferred interests are shown. Facebook
and Instagram remain ordinary profile links without embedded tracking widgets.

## Portrait

`assets/js/profile.js` owns the native dialog, contact choices and portrait
lifecycle. `profile-portrait.js` lazily loads the existing local Three.js
renderer. The original 1254 × 1254 `assets/img/avatar.png` is unchanged; a
separate `portrait-mask.png` keeps its face, skin, clothing and RGB colours
intact. The mask was made with Apple Vision, without colour thresholds; run
`swift scripts/prepare-portrait-mask.swift` to regenerate only the matte on
macOS 14 or later.

One photographic Points field gives restrained artistic depth over the
original photograph. The renderer's cover framing matches the HTML image and
its subject matte, preserving proportions through responsive resizing. Facial
particles blend into the full-resolution base photo to keep eyes and skin
detail crisp at small sizes. Only
the portrait and its soft light respond to pointer movement; text stays HTML
and flat. Touch taps give a brief local response without intercepting vertical
scrolling. It is a 2.5D photograph, not an anatomical reconstruction.
Density follows rendered size and device capability, with DPR capped at 1.5
or 1.25 on constrained devices. Rendering pauses off-screen or when the tab
is hidden, and GPU resources/listeners/observers are disposed on close.
Reduced motion paints a stable frame. A WebGL failure retains the original
static photograph and all personal/contact content.

## Contact and QR

WhatsApp and LinkedIn are direct actions, immediately visible without a flip
or navigation step. The QR picker has those two choices; LinkedIn is the
default each time the card opens. QR, destination, copy/share payload and
PNG download follow the selected platform. Instagram, Facebook, GitHub, X
and email remain secondary direct links. Native focus trapping, Escape,
sticky close control and focus restoration are retained. Clicking outside the
card also closes it; a drag that starts on the card does not dismiss it.

QR assets are local, have error correction Q and four-module white quiet
zones. Previously prepared Instagram, GitHub and X QR assets are retained,
while the card prioritises LinkedIn and WhatsApp.

Original GitHub assets:

- `assets/img/profile/github-qr.svg`: generated offline with Python qrcode
  8.2 using `SvgPathFillImage`, border 4. The tool was installed in a temporary
  directory; there is no new runtime dependency.
- `assets/img/profile/github-qr.png`: generated offline with macOS Core Image
  `CIQRCodeGenerator`, correction Q, integer scaling and added white margin.

The other eight assets (`linkedin-qr`, `instagram-qr`, `x-qr`, `whatsapp-qr`,
each SVG and PNG)
are generated offline with `scripts/prepare-social-qr.py`, using Python qrcode
8.2 for the matrix and standard-library SVG/PNG encoding. There is no added
browser dependency or remote QR service. Existing GitHub assets are unchanged.

All five PNG assets and browser screenshots of all five SVGs were decoded
with Apple Vision and matched to their exact destinations. The selected
LinkedIn QR also decoded at the normal phone viewing size. None uses tracking
redirects or an external image service.
The WhatsApp download, desktop screenshot and phone screenshot each decoded
to `https://wa.me/kaushikdas0621`. Its public landing page returned HTTP 200
and redirected using `username=kaushikdas0621&type=username`, without a phone
parameter. This verifies the username route, not recipient account activation.

The browser's native share action is visitor initiated. Unsupported devices
copy the same URL instead. Clipboard failure selects the visible address and
explains how to copy it; cancellation of a share sheet is left alone.

## WhatsApp contact

The owner supplied `@kaushikdas0621` for contact without publishing a phone
number. The connection uses `https://wa.me/kaushikdas0621`, following the
[official username-link format](https://faq.whatsapp.com/1561101675623754/?cms_platform=web&helpref=faq_content).
Selecting WhatsApp updates its QR, address, copy/share payload and PNG download
together. No phone number is included in the page or QR. LinkedIn stays the
default. Direct contact and the QR picker share the same surface; secondary
profiles are plain links. Username activation and recipient resolution are managed
by WhatsApp; no conversation is sent by the website or verification tools.

## Card verification

Actual Chromium WebGL and touch emulation covered 320–2560px, all three
palettes and short landscape views. The card centers at its content height;
the framed face is clear and the text remains flat while the portrait
responds. There is no horizontal overflow. Direct contacts, default reset,
QR selection, copy/share, PNG download, focus trapping, Escape, close and GPU
disposal passed. Reduced motion produced pixel-identical portrait captures;
forcing WebGL unavailable retained the original photo and contact actions.
The compact LinkedIn and WhatsApp QR screenshots decoded correctly on desktop,
and the displayed WhatsApp QR decoded at the phone size. No console errors
occurred. The original portrait SHA-256 is unchanged.
