import { initRibbonMotion } from "./ribbonMotion";

const root = document.documentElement;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const THEME_KEYS = ['system', 'light', 'dark'] as const;
type ThemePref = 'light' | 'dark';

interface LightboxProps {
  dialogSelector: string;
  imgSelector: string;
  titleSelector: string;
  metaSelector: string;
  closeBtnSelector: string
  triggerSelector: string;
}

interface EmailCopyProps {
  btnSelector: string;
  parentSelector: string;
  valueAttr: string;
  statusAttr: string;
}

// (() => {
//   const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
//   if (reduce) return;
//   document.documentElement.classList.add('js');

//   // 1. Curtain reveal: each ongoing image unveils as it scrolls into view
//   const media = document.querySelectorAll('.ongoing-item__media');
//   media.forEach(m => m.classList.add('reveal'));
//   const io = new IntersectionObserver(es => es.forEach(e => {
//     if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
//   }), { threshold: 0.25 });
//   media.forEach(m => io.observe(m));

//   // 2. Gentle parallax: the photo drifts inside its frame while scrolling
// //   const imgs = [...document.querySelectorAll('.ongoing-item__media img')];
//   const imgs: NodeListOf<HTMLElement> = document.querySelectorAll('.ongoing-item__media img');

//   let ticking = false;
//   const update = () => {
//     const vh = innerHeight;
//     [...imgs].forEach(img => {
//       const r = img.parentElement?.getBoundingClientRect();
//       if (r!== undefined){
//       if (r.bottom < 0 || r.top > vh) return;
//       const p = (r.top + r.height / 2 - vh / 2) / vh; // -1..1 around centre
//       img.style.transform = `translateY(${p * -6}%)`;
//       }
//     });
//     ticking = false;
//   };
//   addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
//   update();
// })();

function initNavToggle(selector: string) {
    const navToggle = document.querySelector<HTMLButtonElement>(selector);
    const siteNav = document.getElementById("primary-nav");

    if (navToggle && siteNav) {
    navToggle.addEventListener("click", () => {
        const isOpen = siteNav.classList.toggle("is-open");
        navToggle.setAttribute("aria-expanded", String(isOpen));
    });
    }
}

function initThemeToggle(toggleAttr: string, themeAttr: string) {
  const root = document.documentElement;
  const themeToggle = document.querySelector<HTMLElement>(`[${toggleAttr}]`);

  const applyTheme = (theme: ThemePref, persist = true): void => {
    root.setAttribute(themeAttr, theme);
    if (themeToggle) {
      themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
    }
    if (persist) {
      try {
        localStorage.setItem("theme", theme);
      } catch {}
    }
  };

  // Sync aria-pressed to whatever the inline <head> script already set—don't overwrite localStorage on load
  const initialTheme: ThemePref =
    root.getAttribute(themeAttr) === "dark" ? "dark" : "light";
  applyTheme(initialTheme, false);

  themeToggle?.addEventListener("click", () => {
    const current = root.getAttribute(themeAttr) === "dark" ? "dark" : "light";
    applyTheme(current === "dark" ? "light" : "dark", true);
  });
}

function initImageReveal() {
  if (prefersReducedMotion) return;

  const imgs = Array.from(document.querySelectorAll<HTMLImageElement>("img"));

  imgs.forEach((img) => {
    const reveal = () => {
      img.dataset.loaded = "true";
    };

    if (img.complete && img.naturalWidth > 0) {
      if (typeof img.decode === "function") {
        img.decode().then(reveal).catch(reveal);
      } else {
        reveal();
      }
      return;
    }

    img.addEventListener(
      "load",
      () => {
        if (typeof img.decode === "function") {
          img.decode().then(reveal).catch(reveal);
        } else {
          reveal();
        }
      },
      { once: true }
    );

    img.addEventListener("error", reveal, { once: true });
  });
}

function initLightbox({dialogSelector, imgSelector, titleSelector, metaSelector, closeBtnSelector, triggerSelector}: LightboxProps) {

    const dialog = document.getElementById(dialogSelector) as HTMLDialogElement | null;

    if (dialog) {
    const dialogImg = dialog.querySelector<HTMLImageElement>(imgSelector);
    const dialogTitle = dialog.querySelector<HTMLElement>(titleSelector);
    const dialogMeta = dialog.querySelector<HTMLElement>(metaSelector);
    const closeButton = dialog.querySelector<HTMLButtonElement>(closeBtnSelector);

    document.addEventListener("click", (event) => {
        const target = event.target as HTMLElement | null;
        const trigger = target?.closest<HTMLElement>(triggerSelector);

        if (!trigger || !dialogImg || !dialogTitle || !dialogMeta) {
          return;
        }

        const src = trigger.dataset.fullSrc || trigger.getAttribute("src") || "";
        const alt = trigger.getAttribute("alt") || "";
        const title = trigger.dataset.title || "";
        const location = trigger.dataset.location || "";
        const credit = trigger.dataset.credit || "";

        dialogImg.src = src;
        dialogImg.alt = alt;
        dialogTitle.textContent = title;
        dialogMeta.textContent = [location, credit].filter(Boolean).join(" • ");

        dialog.showModal();
    });

    closeButton?.addEventListener("click", () => {
        dialog.close();
    });

    // Close when clicking the backdrop outside the inner container
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) {
        dialog.close();
        }
    });
    }
}

