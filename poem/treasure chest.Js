// ===============================================================
// TREASURE CHEST - sits on the sand (left side), never on the lyrics
// box and never on the seaweed. Every press pops ONE photo out of the
// chest. The photo flies in an arc, lands on the sand, stays 3 seconds
// and fades away. Press as fast as you like: every press = a new photo,
// there is no limit. The animation is done with JavaScript and the
// script adds its own CSS (nothing to paste into style.css).
//
// HOW TO USE: either add this line at the bottom of your HTML, right
// before </body>:      <script src="chest.js"></script>
// or paste ALL of this code between <script> and </script> there.
// ===============================================================
(function () {

  // ---------- settings you can change ----------
  const PHOTO = "catfish.jpg";   // your photo (same folder as the HTML)
  const PHOTO_SIZE = 90;                // size of each photo in pixels
  const REMAIN_TIME = 3000;             // how long a photo stays after it lands (milliseconds)
  const POP_HEIGHT = 200;               // how high a photo can fly (pixels)
  const SPARKLES = 6;                   // golden stars per press
  const LID_ANGLE = -115;               // how far the lid opens (degrees)
  const CHEST_LEFT = 28;                // where the chest likes to be: % of the screen width from the left
  const CHEST_BOTTOM = 4.5;             // height above the bottom: % of the screen height (sand is 16)
  const AVOID = [".karaoke-player"];    // the chest never sits on these parts of the page (the lyrics box)
  const GAP = 14;                       // free space kept around the lyrics box (pixels)
  const SEAWEED_LEFT_END = 111;         // the left seaweed ends this far from 3vw (pixels, with sway + space)
  const SEAWEED_RIGHT_START = 117;      // the right seaweed starts this far before 97vw (pixels)

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (window.__treasureChest) return;   // never build two chests
  window.__treasureChest = true;

  // remove older chests from previous versions, if they are still in the HTML
  document.querySelectorAll(".chest-wrap, .tc-wrap").forEach((e) => e.remove());

  // ---------- the look of the chest ----------
  const css = `
    .tc-wrap { position: fixed; left: 28%; bottom: 4.5%; width: 130px; height: 104px; z-index: 50; }
    .tc-chest { position: absolute; top: 0; right: 0; bottom: 0; left: 0; padding: 0; border: 0;
                background: none; perspective: 500px; -webkit-tap-highlight-color: transparent; }
    .tc-chest:focus-visible { outline: 3px solid #7ff0ff; outline-offset: 6px; border-radius: 12px; }
    .tc-shadow { position: absolute; left: -4%; right: -4%; bottom: -8px; height: 16px; z-index: 0;
                 border-radius: 50%; background: rgba(60, 40, 10, .45); filter: blur(4px); }
    .tc-base { position: absolute; left: 2%; right: 2%; bottom: 0; height: 60%; z-index: 1;
               border: 3px solid #4a2a0e; border-radius: 4px 4px 12px 12px;
               background: linear-gradient(90deg, transparent 12%, #f4c542 12% 22%, transparent 22% 78%, #f4c542 78% 88%, transparent 88%),
                           linear-gradient(#8a4f1f, #5e3412);
               box-shadow: inset 0 -8px 12px rgba(0,0,0,.35); }
    .tc-glow { position: absolute; left: 8%; right: 8%; top: 34%; height: 22%; z-index: 2; border-radius: 50%;
               background: radial-gradient(ellipse, #fff7c2 0%, #ffd166 45%, transparent 72%);
               filter: blur(3px); opacity: 0; pointer-events: none; }
    .tc-lock { position: absolute; left: 50%; top: 46%; width: 18px; height: 22px; z-index: 2;
               transform: translateX(-50%); border: 2px solid #7a5a00; border-radius: 4px;
               background: linear-gradient(#ffe08a, #e0a82e); }
    .tc-lid { position: absolute; left: 0; right: 0; top: 0; height: 46%; z-index: 3;
              border: 3px solid #4a2a0e; border-radius: 60px 60px 4px 4px / 34px 34px 4px 4px;
              background: linear-gradient(90deg, transparent 12%, #f4c542 12% 22%, transparent 22% 78%, #f4c542 78% 88%, transparent 88%),
                          linear-gradient(#b8722f, #8a4f1f);
              transform-origin: 50% 100%; box-shadow: inset 0 6px 8px rgba(255,255,255,.18); }
    .tc-photo { position: absolute; left: 50%; top: 28%; z-index: 4; object-fit: cover;
                border: 3px solid #fdf6ec; border-radius: 10px; background: #03162e;
                box-shadow: 0 6px 16px rgba(3,22,46,.6), 0 0 18px rgba(255,209,102,.7);
                pointer-events: none; opacity: 0; }
    .tc-spark { position: absolute; left: 50%; top: 30%; z-index: 5; pointer-events: none; background: #ffe08a;
                clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%);
                filter: drop-shadow(0 0 4px #ffd166); }
    @media (max-width: 480px) { .tc-wrap { width: 100px; height: 80px; } }
  `;

  // a little gold coin, shown only if your photo file cannot be found
  const COIN = "data:image/svg+xml;utf8," + encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>" +
    "<circle cx='32' cy='32' r='28' fill='#ffd166' stroke='#b8860b' stroke-width='4'/>" +
    "<circle cx='32' cy='32' r='17' fill='none' stroke='#b8860b' stroke-width='3'/></svg>");

  function rand(min, max) { return min + Math.random() * (max - min); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function build() {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);

    function part(parent, className, tag) {
      const el = document.createElement(tag || "span");
      el.className = className;
      parent.appendChild(el);
      return el;
    }

    const wrap = part(document.body, "tc-wrap", "div");
    part(wrap, "tc-shadow");
    const chest = part(wrap, "tc-chest", "button");
    chest.type = "button";
    chest.setAttribute("aria-label", "Open the treasure chest");
    part(chest, "tc-base");
    const glow = part(chest, "tc-glow");
    part(chest, "tc-lock");
    const lid = part(chest, "tc-lid");

    const size = window.innerWidth < 480 ? PHOTO_SIZE * 0.8 : PHOTO_SIZE;
    const MOUTH = 0.28;                 // the opening of the chest: 28% from its top

    // ---------- where the chest stands ----------
    let scale = 1;                                       // the chest shrinks a little if the screen is crowded

    function boxes() {
      const list = [];
      AVOID.forEach((sel) => {
        document.querySelectorAll(sel).forEach((el) => list.push(el.getBoundingClientRect()));
      });
      return list;
    }

    function overlaps(a, b) {
      return a.right > b.left - GAP && a.left < b.right + GAP &&
             a.bottom > b.top - GAP && a.top < b.bottom + GAP;
    }

    // the free band on the sand between the two seaweed patches
    function band() {
      const W = window.innerWidth;
      const minX = W * 0.03 + SEAWEED_LEFT_END;
      const maxRight = Math.max(W * 0.97 - SEAWEED_RIGHT_START, minX + 60);
      return { minX: minX, maxRight: maxRight };
    }

    function put(x, s, bottomPx) {
      scale = s;
      wrap.style.transformOrigin = "bottom left";
      wrap.style.transform = s === 1 ? "" : "scale(" + s.toFixed(3) + ")";
      wrap.style.left = x + "px";
      wrap.style.bottom = bottomPx + "px";
    }

    function isFree(avoid) {
      const r = wrap.getBoundingClientRect();
      return !avoid.some((box) => overlaps(r, box));
    }

    function place() {
      const W = window.innerWidth, H = window.innerHeight;
      const baseW = wrap.offsetWidth, baseH = wrap.offsetHeight;
      const bd = band();
      const bottom = H * CHEST_BOTTOM / 100;
      const avoid = boxes();

      // 1) the place you asked for
      const wanted = clamp(W * CHEST_LEFT / 100, bd.minX, Math.max(bd.minX, bd.maxRight - baseW));
      put(wanted, 1, bottom);
      if (isFree(avoid)) return;

      // 2) next to the lyrics box, full size
      for (const box of avoid) {
        const spots = [box.left - baseW - GAP, box.right + GAP];
        for (const x of spots) {
          if (x >= bd.minX && x + baseW <= bd.maxRight) {
            put(x, 1, bottom);
            if (isFree(avoid)) return;
          }
        }
      }

      // 3) next to the lyrics box, a bit smaller (not smaller than 55%)
      for (const box of avoid) {
        const roomLeft = box.left - GAP - bd.minX;
        if (roomLeft >= baseW * 0.55) {
          put(bd.minX, Math.min(1, roomLeft / baseW), bottom);
          if (isFree(avoid)) return;
        }
        const roomRight = bd.maxRight - (box.right + GAP);
        if (roomRight >= baseW * 0.55) {
          put(box.right + GAP, Math.min(1, roomRight / baseW), bottom);
          if (isFree(avoid)) return;
        }
      }

      // 4) no room at the sides: squeeze it into the strip under the box
      const lowest = Math.max.apply(null, avoid.map((box) => box.bottom)) + GAP;
      const s = clamp((H - 6 - lowest) / baseH, 0.5, 1);
      put(wanted, s, 6);
    }

    let placing = false;
    function schedulePlace() {
      if (placing) return;
      placing = true;
      requestAnimationFrame(() => { placing = false; place(); });
    }
    place();
    window.addEventListener("resize", schedulePlace);
    window.addEventListener("scroll", schedulePlace, { passive: true });
    window.addEventListener("load", place);

    // ---------- lid ----------
    let isOpen = false;
    let closeTimer = null;

    function settle(el, keyframes, options, finalStyle) {
      if (el._anim) el._anim.cancel();
      const a = el.animate(keyframes, Object.assign({ fill: "forwards" }, options));
      el._anim = a;
      a.finished.then(() => {
        Object.assign(el.style, finalStyle);
        a.cancel();
        if (el._anim === a) el._anim = null;
      }, () => {});
    }

    function openLid() {
      isOpen = true;
      settle(lid, [{ transform: "rotateX(0deg)" }, { transform: `rotateX(${LID_ANGLE}deg)` }],
        { duration: 420, easing: "cubic-bezier(.2,1.6,.4,1)" }, { transform: `rotateX(${LID_ANGLE}deg)` });
      settle(glow, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 }, { opacity: "1" });
    }

    function closeLid() {
      isOpen = false;
      settle(lid, [{ transform: `rotateX(${LID_ANGLE}deg)` }, { transform: "rotateX(0deg)" }],
        { duration: 350, easing: "ease-in" }, { transform: "rotateX(0deg)" });
      settle(glow, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }, { opacity: "0" });
    }

    // ---------- golden stars ----------
    function sparkle() {
      for (let i = 0; i < SPARKLES; i++) {
        const s = part(wrap, "tc-spark");
        const sz = rand(7, 13);
        s.style.width = sz + "px";
        s.style.height = sz + "px";
        const angle = (Math.PI * 2 * i) / SPARKLES + rand(0, 0.5);
        const dist = rand(40, 90);
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist - 50;
        const a = s.animate([
          { transform: "translate(-50%, -50%) scale(0.2) rotate(0deg)", opacity: 1 },
          { transform: `translate(calc(-50% + ${dx * 0.7}px), calc(-50% + ${dy * 0.7}px)) scale(1) rotate(180deg)`, opacity: 1, offset: 0.55 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 30}px)) scale(0.2) rotate(360deg)`, opacity: 0 }
        ], { duration: rand(700, 1100), easing: "cubic-bezier(.2,.7,.3,1)" });
        a.finished.then(() => s.remove(), () => s.remove());
      }
    }

    // ---------- one photo: pops out, lands on the sand, stays, fades ----------
    function popPhoto() {
      const rect = wrap.getBoundingClientRect();
      const s = scale;
      const sz = size * s;                              // the photo's size on the screen
      const ch = rect.height;
      const cx = rect.left + rect.width / 2;           // middle of the chest
      const bd = band();

      // where it lands: on the sand, left or right of the chest, never on the seaweed
      // and never on the lyrics box (if the chest stands next to the box, the photos stay on the free side)
      const mouthY = rect.top + MOUTH * ch;
      let ranges = [[bd.minX + sz / 2, bd.maxRight - sz / 2]];
      boxes().forEach((box) => {
        const level = (mouthY - sz / 2) < box.bottom + GAP && (mouthY + sz / 2 + 6 * s) > box.top - GAP;
        if (!level) return;                              // the photo flies below or above the box: no problem
        const f0 = box.left - GAP - sz / 2, f1 = box.right + GAP + sz / 2;
        const next = [];
        ranges.forEach((r) => {
          if (f1 <= r[0] || f0 >= r[1]) next.push(r);
          else { if (r[0] < f0) next.push([r[0], f0]); if (f1 < r[1]) next.push([f1, r[1]]); }
        });
        ranges = next;
      });
      if (!ranges.length) ranges = [[cx, cx]];
      const away = (r) => (cx < r[0] ? r[0] - cx : cx > r[1] ? cx - r[1] : 0);
      const nearest = ranges.reduce((p, c) => (away(c) < away(p) ? c : p));
      const side = Math.random() < 0.5 ? -1 : 1;
      const wanted = cx + side * (rect.width / 2 + sz / 2 - 4 + rand(0, 140));
      const landX = clamp(wanted, nearest[0], nearest[1]);
      const dx = landX - cx;
      const dyRest = (ch + 6 * s - sz / 2) - MOUTH * ch;  // down to the sand level

      // how high it may fly: on the screen, and below the lyrics box if it passes under it
      const x1 = Math.min(cx, landX) - sz / 2, x2 = Math.max(cx, landX) + sz / 2;
      let ceiling = 8;
      boxes().forEach((box) => {
        if (x2 > box.left - GAP && x1 < box.right + GAP) ceiling = Math.max(ceiling, box.bottom + GAP);
      });
      const maxHeight = mouthY - sz / 2 - ceiling;
      const height = Math.max(12, Math.min(rand(POP_HEIGHT * 0.65, POP_HEIGHT) * s, maxHeight));
      const restRot = rand(-14, 14);
      const k = 1 / s;                                  // screen pixels -> pixels inside the chest

      const img = document.createElement("img");
      img.className = "tc-photo";
      img.alt = "";
      img.style.width = size + "px";
      img.style.height = size + "px";
      img.style.marginLeft = -size / 2 + "px";
      img.style.marginTop = -size / 2 + "px";
      img.onerror = () => { img.onerror = null; img.src = COIN; };
      img.src = PHOTO;
      wrap.insertBefore(img, chest);
      img.style.zIndex = "4";

      const ARC = 950, EXIT = 450, total = ARC + REMAIN_TIME + EXIT;
      const frames = [];
      const add = (ms, tx, ty, sc, rot, opacity) => frames.push({
        offset: Math.min(1, ms / total),
        transform: `translate(${(tx * k).toFixed(1)}px, ${(ty * k).toFixed(1)}px) scale(${sc.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`,
        opacity: opacity
      });

      if (reduceMotion) {
        // calm version: the photo just fades in on the sand, stays, and fades out
        add(0, dx, dyRest, 1, restRot, 0);
        add(200, dx, dyRest, 1, restRot, 1);
        add(total - 300, dx, dyRest, 1, restRot, 1);
        add(total, dx, dyRest, 1, restRot, 0);
      } else {
        const steps = 16;
        for (let k = 0; k <= steps; k++) {                              // 1) the arc out of the chest
          const t = k / steps;
          const x = dx * (1 - Math.pow(1 - t, 2));
          const y = dyRest * t - 4 * height * t * (1 - t);
          const grow = t < 0.25 ? 0.2 + (t / 0.25) * 0.95 : 1.15 - ((t - 0.25) / 0.75) * 0.15;
          const rot = -15 + (restRot + 15) * t + Math.sin(t * 8) * 8 * (1 - t);
          add(t * ARC, x, y, grow, rot, t < 0.08 ? t / 0.08 : 1);
        }
        const bobs = 12;
        for (let k = 1; k <= bobs; k++) {                               // 2) it rests and bobs a little
          const t = k / bobs;
          add(ARC + t * REMAIN_TIME, dx, dyRest - Math.abs(Math.sin(t * Math.PI * 3)) * 4,
              1, restRot + Math.sin(t * Math.PI * 4) * 2, 1);
        }
        add(ARC + REMAIN_TIME + EXIT * 0.5, dx, dyRest - 6, 0.85, restRot, 0.6);   // 3) it shrinks and fades
        add(total, dx, dyRest - 14, 0.5, restRot, 0);
      }

      const a = img.animate(frames, { duration: total, easing: "linear", fill: "both" });
      a.finished.then(() => img.remove(), () => img.remove());          // gone after the animation
    }

    // ---------- every press ----------
    function press() {
      place();                                          // make sure it still stands in a free spot

      chest.animate([
        { transform: "rotate(0deg) scale(1)" },
        { transform: "rotate(-5deg) scale(1.07)", offset: 0.3 },
        { transform: "rotate(4deg) scale(1.05)", offset: 0.6 },
        { transform: "rotate(0deg) scale(1)" }
      ], { duration: 280, easing: "ease-in-out" });

      if (reduceMotion) {
        lid.style.transform = `rotateX(${LID_ANGLE}deg)`;
        glow.style.opacity = "1";
        isOpen = true;
      } else {
        if (!isOpen) openLid();
        sparkle();
      }
      setTimeout(popPhoto, isOpen && !reduceMotion ? 60 : 0);

      clearTimeout(closeTimer);                         // the chest stays open while you keep pressing
      closeTimer = setTimeout(() => {
        if (reduceMotion) { lid.style.transform = "rotateX(0deg)"; glow.style.opacity = "0"; isOpen = false; }
        else closeLid();
      }, 1100);
    }

    chest.addEventListener("click", press);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
