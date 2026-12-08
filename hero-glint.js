(() => {
  const canvas = document.querySelector(".hero-glint");
  const hero = canvas?.closest(".hero");
  const artwork = hero?.querySelector("img.hero-art");
  if (!artwork || !("IntersectionObserver" in window)) return;

  const context = canvas.getContext("2d");
  if (!context) return;

  const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
  const narrow = window.matchMedia("(max-width: 640px)");
  const sourceSize = 1200;
  const size = narrow.matches ? 352 : canvas.width;
  canvas.width = canvas.height = size;
  const scale = size / sourceSize;
  const clamp = (value) => Math.max(0, Math.min(1, value));

  // Positions are measured in the existing artwork's 1200 px coordinate space.
  function measureThread(points) {
    let length = 0;
    return points.slice(1).map(([x, y], i) => {
      const [startX, startY] = points[i];
      const dx = x - startX;
      const dy = y - startY;
      const start = length;
      length += Math.hypot(dx, dy);
      return { startX, startY, dx, dy, start, end: length };
    });
  }

  const upperThread = measureThread([
    [875, 259], [915, 286], [950, 321], [993, 369], [1032, 414],
    [1064, 470], [1080, 521], [1065, 580], [1043, 613], [1000, 653],
    [946, 691], [900, 715], [836, 737], [775, 753], [713, 770],
  ]);
  const lowerThread = measureThread([
    [1019, 798], [967, 836], [900, 867], [821, 899], [770, 918],
    [695, 941], [626, 970], [550, 992], [488, 1001], [420, 1002],
  ]);
  const narrowThread = measureThread([[866, 252], [890, 267], [912, 284], [941, 310]]);
  let matte;
  let visible = false;
  let listening = false;
  let frame = 0;

  function extractMatte() {
    const layer = document.createElement("canvas");
    layer.width = layer.height = size;
    const buffer = layer.getContext("2d");
    if (!buffer) return null;
    buffer.drawImage(artwork, 0, 0, size, size);
    const pixels = buffer.getImageData(0, 0, size, size);
    const data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const red = data[i];
      const green = data[i + 1];
      const blue = data[i + 2];
      // Use the source's red chroma and alpha so light stays in the woven threads.
      const warmth = clamp(Math.min((red - blue + 45) / 55, (red - green - 17) / 28));
      data[i + 3] *= warmth;
    }
    buffer.putImageData(pixels, 0, 0);
    return layer;
  }

  function glint(thread, progress, strength) {
    if (progress <= 0 || progress >= 1) return;
    const distance = thread.at(-1).end * progress;
    const segment = thread.find(({ end }) => distance <= end);
    const t = (distance - segment.start) / (segment.end - segment.start);
    const x = segment.startX + segment.dx * t;
    const y = segment.startY + segment.dy * t;
    const alpha = Math.min(progress * 7, (1 - progress) * 7, 1) * strength;

    context.save();
    context.setTransform(scale, 0, 0, scale, x * scale, y * scale);
    context.rotate(Math.atan2(segment.dy, segment.dx));
    context.scale(1, 0.56);
    const light = context.createRadialGradient(0, 0, 0, 0, 0, 86);
    light.addColorStop(0, `rgba(255, 219, 194, ${alpha})`);
    light.addColorStop(0.43, `rgba(250, 183, 168, ${alpha * 0.55})`);
    light.addColorStop(1, "rgba(250, 183, 168, 0)");
    context.fillStyle = light;
    context.fillRect(-86, -86, 172, 172);
    context.restore();
  }

  function draw() {
    frame = 0;
    const bounds = hero.getBoundingClientRect();
    const start = Math.max(0, bounds.top + scrollY - Math.min(120, innerHeight * 0.15));
    const progress = (scrollY - start) / Math.min(470, bounds.height * 0.74);
    if (progress <= 0 || progress >= 1 || !artwork.complete || !artwork.naturalWidth) {
      canvas.hidden = true;
      return;
    }
    if (!matte) {
      try {
        matte = extractMatte();
      } catch {
        visible = false;
        syncListening();
        return;
      }
      if (!matte) return;
    }

    context.clearRect(0, 0, size, size);
    if (narrow.matches) glint(narrowThread, (progress - 0.04) / 0.91, 0.92);
    else glint(upperThread, (progress - 0.04) / 0.72, 0.78);
    glint(lowerThread, (progress - 0.28) / 0.69, 0.42);
    context.globalCompositeOperation = "destination-in";
    context.drawImage(matte, 0, 0);
    context.globalCompositeOperation = "source-over";
    canvas.hidden = false;
  }

  function schedule() {
    if (listening && !frame) frame = requestAnimationFrame(draw);
  }

  function syncListening() {
    const active = visible && motion.matches && !document.hidden;
    if (active === listening) return;
    listening = active;
    if (active) {
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule, { passive: true });
      schedule();
    } else {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
      frame = 0;
      canvas.hidden = true;
    }
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncListening();
  }).observe(hero);
  motion.addEventListener("change", syncListening);
  document.addEventListener("visibilitychange", syncListening);
  artwork.addEventListener("load", schedule);
})();