function initParallax(selector: string, vShift: number, rescale: number) {
  if (prefersReducedMotion) return;
  root.classList.add("js");

  const imgs = Array.from(document.querySelectorAll<HTMLElement>(selector));
  if (!imgs.length) return;

  function frame() {
    const vh = window.innerHeight;
    imgs.forEach((img) => {
      const parent = img.parentElement;
      if (!parent) return;
      const r = parent.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;

      const p = (r.top + r.height / 2 - vh / 2) / vh;
      img.style.transform = `translateY(${(p * vShift).toFixed(2)}%) scale(${rescale})`;
    });
  }

  let queued = false;
  function req() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        frame();
      });
    }
  }

  addEventListener("scroll", req, { passive: true });
  addEventListener("resize", req);
  frame();
}

function initAnimations() {
    if(prefersReducedMotion)return;
    root.classList.add('js');

    // Split titles into letters (screen readers keep the full word)
    var waves=[].slice.call(document.querySelectorAll('[data-wave]')).map(function(el: HTMLElement){
        var txt=el.textContent;el.setAttribute('aria-label',txt);el.textContent='';
        var spans=txt.split('').map(function(c){var s=document.createElement('span');s.setAttribute('aria-hidden','true');s.textContent=c;el.appendChild(s);return s});
        return {el:el,spans:spans};
    });
    var imgs:HTMLElement[] =[].slice.call(document.querySelectorAll('.ongoing-item__media img'));
    var frames=[].slice.call(document.querySelectorAll('.ongoing-item__media'));

    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-in');io.unobserve(e.target)}})},{threshold:.2});
    frames.forEach(function(f){io.observe(f)});

    function frame(){
        var vh=innerHeight;
        root.style.setProperty('--sy', scrollY.toString());
        // Scroll-linked title: a wave of weight and width travels through the letters
        waves.forEach(function(w){
        var r=w.el.getBoundingClientRect();
        if(r.bottom<-100||r.top>vh+100)return;
        var p=(vh-r.top)/(vh+r.height);
        w.spans.forEach(function(s,i){
            var k=(Math.sin(p*Math.PI*3+i*.7)+1)/2;
            s.style.fontVariationSettings='"wght" '+Math.round(200+600*k)+',"wdth" '+Math.round(75+25*k);
            s.style.transform='translateY('+((.5-k)*.08).toFixed(3)+'em)';
        });
        });
        // Photos drift inside their frames
        imgs.forEach(function(img){
        var r=img.parentElement?.getBoundingClientRect();
        if (r !== undefined) {
            if (r.bottom<0||r.top>vh)return;
            var p=(r.top+r.height/2-vh/2)/vh;
            img.style.transform='translateY('+(p*-9).toFixed(2)+'%) scale(1.05)';
        }
        });
    }
    
    var queued=false;function req(){if(!queued){queued=true;requestAnimationFrame(function(){queued=false;frame()})}}
    addEventListener('scroll',req,{passive:true});addEventListener('resize',req);
    frame();

    // Spotlight pools follow the pointer
    addEventListener('pointermove',function(e){
        root.style.setProperty('--mx',(e.clientX/innerWidth*100)+'%');
        root.style.setProperty('--my',(e.clientY/innerHeight*100)+'%');
    },{passive:true});
}

