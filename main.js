// SpecSpot: video slots with an "in production" fallback.
// Each <figure class="slot" data-video="..." data-poster="..."> starts with the placard showing.
// If the video file loads, the placard is swapped for the video. If it is missing, nothing changes.

(function () {
  document.documentElement.classList.add("js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var slots = document.querySelectorAll(".slot[data-video]");

  slots.forEach(function (slot) {
    var frame = slot.querySelector(".frame");
    var title = slot.querySelector(".cap-title");
    var name = title ? title.textContent.trim() : "Spot";

    var video = document.createElement("video");
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.setAttribute("aria-label", name + " (muted, loops)");

    var posterUrl = slot.getAttribute("data-poster");

    video.addEventListener("loadedmetadata", function () {
      // Poster is only asked for once the video exists, and only set if the image loads.
      if (posterUrl) {
        var img = new Image();
        img.onload = function () { video.poster = posterUrl; };
        img.src = posterUrl;
      }
      slot.classList.add("is-ready");
      frame.insertBefore(video, frame.firstChild);
      addControls(slot, frame, video, name);
      watch(slot, video);
    }, { once: true });

    // Missing or unplayable file: keep the placard. Mark it so it is easy to inspect.
    video.addEventListener("error", function () {
      slot.classList.add("is-missing");
    }, { once: true });

    video.src = slot.getAttribute("data-video");
  });

  function addControls(slot, frame, video, name) {
    var bar = document.createElement("div");
    bar.className = "controls";

    var play = button("ctl", "");
    var sound = button("ctl", "Sound on");
    sound.setAttribute("aria-pressed", "false");
    play.setAttribute("aria-label", "Play " + name);
    sound.setAttribute("aria-label", "Sound for " + name);

    function syncPlay() {
      play.textContent = video.paused ? "Play" : "Pause";
      play.setAttribute("aria-label", (video.paused ? "Play " : "Pause ") + name);
    }
    video.addEventListener("play", syncPlay);
    video.addEventListener("pause", syncPlay);
    syncPlay();

    play.addEventListener("click", function () {
      slot.dataset.userPaused = video.paused ? "" : "1";
      if (video.paused) { video.play().catch(function () {}); } else { video.pause(); }
    });

    sound.addEventListener("click", function () {
      video.muted = !video.muted;
      sound.textContent = video.muted ? "Sound on" : "Sound off";
      sound.setAttribute("aria-pressed", String(!video.muted));
      if (!video.muted && video.paused) { video.play().catch(function () {}); }
    });

    bar.appendChild(play);
    bar.appendChild(sound);
    frame.appendChild(bar);
  }

  // Autoplay muted while on screen, unless the visitor prefers reduced motion or paused it.
  function watch(slot, video) {
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          if (!reduceMotion.matches && !slot.dataset.userPaused) {
            video.play().catch(function () {});
          }
        } else if (!video.paused) {
          video.pause();
        }
      });
    }, { threshold: 0.4 });
    io.observe(slot);
  }

  function button(cls, text) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.textContent = text;
    return b;
  }
})();
