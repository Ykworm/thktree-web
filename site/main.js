/* ThkTree 官网交互：导航 / 滚动动效 / 视频播放 / 画廊滚动 */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hoverCapable = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- 头部：滚动阴影 + 进度条 + 回到顶部 ---------- */
  var header = document.getElementById("site-header");
  var progress = document.getElementById("scroll-progress");
  var backToTop = document.getElementById("back-to-top");

  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle("scrolled", y > 4);

    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (max > 0 ? Math.min(1, y / max) : 0) * 100 + "%";
    }
    if (backToTop) {
      backToTop.classList.toggle("show", y > 600);
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (backToTop) {
    backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ---------- 移动端导航 ---------- */
  var toggle = document.getElementById("nav-toggle");
  var navLinks = document.getElementById("nav-links");

  function setNav(open) {
    navLinks.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    var i18n = window.ThkTreeI18n;
    toggle.setAttribute(
      "aria-label",
      i18n ? i18n.t(open ? "nav.close" : "nav.open") : open ? "关闭菜单" : "打开菜单"
    );
  }

  toggle.addEventListener("click", function () {
    setNav(!navLinks.classList.contains("open"));
  });

  navLinks.addEventListener("click", function (e) {
    if (e.target.closest("a")) setNav(false);
  });

  document.addEventListener("click", function (e) {
    if (
      navLinks.classList.contains("open") &&
      !e.target.closest("#nav-links") &&
      !e.target.closest("#nav-toggle")
    ) {
      setNav(false);
    }
  });

  /* ---------- 走马灯：复制一份轨道实现无缝循环 ---------- */
  var track = document.getElementById("strip-track");
  if (track && !reduceMotion) {
    track.innerHTML += track.innerHTML;
  }

  /* ---------- 入场动效 ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) {
      el.classList.add("in");
    });
  } else {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    reveals.forEach(function (el) {
      io.observe(el);
    });
  }

  /* ---------- 延迟加载：图片 / 视频封面接近视口才取 ---------- */
  /* 原生 loading="lazy" 的触发距离随网速放宽（慢网可达 2500px+），首屏外的大图仍会开页即抢带宽；
     这里统一为固定 600px 预载距离。<video poster> 原生不受 lazy 管，同样走这里。 */
  function hydrateLazy(el) {
    var src = el.getAttribute("data-src");
    if (src) {
      el.src = src;
      // 首屏外图片低优先级，不与字体 / 首屏视频争带宽
      el.setAttribute("fetchpriority", "low");
    }
    var poster = el.getAttribute("data-poster");
    if (poster) el.poster = poster;
  }

  var lazyItems = document.querySelectorAll("img[data-src], video[data-poster]");

  if ("IntersectionObserver" in window) {
    var lazyIO = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          lazyIO.unobserve(entry.target);
          hydrateLazy(entry.target);
        });
      },
      { rootMargin: "600px" }
    );
    lazyItems.forEach(function (el) {
      lazyIO.observe(el);
    });
  } else {
    lazyItems.forEach(hydrateLazy);
  }

  /* 首屏视频：等页面就绪后的空闲时段再拉取播放，不与首屏争带宽（海报图先行呈现） */
  var heroVideo = document.querySelector("video[data-hero-src]");

  function loadHeroVideo() {
    if (!heroVideo || heroVideo.getAttribute("src")) return;
    heroVideo.src = heroVideo.getAttribute("data-hero-src");
    var p = heroVideo.play();
    if (p && typeof p.catch === "function") p.catch(function () {});
  }

  if (heroVideo && !(navigator.connection && navigator.connection.saveData)) {
    var whenIdle = window.requestIdleCallback
      ? window.requestIdleCallback.bind(window)
      : function (fn) {
          return setTimeout(fn, 300);
        };
    whenIdle(loadHeroVideo, { timeout: 1500 });
  }

  /* ---------- 演示视频灯箱：点卡片播放即放大（原生 controls 自带全屏） ---------- */
  var lightbox = document.getElementById("video-lightbox");
  var lbVideo = lightbox ? lightbox.querySelector(".video-lightbox-video") : null;
  var lbOpener = null;
  var lbMutedByFallback = false;

  function openLightbox(card) {
    if (!lightbox) return;
    var video = card.querySelector("video");
    pauseCard(card); // 暂停桌面悬停的内联预览
    lbOpener = document.activeElement;
    if (lbMutedByFallback) {
      // 上次是降级静音的，这次重新按正常音量起播
      lbVideo.muted = false;
      lbMutedByFallback = false;
    }
    lbVideo.poster = video.poster || video.getAttribute("data-poster") || "";
    lbVideo.src = video.getAttribute("src");
    lightbox.hidden = false;
    document.body.classList.add("lightbox-open");
    lightbox.querySelector(".video-lightbox-close").focus();
    var p = lbVideo.play();
    if (p && typeof p.catch === "function") {
      // 被自动播放策略拦截（无用户手势等）时降级为静音起播，保证画面出得来
      p.catch(function () {
        lbVideo.muted = true;
        lbMutedByFallback = true;
        var q = lbVideo.play();
        if (q && typeof q.catch === "function") q.catch(function () {});
      });
    }
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lbVideo.pause();
    lbVideo.removeAttribute("src");
    lbVideo.load(); // 释放网络连接
    lightbox.hidden = true;
    document.body.classList.remove("lightbox-open");
    if (lbOpener && typeof lbOpener.focus === "function") lbOpener.focus();
    lbOpener = null;
  }

  if (lightbox) {
    lightbox.querySelectorAll("[data-lb-close]").forEach(function (el) {
      el.addEventListener("click", closeLightbox);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeLightbox();
    });
  }

  /* ---------- 演示视频卡片：点播放=放大播放；桌面悬停小窗预览 ---------- */
  var vcards = document.querySelectorAll(".vcard");

  function playCard(card) {
    var video = card.querySelector("video");
    var p = video.play();
    if (p && typeof p.catch === "function") p.catch(function () {});
    card.classList.add("playing");
  }

  function pauseCard(card) {
    var video = card.querySelector("video");
    video.pause();
    card.classList.remove("playing");
  }

  vcards.forEach(function (card) {
    var overlay = card.querySelector(".vcard-overlay");
    var video = card.querySelector("video");

    // 播放按钮 = 放大播放：进灯箱，原生控制条管暂停/全屏
    overlay.addEventListener("click", function () {
      openLightbox(card);
    });

    // 点画面本身同样进灯箱（悬停预览被遮罩挡住时点的是视频）
    video.addEventListener("click", function () {
      openLightbox(card);
    });

    if (hoverCapable) {
      card.addEventListener("mouseenter", function () {
        if (!card.classList.contains("playing")) playCard(card);
      });
      card.addEventListener("mouseleave", function () {
        if (card.classList.contains("playing")) pauseCard(card);
      });
    }
  });

  /* ---------- 截图画廊：左右按钮 ---------- */
  var gallery = document.getElementById("gallery-track");
  var prev = document.getElementById("gallery-prev");
  var next = document.getElementById("gallery-next");

  function scrollGallery(dir) {
    var figure = gallery.querySelector("figure");
    var step = figure ? figure.getBoundingClientRect().width + 20 : 300;
    gallery.scrollBy({ left: dir * step * 2, behavior: reduceMotion ? "auto" : "smooth" });
  }

  if (gallery && prev && next) {
    prev.addEventListener("click", function () {
      scrollGallery(-1);
    });
    next.addEventListener("click", function () {
      scrollGallery(1);
    });
  }

  /* 画廊滚动进度 */
  var progressBar = document.getElementById("gallery-progress-bar");
  if (gallery && progressBar) {
    function syncGalleryProgress() {
      var trackW = gallery.clientWidth;
      var total = gallery.scrollWidth;
      var max = total - trackW;
      var visibleRatio = Math.min(1, trackW / total);
      var barW = Math.max(0.15, visibleRatio) * 100;
      progressBar.style.width = barW + "%";
      var p = max > 0 ? gallery.scrollLeft / max : 0;
      progressBar.style.transform = "translateX(" + p * ((trackW * (100 - barW)) / 100) + "px)";
    }
    gallery.addEventListener("scroll", syncGalleryProgress, { passive: true });
    window.addEventListener("resize", syncGalleryProgress, { passive: true });
    syncGalleryProgress();
  }
})();