function initProjectRowHover(selector: string, dataAttr: string) {
    if (!prefersReducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        const preview = document.createElement("div");
        preview.className = "list-preview";
        preview.innerHTML = `<img src="" alt="" />`;
        document.body.appendChild(preview);

        const previewImg = preview.querySelector("img")!;
        let targetX = 0, targetY = 0;
        let currentX = 0, currentY = 0;
        let active = false;

        const animatePreview = () => {
            if (!active) return;
            currentX += (targetX - currentX) * 0.14;
            currentY += (targetY - currentY) * 0.14;
            preview.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) rotate(-2deg)`;
            requestAnimationFrame(animatePreview);
        };

        const rows = document.querySelectorAll<HTMLElement>(`${selector}[${dataAttr}]`);
        if (rows.length === 0) return;

        const base='/sjj-portfolio-site/';

        rows.forEach((row) => {
            const src = row.dataset.previewImg;
            if (!src) return;
            row.addEventListener("mouseenter", () => {
            previewImg.src = base + src;
            preview.classList.add("is-visible");
            if (!active) {
                active = true;
                animatePreview();
            }
            });
            row.addEventListener("mousemove", (e) => {
            targetX = e.clientX + 24;
            targetY = e.clientY - 80;
            });
            row.addEventListener("mouseleave", () => {
            preview.classList.remove("is-visible");
            active = false;
            });
        });
    }
}

function initScrollProgress(selector: string) {
  if (prefersReducedMotion) return;
  const bar = document.querySelector<HTMLElement>(selector);
  if (!bar) return;

  let queued = false;
  const update = () => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    queued = false;
  };

  addEventListener(
    "scroll",
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  update();
}

function initCardTilt(wrapperSelector: string, selector: string, tilt: number) {
  if (prefersReducedMotion || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  document.querySelectorAll<HTMLElement>(wrapperSelector).forEach((slot) => {
    const card = slot.querySelector<HTMLElement>(selector);
    if (!card) return;

    slot.addEventListener("pointermove", (e) => {
      const r = slot.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width - 0.5) * 2; // -1 to +1
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2; // -1 to +1
      card.style.setProperty("--tilt-x", `${(-ny * tilt).toFixed(2)}deg`);
      card.style.setProperty("--tilt-y", `${(nx * tilt).toFixed(2)}deg`);
    });

    slot.addEventListener("pointerleave", () => {
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
    });
  });
}

function initGalleryScatter(itemSelector: string) {
  if (prefersReducedMotion) return;
  const tiles = Array.from(document.querySelectorAll<HTMLElement>(itemSelector));
  if (tiles.length === 0) return;

  tiles.forEach((tile, index) => {
    // Deterministic subtle rotation based on index so reloads stay consistent
    const angle = (((index * 7) % 7) - 3) * 0.8; // roughly -2.4deg to +2.4deg
    const shiftY = ((index % 3) - 1) * 6; // -6px, 0px, +6px
    tile.style.setProperty("--scatter-rot", `${angle.toFixed(1)}deg`);
    tile.style.setProperty("--scatter-y", `${shiftY}px`);
  });
}

function initSingleVideoPlayback(selector: string = ".video-item__player video") {
  const videos = Array.from(document.querySelectorAll<HTMLVideoElement>(selector));
  videos.forEach((vid) => {
    vid.addEventListener("play", () => {
      videos.forEach((other) => {
        if (other !== vid && !other.paused) other.pause();
      });
    });
  });
}

function initCopyEmail({btnSelector, parentSelector, valueAttr, statusAttr}: EmailCopyProps) {
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>(btnSelector));
  if (!buttons.length) return;

  const fallbackCopy = (text: string): boolean => {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  };

  buttons.forEach((btn) => {
    const block = btn.closest(parentSelector);
    const emailEl = block?.querySelector<HTMLElement>(valueAttr);
    const statusEl = block?.querySelector<HTMLElement>(statusAttr);
    const email = emailEl?.dataset.emailValue?.trim() || emailEl?.textContent?.trim();
    if (!email) return;

    let timer: number | undefined;

    btn.addEventListener("click", async () => {
      let copied = false;
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(email);
          copied = true;
        } catch {
          copied = fallbackCopy(email);
        }
      } else {
        copied = fallbackCopy(email);
      }

      window.clearTimeout(timer);

      if (copied) {
        btn.dataset.copied = "true";
        if (statusEl) statusEl.textContent = "Copied to clipboard.";
      } else {
        btn.dataset.copied = "error";
        if (statusEl) statusEl.textContent = "Could not copy automatically.";
      }

      timer = window.setTimeout(() => {
        delete btn.dataset.copied;
        if (statusEl) statusEl.textContent = "";
      }, 2000);
    });
  });
}

initNavToggle('.nav-toggle');
initThemeToggle('data-theme-toggle', 'data-theme');
initLightbox({dialogSelector: "lightbox-dialog", imgSelector: ".lightbox-dialog__img", titleSelector: ".lightbox-dialog__title", metaSelector: ".lightbox-dialog__meta", closeBtnSelector: ".lightbox-dialog__close", triggerSelector: ".lightbox-trigger"})

initProjectRowHover('.past-item', 'data-preview-img');
initParallax('.ongoing-item__media img', -9, 1.05);
initScrollProgress('.scroll-progress');
initCardTilt('.home-card__slot', '.home-card', 3.5);
initGalleryScatter('.bio-gallery__card');
initCopyEmail({btnSelector: '[data-copy-email', parentSelector: '.contact-block', valueAttr: "[data-email-value]", statusAttr: "[data-copy-status]"})
initImageReveal();
initRibbonMotion();