const portraitQuery = window.matchMedia("(max-width: 640px)");

for (const figure of document.querySelectorAll("[data-film]")) {
  const video = figure.querySelector("video");
  const track = video.querySelector("track");
  const play = figure.querySelector(".watch");
  const error = figure.querySelector(".media-error");
  const duration = figure.querySelector(".duration");

  function chooseCut() {
    const shape = portraitQuery.matches ? "tall" : "wide";
    if (figure.dataset.shape === shape || (video.currentTime > 0 && !video.ended)) return;
    const base = "media/" + figure.dataset.film + "-" + shape;
    figure.dataset.shape = shape;
    video.poster = base + ".jpg";
    video.src = base + ".mp4";
    track.src = base + ".vtt";
    error.querySelector("a").href = video.src;
    duration.textContent = shape === "tall" ? figure.dataset.tallDuration : figure.dataset.wideDuration;
    video.load();
  }

  function showPoster() {
    video.controls = false;
    video.tabIndex = -1;
    play.hidden = false;
    error.hidden = true;
  }

  function pauseOtherFilms() {
    for (const other of document.querySelectorAll("video")) {
      if (other !== video && !other.paused) other.pause();
    }
  }

  play.addEventListener("click", async () => {
    pauseOtherFilms();
    play.hidden = true;
    video.controls = true;
    video.tabIndex = 0;
    video.focus({ preventScroll: true });
    try {
      await video.play();
    } catch {
      video.controls = true;
      error.hidden = false;
    }
  });
  video.addEventListener("play", () => {
    error.hidden = true;
    if (!video.paused) pauseOtherFilms();
  });
  video.addEventListener("ended", () => {
    const hadFocus = document.activeElement === video;
    chooseCut();
    video.load();
    showPoster();
    if (hadFocus) play.focus({ preventScroll: true });
  });
  video.addEventListener("error", () => {
    play.hidden = true;
    error.hidden = false;
  });
  portraitQuery.addEventListener("change", chooseCut);
  chooseCut();
  showPoster();
}
