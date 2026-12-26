(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 1. Scramble / decode title: "Hi,/{^_^" -> "Hi, I'm Nadira" ----
     Runs on load, on hover, and every 9s. Kept even with reduced motion (text-only effect). */
  const title = document.querySelector('.scramble');
  if (title) {
    const final = title.dataset.text;
    const glyphs = '!<>-_\\/[]{}=+*^?#~';
    const keep = 3; // "Hi," stays
    let running = false;
    const scramble = () => {
      if (running) return;
      running = true;
      const queue = [...final].map((ch, i) => ({
        ch,
        from: i < keep ? -1 : (i - keep) * 2,
        to: i < keep ? -1 : 18 + (i - keep) * 5 + Math.random() * 12
      }));
      const t0 = performance.now();
      const tick = () => {
        const frame = (performance.now() - t0) / 22; // ~2s total
        let html = '', done = 0;
        for (const q of queue) {
          if (frame >= q.to) { html += q.ch === ' ' ? ' ' : q.ch; done++; }
          else if (frame >= q.from) html += `<span class="dud">${q.ch === ' ' ? ' ' : glyphs[(Math.random() * glyphs.length) | 0]}</span>`;
        }
        title.innerHTML = html || '&nbsp;';
        if (done < queue.length) setTimeout(tick, 30);
        else { title.textContent = final; running = false; }
      };
      tick();
    };
    setTimeout(scramble, 300);
    title.addEventListener('mouseenter', scramble);
    title.addEventListener('click', scramble);
    setInterval(() => { if (!document.hidden && scrollY < innerHeight) scramble(); }, 9000);
  }

  /* ---- 2. Typewriter: "I am a ..." ---- */
  const type = document.querySelector('.type');
  if (type) {
    const words = type.dataset.words.split('|');
    {
      let w = 0, c = 0, del = false;
      const loop = () => {
        const word = words[w];
        type.textContent = word.slice(0, c);
        if (!del && c < word.length) { c++; setTimeout(loop, 70); }
        else if (!del) { del = true; setTimeout(loop, 1600); }
        else if (c > 0) { c--; setTimeout(loop, 35); }
        else { del = false; w = (w + 1) % words.length; setTimeout(loop, 300); }
      };
      setTimeout(loop, 1300);
    }
  }

  /* ---- 3. Draggable stickers (landing only) ---- */
  document.querySelectorAll('.drag').forEach(el => {
    let sx, sy, bx = 0, by = 0;
    el.addEventListener('pointerdown', e => {
      el.setPointerCapture(e.pointerId);
      sx = e.clientX; sy = e.clientY;
      el.classList.add('dragging');
    });
    el.addEventListener('pointermove', e => {
      if (!el.classList.contains('dragging')) return;
      el.style.setProperty('--dx', bx + e.clientX - sx + 'px');
      el.style.setProperty('--dy', by + e.clientY - sy + 'px');
    });
    const end = e => {
      if (!el.classList.contains('dragging')) return;
      bx += e.clientX - sx; by += e.clientY - sy;
      el.classList.remove('dragging');
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  });

  /* ---- 4. Folders: tap to open on touch ---- */
  document.querySelectorAll('.folder').forEach(f => {
    f.addEventListener('click', () => f.classList.toggle('open'));
    f.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f.classList.toggle('open'); } });
  });

  /* ---- 5. Experience filter ---- */
  const tabs = document.querySelectorAll('.tab');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => { x.classList.toggle('active', x === t); x.setAttribute('aria-selected', x === t); });
    const f = t.dataset.filter;
    document.querySelectorAll('.xp').forEach(xp => xp.classList.toggle('hide', f !== 'all' && xp.dataset.type !== f));
  }));

  /* ---- 6. Reveal on scroll + active nav ---- */
  if ('IntersectionObserver' in window) {
    const els = document.querySelectorAll('.section > *:not(.eyebrow):not(.trail), .xp');
    els.forEach(el => el.classList.add('reveal'));
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(el => io.observe(el));

    const links = [...document.querySelectorAll('.nav-links a')];
    const nav = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s) nav.observe(s); });
  }

  /* ---- 8. Count-up stats (replays each time they scroll into view from above) ---- */
  const nums = document.querySelectorAll('[data-count]');
  if (nums.length && 'IntersectionObserver' in window) {
    const run = el => {
      const target = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '';
      const from = 1, dur = 1400, t0 = performance.now();
      const fmt = v => v.toFixed(dec) + suf;
      const step = () => {
        const p = Math.min((performance.now() - t0) / dur, 1);
        const e = 1 - Math.pow(1 - p, 3); // ease-out
        el.textContent = fmt(from + (target - from) * e);
        if (p < 1) setTimeout(step, 30); else el.textContent = fmt(target);
      };
      step();
    };
    const io2 = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting && en.boundingClientRect.top > 0) run(en.target);
    }), { threshold: 0.6 });
    nums.forEach(n => io2.observe(n));
  }

  /* ---- 9. Skills: chips scatter on hover + frost ornaments on both sides ---- */
  const stage = document.querySelector('.skills-stage');
  if (stage) {
    const dome = stage.querySelector('.dome');
    const chips = [...dome.querySelectorAll('span')];
    // ornament dots (traced from the reference image), built once
    const W = 542, H = 871, PTS = '172,0;181,0;190,0;198,0;206,0;215,0;224,0;232,0;156,9;164,9;224,9;232,9;241,9;250,9;138,20;146,20;241,20;250,20;258,20;130,29;258,29;267,29;121,40;267,40;276,40;267,49;276,49;172,60;181,60;190,60;276,60;284,60;164,69;190,69;198,69;276,69;284,69;198,80;207,80;276,80;284,80;207,89;276,89;284,89;198,100;276,100;284,100;190,109;198,109;276,109;284,109;155,120;164,120;172,120;276,120;267,129;276,129;267,140;267,149;259,160;267,160;259,170;250,180;241,189;233,200;241,200;318,200;327,200;224,210;233,210;18,220;215,220;318,220;327,220;336,220;413,220;422,220;207,230;318,230;327,230;336,230;344,230;172,241;190,241;318,241;0,241;9,241;18,241;35,241;43,241;52,241;61,241;181,241;198,241;327,241;336,241;344,241;405,241;413,241;422,241;0,250;9,250;318,250;327,250;336,250;344,250;353,250;396,250;405,250;413,250;422,250;18,261;318,261;473,260;482,261;9,261;69,261;87,261;95,261;104,261;112,261;121,261;129,261;155,261;310,261;327,261;344,261;353,261;387,261;396,261;405,261;413,261;422,261;447,261;456,261;465,261;34,270;78,270;413,270;422,270;473,270;26,270;43,270;52,270;61,270;69,270;310,270;318,270;353,270;387,270;396,270;405,270;439,270;465,270;482,270;87,281;310,281;318,281;353,281;362,281;379,281;413,281;422,281;439,281;447,281;95,290;310,290;318,290;370,290;61,301;95,301;318,301;362,301;396,301;405,301;422,301;430,301;447,301;465,301;473,301;387,301;413,301;439,301;104,310;318,310;396,310;405,310;413,310;422,310;430,310;439,310;465,310;473,310;69,321;112,320;241,321;250,321;259,321;267,320;276,321;318,321;327,321;379,321;387,321;396,321;405,321;413,321;422,321;430,321;490,321;499,321;508,321;258,330;267,330;276,330;284,330;293,330;370,330;379,330;499,330;508,330;78,341;86,341;121,341;241,341;250,341;258,341;267,341;276,341;284,341;310,341;318,341;327,341;362,341;413,341;422,341;430,341;439,341;448,341;456,341;465,341;490,341;499,341;130,350;250,350;258,350;267,350;276,350;284,350;396,350;404,350;413,350;422,350;430,350;439,350;448,350;456,350;465,350;95,361;138,361;181,361;190,361;198,361;207,361;258,361;267,361;276,361;284,361;293,361;302,361;336,361;353,361;379,361;387,361;396,361;404,361;413,361;422,361;430,361;439,361;448,361;456,361;465,361;516,361;104,370;258,370;267,370;276,370;310,370;318,370;370,370;379,370;387,370;430,370;439,370;448,370;456,370;465,370;482,370;490,370;499,370;508,370;112,381;146,381;172,381;198,381;267,381;276,381;293,381;353,381;362,381;370,381;439,381;448,381;456,381;465,381;482,381;490,381;499,381;508,381;130,390;156,390;172,390;190,390;284,390;362,390;448,390;456,390;465,390;482,390;490,390;499,390;146,401;164,401;181,401;293,401;302,401;310,401;318,401;353,401;448,401;456,401;482,401;490,401;172,410;327,410;336,410;439,410;448,410;474,410;482,410;172,421;181,421;190,421;284,421;293,421;302,421;404,421;413,421;422,421;430,421;439,421;473,421;499,421;508,421;516,421;172,430;284,430;302,430;310,430;430,430;172,441;198,441;207,441;224,441;232,441;284,441;310,441;336,441;387,441;396,441;404,441;413,441;482,441;490,441;499,441;508,441;516,441;525,441;534,441;172,450;215,450;284,450;302,450;310,450;318,450;336,450;499,450;508,450;516,450;525,450;534,450;542,450;181,461;224,461;232,461;241,461;250,461;258,461;267,461;276,461;284,461;293,461;302,461;310,461;318,461;336,461;344,461;387,461;439,461;448,461;465,461;474,461;482,461;490,461;499,461;508,461;516,461;525,461;534,461;181,470;267,470;276,470;293,470;336,470;344,470;500,470;508,470;516,470;525,470;190,481;302,481;336,481;344,481;396,481;439,481;336,490;344,490;310,501;344,501;387,501;396,501;430,501;448,501;344,510;352,510;387,510;404,510;439,510;448,510;206,521;353,521;362,521;370,521;378,521;387,521;404,521;413,521;439,521;448,521;456,521;327,530;353,530;362,530;370,530;378,530;387,530;413,530;439,530;448,530;456,530;336,541;362,541;370,541;379,541;387,541;422,541;439,541;448,541;456,541;378,550;387,550;430,550;439,550;448,550;456,550;215,561;353,561;378,561;387,561;430,561;439,561;448,561;456,561;439,570;448,570;456,570;146,581;164,581;224,581;362,581;448,581;456,581;181,590;456,590;190,601;224,601;379,601;190,610;224,610;190,621;224,621;387,621;190,630;224,630;138,641;172,641;181,641;224,641;396,641;138,650;404,650;146,661;156,661;215,661;404,661;413,661;146,670;207,670;413,670;164,681;172,681;181,681;190,681;198,681;422,681;430,681;181,690;422,690;430,701;439,710;439,721;448,721;439,730;447,730;344,741;353,741;362,741;448,741;456,741;448,750;456,750;327,761;336,761;344,761;370,761;379,761;456,761;465,761;327,770;336,770;379,770;456,770;465,770;318,781;327,781;379,781;456,781;465,781;318,790;327,790;465,790;473,790;318,801;327,801;465,801;473,801;465,811;473,810;327,821;465,821;473,821;336,830;465,830;473,830;336,842;344,841;456,842;465,842;353,851;362,862;370,862;396,862;405,862;447,862;456,862;387,871;430,871;439,871'.split(';').map(p => p.split(',').map(Number));
    const NS = 'http://www.w3.org/2000/svg', seed = [470, 420]; // frost spreads from the flower
    const maxD = Math.max(...PTS.map(([x, y]) => Math.hypot(x - seed[0], y - seed[1])));
    stage.querySelectorAll('.frost').forEach(svg => {
      svg.setAttribute('viewBox', `-6 -6 ${W + 12} ${H + 12}`);
      const frag = document.createDocumentFragment();
      PTS.forEach(([x, y], i) => {
        const c = document.createElementNS(NS, 'circle');
        const k = Math.hypot(x - seed[0], y - seed[1]) / maxD;
        c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 3.2);
        c.style.setProperty('--d', (k * 0.9 + Math.random() * 0.08).toFixed(3) + 's');
        c.style.setProperty('--o', ((1 - k) * 0.25).toFixed(3) + 's');
        c.style.setProperty('--ice', `var(--ice${1 + (i % 3)})`);
        frag.appendChild(c);
      });
      svg.appendChild(frag);
    });

    // spread outward from the centre of the group, evenly, no rotation
    const scatter = () => {
      stage.classList.add('scatter', 'frozen');
      const cx = dome.offsetWidth / 2, cy = dome.offsetHeight / 2;
      chips.forEach((ch, i) => {
        const dx = ch.offsetLeft + ch.offsetWidth / 2 - cx, dy = ch.offsetTop + ch.offsetHeight / 2 - cy;
        ch.style.setProperty('--sx', (dx * 0.12).toFixed(1) + 'px');
        ch.style.setProperty('--sy', (dy * 0.35).toFixed(1) + 'px');
        ch.style.setProperty('--sr', '0deg');
        ch.style.setProperty('--sd', (Math.hypot(dx, dy) / 2400).toFixed(3) + 's');
      });
    };
    const settle = () => {
      stage.classList.remove('scatter', 'frozen');
      chips.forEach((ch, i) => {
        ch.style.setProperty('--sx', '0px'); ch.style.setProperty('--sy', '0px'); ch.style.setProperty('--sr', '0deg');
        ch.style.setProperty('--sd', ((chips.length - i) * 0.012).toFixed(3) + 's');
      });
    };
    dome.addEventListener('mouseenter', scatter);
    dome.addEventListener('mouseleave', settle);
    dome.addEventListener('touchstart', () => stage.classList.contains('scatter') ? settle() : scatter(), { passive: true });
  }

  /* ---- 10. Dotted trail behind the cursor in the skills section ---- */
  const skills = document.querySelector('.skills'), cv = skills && skills.querySelector('.trail');
  if (cv && matchMedia('(pointer: fine)').matches) {
    const ctx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    const ICE = ['#7CC4DD', '#9AD3E6', '#B8DEE5'];
    let parts = [], last = null, travelled = 0, raf = 0;
    const size = () => { cv.width = skills.offsetWidth * dpr; cv.height = skills.offsetHeight * dpr; };
    size(); addEventListener('resize', size);
    const cells = new Map(); // one dot per grid cell at a time keeps the trail neat
    const PINK = ['#F7B0BE', '#FDC0CD', '#F49AAE'];
    const dot = (x, y, r, life, delay = 0, key, pal = PINK) => {
      const now = performance.now();
      if (key) { if (cells.get(key) > now) return; cells.set(key, now + life); }
      parts.push({ x, y, r, life, born: now + delay, c: pal[(Math.random() * pal.length) | 0] });
    };
    // a small pink sparkle made of dots on a 3px grid (concave four-point star)
    const SPARK = [];
    for (let i = -8; i <= 8; i++) for (let k = -8; k <= 8; k++) {
      const x = i * 3, y = k * 3;
      if (Math.sqrt(Math.abs(x)) + Math.sqrt(Math.abs(y)) <= Math.sqrt(24) * 0.98) SPARK.push([x, y, Math.hypot(x, y)]);
    }
    const sparkle = (x, y) => {
      x = Math.round(x / 3) * 3; y = Math.round(y / 3) * 3;
      for (const [dx, dy, r] of SPARK) dot(x + dx, y + dy, 1.2, 1000, r * 9, null, PINK); // blooms from the centre out
    };
    const tick = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      const now = performance.now();
      parts = parts.filter(p => now - p.born < p.life);
      for (const p of parts) {
        const t = now - p.born;
        if (t < 0) continue;
        const k = t / p.life, s = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
        ctx.globalAlpha = Math.max(s, 0);
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x * dpr, p.y * dpr, p.r * dpr * (0.6 + 0.4 * s), 0, 7); ctx.fill();
      }
      if (parts.length) raf = requestAnimationFrame(tick); else { raf = 0; cells.clear(); ctx.clearRect(0, 0, cv.width, cv.height); }
    };
    skills.addEventListener('pointermove', e => {
      const r = skills.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (cv.width !== skills.offsetWidth * dpr || cv.height !== skills.offsetHeight * dpr) size();
      if (last) {
        const d = Math.hypot(x - last.x, y - last.y);
        // drop evenly spaced dots along the path, snapped to a 7px grid like the ornament
        for (let s = 12; s <= d; s += 12) {
          const px = last.x + (x - last.x) * s / d, py = last.y + (y - last.y) * s / d;
          const gx = Math.round(px / 8) * 8, gy = Math.round(py / 8) * 8;
          dot(gx, gy, 1.9, 600, 0, gx + ',' + gy);
        }
        travelled += d;
        if (travelled > 180) { travelled = 0; sparkle(x, y); }
      }
      last = { x, y };
      if (!raf) raf = requestAnimationFrame(tick);
    });
    skills.addEventListener('pointerleave', () => { last = null; });
  }

  /* ---- 7. Lightbox for photos ---- */
  const lb = document.querySelector('.lightbox');
  if (lb && lb.showModal) {
    const big = lb.querySelector('img');
    document.addEventListener('click', e => {
      const img = e.target.closest('.shot img, .main-photo img');
      if (!img || img.closest('.pinned.dragging')) return;
      big.src = img.currentSrc || img.src; big.alt = img.alt;
      lb.showModal();
    });
    lb.addEventListener('click', () => lb.close());
  }
})();
