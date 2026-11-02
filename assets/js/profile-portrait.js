/* One photographic particle field. Colour always comes from the unchanged
   source image; the separate alpha matte only selects the foreground subject.
   This is an artistic 2.5D portrait, not a reconstructed anatomical head. */
import * as THREE from '../vendor/three/three.module.min.js';

async function loadImage(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

export async function createPortraitScene(host) {
  const mount = host.querySelector('.identity-canvas');
  const source = host.querySelector('.identity-photo-fallback');
  const maskURL = new URL(host.dataset.portraitMask, document.baseURI);
  const [image, mask] = await Promise.all([loadImage(source.currentSrc || source.src), loadImage(maskURL.href)]);
  if (image.naturalWidth !== mask.naturalWidth || image.naturalHeight !== mask.naturalHeight) {
    throw new Error('Portrait and subject matte must have matching dimensions.');
  }
  host.classList.add('has-portrait-mask');

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = window.matchMedia('(pointer: coarse)');
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 8;
  const constrained = cores <= 4 || memory <= 4;
  const canvas = document.createElement('canvas');
  const options = { alpha: true, antialias: false, powerPreference: 'low-power' };
  const context = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
  if (!context) throw new Error('WebGL is unavailable; keeping the original portrait.');
  const renderer = new THREE.WebGLRenderer({ canvas, context, ...options });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, constrained ? 1.25 : 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  // Orthographic framing keeps the original image proportions exact in front.
  // Depth becomes visible through a deliberately small change of viewing angle.
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 12);
  camera.position.z = 5;
  const aspect = image.naturalWidth / image.naturalHeight;
  const cover = host.dataset.portraitFit === 'cover';
  const imageHeight = 2, imageWidth = imageHeight * aspect;
  const sampleCanvas = document.createElement('canvas');
  const maskCanvas = document.createElement('canvas');
  const sampleContext = sampleCanvas.getContext('2d', { willReadFrequently: true });
  const maskContext = maskCanvas.getContext('2d', { willReadFrequently: true });
  if (!sampleContext || !maskContext) {
    renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    throw new Error('Image sampling is unavailable; keeping the original portrait.');
  }
  const pointer = new THREE.Vector2();
  const pointerTarget = new THREE.Vector2();
  const colour = new THREE.Color();
  const uniforms = {
    uTime: { value: 0 },
    uPointPixels: { value: 2 },
    uPointer: { value: pointer },
    uInteraction: { value: 0 },
    uRadius: { value: .25 },
    uPhotographicBase: { value: cover ? 1 : 0 },
    uMotion: { value: reduced.matches ? 0 : 1 }
  };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, vertexColors: true,
    vertexShader: `
      attribute vec2 aData;
      uniform float uTime;
      uniform float uPointPixels;
      uniform vec2 uPointer;
      uniform float uInteraction;
      uniform float uRadius;
      uniform float uPhotographicBase;
      uniform float uMotion;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float face = aData.x;
        vec3 p = position;
        // Idle motion stays in Z. The frontal facial features never wander.
        float quiet = mix(1.0, .12, face);
        p.z += (sin(position.x * 2.0 + uTime * .32) + cos(position.y * 1.7 - uTime * .23)) * .0025 * quiet * uMotion;
        vec2 delta = position.xy - uPointer;
        float distanceToPointer = length(delta);
        float field = exp(-2.0 * distanceToPointer * distanceToPointer / (uRadius * uRadius));
        float influence = field * uInteraction * mix(1.0, .14, face) * uMotion;
        vec2 direction = delta / max(distanceToPointer, .001);
        p.xy += direction * .035 * influence;
        p.z += .022 * influence;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uPointPixels;
        vColor = color;
        // The framed variant has the full-resolution photo underneath. Blend
        // facial particles into it so small screens retain crisp eyes and skin
        // detail while the surrounding photographic field still has depth.
        vAlpha = aData.y * mix(1.0, .06, face * uPhotographicBase);
      }`,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float radius = length(gl_PointCoord - vec2(.5));
        if (radius > .5) discard;
        float coverage = 1.0 - smoothstep(.37, .5, radius);
        gl_FragColor = vec4(vColor, vAlpha * coverage);
        #include <colorspace_fragment>
      }`
  });
  let geometry = new THREE.BufferGeometry();
  const particles = new THREE.Points(geometry, material);
  particles.frustumCulled = false;
  scene.add(particles);

  let disposed = false, lost = false, requested = false, intersecting = false;
  let frame = 0, last = 0, lastPaint = 0, visibleTime = 0, resizeDirty = true;
  let width = 0, height = 0, columns = 0, pixelScale = 1;
  let hovering = false, touchPulse = 0, interaction = 0;
  let viewX = 0, viewY = 0, currentX = 0, currentY = 0;
  let pointsReady = false;

  function canRender() {
    return !disposed && !lost && requested && intersecting && !document.hidden;
  }
  function buildGeometry(nextColumns) {
    columns = nextColumns;
    const rows = Math.max(1, Math.round(columns / aspect));
    sampleCanvas.width = maskCanvas.width = columns;
    sampleCanvas.height = maskCanvas.height = rows;
    sampleContext.imageSmoothingEnabled = maskContext.imageSmoothingEnabled = true;
    sampleContext.imageSmoothingQuality = maskContext.imageSmoothingQuality = 'high';
    sampleContext.drawImage(image, 0, 0, columns, rows);
    maskContext.drawImage(mask, 0, 0, columns, rows);
    const rgba = sampleContext.getImageData(0, 0, columns, rows).data;
    const matte = maskContext.getImageData(0, 0, columns, rows).data;
    const capacity = columns * rows;
    const positions = new Float32Array(capacity * 3);
    const colours = new Float32Array(capacity * 3);
    const data = new Float32Array(capacity * 2);
    let count = 0;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const i = (y * columns + x) * 4;
        const alpha = rgba[i + 3] / 255 * (matte[i + 3] / 255);
        if (alpha < .035) continue;
        const u = (x + .5) / columns, v = (y + .5) / rows;
        const offset = count * 3;
        const px = (u - .5) * imageWidth, py = (.5 - v) * imageHeight;
        const face = Math.exp(-Math.pow((u - .5) / .18, 4) - Math.pow((v - .335) / .25, 4));
        // A soft photographic depth field, deliberately unrelated to head anatomy.
        const depth = (.018 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) +
          .011 * Math.sin(u * 3.1 + v * 2.0)) * (1 - face * .65);
        positions[offset] = px;
        positions[offset + 1] = py;
        positions[offset + 2] = depth;
        colour.setRGB(rgba[i] / 255, rgba[i + 1] / 255, rgba[i + 2] / 255).convertSRGBToLinear();
        colours[offset] = colour.r;
        colours[offset + 1] = colour.g;
        colours[offset + 2] = colour.b;
        data[count * 2] = face;
        data[count * 2 + 1] = alpha;
        count++;
      }
    }
    const replacement = new THREE.BufferGeometry();
    replacement.setAttribute('position', new THREE.BufferAttribute(positions.subarray(0, count * 3), 3));
    replacement.setAttribute('color', new THREE.BufferAttribute(colours.subarray(0, count * 3), 3));
    replacement.setAttribute('aData', new THREE.BufferAttribute(data.subarray(0, count * 2), 2));
    const previous = geometry;
    geometry = replacement;
    particles.geometry = geometry;
    previous.dispose();
    pointsReady = count > 0;
  }
  function resize() {
    resizeDirty = false;
    width = mount.clientWidth; height = mount.clientHeight;
    if (!width || !height) return;
    const insetX = cover ? 0 : width < 330 ? 12 : 20;
    const insetY = cover ? 0 : height < 230 ? 12 : 22;
    host.style.setProperty('--portrait-inset-x', insetX + 'px');
    host.style.setProperty('--portrait-inset-y', insetY + 'px');
    // Match the HTML photograph exactly, including its responsive framed crop.
    const fit = cover ? Math.max : Math.min;
    pixelScale = fit((width - insetX * 2) / imageWidth, (height - insetY * 2) / imageHeight);
    if (pixelScale <= 0) return;
    camera.left = -width / pixelScale / 2;
    camera.right = width / pixelScale / 2;
    camera.top = height / pixelScale / 2;
    camera.bottom = -height / pixelScale / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    const mobile = coarse.matches || window.innerWidth <= 640;
    const budget = constrained ? 58000 : mobile ? 70000 : cores >= 8 ? 180000 : 115000;
    const requestedColumns = Math.round(imageWidth * pixelScale * 1.18 / 24) * 24;
    const nextColumns = Math.max(120, Math.min(image.naturalWidth,
      Math.floor(Math.sqrt(budget * aspect)), requestedColumns));
    if (nextColumns !== columns) buildGeometry(nextColumns);
    // Slightly overlapping soft disks resolve a photo rather than a dotted stencil.
    uniforms.uPointPixels.value = Math.min(7, Math.max(1.4,
      imageWidth * pixelScale / columns * renderer.getPixelRatio() * 1.68));
    uniforms.uRadius.value = Math.max(34, Math.min(66, imageWidth * pixelScale * .18)) / pixelScale;
    hovering = false; touchPulse = 0;
  }
  function paint() {
    if (resizeDirty) resize();
    if (!width || !height || !pointsReady) return;
    uniforms.uTime.value = reduced.matches ? 0 : visibleTime;
    uniforms.uInteraction.value = reduced.matches ? 0 : interaction;
    uniforms.uMotion.value = reduced.matches ? 0 : 1;
    particles.rotation.set(reduced.matches ? 0 : -currentY * .012,
      reduced.matches ? 0 : currentX * .018, 0);
    renderer.render(scene, camera);
    // Keep the original visible until an actual frame has rendered.
    host.classList.add('has-portrait3d');
  }
  function cancelFrame() { cancelAnimationFrame(frame); frame = 0; }
  function queue() {
    if (!canRender() || frame) return;
    last = performance.now();
    lastPaint = 0;
    frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    if (!canRender()) return;
    if (reduced.matches) { paint(); return; }
    const delta = Math.min(50, Math.max(0, now - last));
    last = now;
    const seconds = delta / 1000;
    visibleTime += seconds;
    const ease = 1 - Math.exp(-delta / 140);
    touchPulse = Math.max(0, touchPulse - seconds);
    interaction += ((hovering || touchPulse > 0 ? 1 : 0) - interaction) * ease;
    pointer.lerp(pointerTarget, ease);
    currentX += (viewX - currentX) * ease;
    currentY += (viewY - currentY) * ease;
    const interval = constrained || coarse.matches ? 1000 / 30 : 1000 / 45;
    if (resizeDirty || now - lastPaint >= interval) { paint(); lastPaint = now; }
    frame = requestAnimationFrame(tick);
  }
  function start() {
    if (disposed || lost) return;
    requested = true;
    resizeDirty = true;
    const rect = host.getBoundingClientRect();
    intersecting = rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight &&
      rect.right > 0 && rect.left < window.innerWidth;
    queue();
  }
  function stop() { requested = false; cancelFrame(); hovering = false; touchPulse = 0; }
  function positionPointer(clientX, clientY) {
    const rect = mount.getBoundingClientRect();
    if (!rect.width || !rect.height || !width || !height) return false;
    const x = (clientX - rect.left) / rect.width, y = (clientY - rect.top) / rect.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return false;
    pointerTarget.set((x - .5) * width / pixelScale, (.5 - y) * height / pixelScale);
    return true;
  }
  function onPointerMove(event) {
    if (reduced.matches || event.pointerType === 'touch' || event.buttons || !requested) return;
    hovering = positionPointer(event.clientX, event.clientY);
  }
  function onPointerLeave() { hovering = false; }
  function onVisibility() { if (document.hidden) cancelFrame(); else queue(); }
  function onReducedMotion() {
    interaction = 0;
    viewX = viewY = currentX = currentY = 0;
    cancelFrame(); queue();
  }
  function onContextLost(event) {
    event.preventDefault(); lost = true; cancelFrame();
    host.classList.remove('has-portrait3d');
    host.dispatchEvent(new CustomEvent('portrait:unavailable', { bubbles: true }));
  }
  const resizeObserver = new ResizeObserver(function () { resizeDirty = true; queue(); });
  resizeObserver.observe(mount);
  const intersectionObserver = new IntersectionObserver(function (entries) {
    intersecting = entries[entries.length - 1].isIntersecting;
    if (intersecting) queue(); else cancelFrame();
  });
  intersectionObserver.observe(host);
  host.addEventListener('pointermove', onPointerMove, { passive: true });
  host.addEventListener('pointerleave', onPointerLeave);
  document.addEventListener('visibilitychange', onVisibility);
  reduced.addEventListener('change', onReducedMotion);
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);

  function dispose() {
    if (disposed) return;
    stop(); disposed = true;
    resizeObserver.disconnect(); intersectionObserver.disconnect();
    host.removeEventListener('pointermove', onPointerMove);
    host.removeEventListener('pointerleave', onPointerLeave);
    document.removeEventListener('visibilitychange', onVisibility);
    reduced.removeEventListener('change', onReducedMotion);
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
    geometry.dispose(); material.dispose(); renderer.dispose();
    renderer.forceContextLoss(); renderer.domElement.remove();
    sampleCanvas.width = sampleCanvas.height = maskCanvas.width = maskCanvas.height = 0;
    host.classList.remove('has-portrait3d');
  }
  return {
    start, stop, dispose,
    setPointer(x, y) {
      if (disposed || reduced.matches) return;
      viewX = Math.max(-1, Math.min(1, x));
      viewY = Math.max(-1, Math.min(1, y));
    },
    pulseAt(x, y) {
      if (!requested || reduced.matches || !positionPointer(x, y)) return;
      pointer.copy(pointerTarget); touchPulse = .45; queue();
    }
  };
}
