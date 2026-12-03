const dialog = document.querySelector("#film-dialog");
const shell = dialog.querySelector(".player-shell");
const screen = shell.querySelector("video");
let captions = screen.querySelector("track");
const mediaError = shell.querySelector(".media-error");
const compact = window.matchMedia("(max-width: 640px)");
const films = {
  launch: { title: "Launch film", wide: 24, tall: 15 },
  demo: { title: "Product demo", wide: 19, tall: 12 },
};
const choices = [...shell.querySelectorAll("[data-select-film]")];
const controls = shell.querySelector(".player-controls");
const play = controls.querySelector('[data-action="play"]');
const sound = controls.querySelector('[data-action="sound"]');
const cc = controls.querySelector('[data-action="captions"]');
const full = controls.querySelector('[data-action="fullscreen"]');
const seek = controls.querySelector('input[type="range"]');
const elapsed = controls.querySelector(".elapsed");
const total = controls.querySelector(".total");
let opener = null;
let selected = "";
let runTime = 0;
let showCaptions = true;
let loading = 0;

function formatTime(time) {
  const seconds = Math.max(0, Math.floor(time));
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function setButton(button, icon, label) {
  button.querySelector("use").setAttribute("href", "#i-" + icon);
  button.setAttribute("aria-label", label);
  button.title = label;
}

function syncTimeline() {
  const duration = Number.isFinite(screen.duration) ? screen.duration : runTime;
  const current = Math.min(screen.currentTime, duration);
  seek.disabled = !duration || screen.readyState < 1;
  seek.max = duration;
  seek.value = current;
  seek.style.setProperty("--played", (duration ? (current / duration) * 100 : 0) + "%");
  const stamp = formatTime(current);
  const end = formatTime(Math.round(duration));
  elapsed.textContent = stamp;
  total.textContent = end;
  seek.setAttribute("aria-valuetext", stamp + " of " + end);
}

function startPlaying() {
  const request = loading;
  screen.play().catch((error) => {
    // Browsers can require an explicit press on the play button after opening.
    if (request === loading && dialog.open && error.name !== "AbortError" && error.name !== "NotAllowedError") {
      mediaError.hidden = false;
    }
  });
}

function togglePlayback() {
  if (screen.paused) startPlaying();
  else screen.pause();
}

function selectFilm(name) {
  loading++;
  screen.pause();
  selected = name;
  const shape = compact.matches ? "tall" : "wide";
  const base = "media/" + name + "-" + shape;
  const film = films[name];
  runTime = film[shape];
  dialog.dataset.shape = shape;
  shell.querySelector("#film-title").textContent = "File Tidy · " + film.title;
  for (const button of choices) button.setAttribute("aria-pressed", String(button.dataset.selectFilm === name));
  mediaError.hidden = true;
  mediaError.querySelector("a").href = base + ".mp4";
  screen.poster = base + ".jpg";
  // A fresh track lets WebKit finish loading a captioned film after a source switch.
  const nextCaptions = captions.cloneNode(false);
  nextCaptions.src = base + ".vtt";
  captions.replaceWith(nextCaptions);
  captions = nextCaptions;
  screen.src = base + ".mp4";
  screen.load();
  syncCaptions();
  syncTimeline();
  startPlaying();
}

for (const link of document.querySelectorAll("[data-open-film]")) {
  const name = link.dataset.openFilm;
  const updateLink = () => {
    const shape = compact.matches ? "tall" : "wide";
    const duration = films[name][shape];
    link.href = "media/" + name + "-" + shape + ".mp4";
    link.querySelector(".runtime").textContent = formatTime(duration);
    link.setAttribute("aria-label", "Play " + films[name].title.toLowerCase() + ", " + duration + " seconds");
  };
  updateLink();
  compact.addEventListener("change", updateLink);
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.showModal) return;
    event.preventDefault();
    opener = link;
    link.focus({ preventScroll: true });
    dialog.showModal();
    selectFilm(name);
  });
}

for (const choice of choices) {
  choice.addEventListener("click", () => {
    if (choice.dataset.selectFilm !== selected) selectFilm(choice.dataset.selectFilm);
  });
}

function syncPlay() {
  setButton(play, screen.paused ? "play" : "pause", screen.ended ? "Replay" : screen.paused ? "Play" : "Pause");
}
for (const event of ["play", "pause", "ended", "emptied"]) screen.addEventListener(event, syncPlay);
for (const event of ["loadedmetadata", "durationchange", "timeupdate", "seeked"])
  screen.addEventListener(event, syncTimeline);
play.addEventListener("click", togglePlayback);
screen.addEventListener("click", () => {
  if (!screen.controls) togglePlayback();
});
screen.addEventListener("keydown", (event) => {
  if (screen.controls) return;
  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    togglePlayback();
  }
});
seek.addEventListener("input", () => {
  screen.currentTime = Number(seek.value);
  syncTimeline();
});
seek.addEventListener("keydown", (event) => {
  const change = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
  if (!change) return;
  event.preventDefault();
  screen.currentTime = Math.max(0, Math.min(Number(seek.max), screen.currentTime + change));
  syncTimeline();
});
sound.addEventListener("click", () => {
  screen.muted = !screen.muted;
});
screen.addEventListener("volumechange", () =>
  setButton(sound, screen.muted ? "quiet" : "sound", screen.muted ? "Unmute" : "Mute"),
);
function syncCaptions() {
  if (!dialog.open || screen.controls) return;
  // Safari also exposes the embedded subtitle and forced tracks in these MP4s.
  // Use the dedicated English WebVTT so the captions button governs one track.
  for (const track of screen.textTracks) {
    if (
      track !== captions.track &&
      ["subtitles", "captions", "forced"].includes(track.kind) &&
      track.mode !== "disabled"
    ) {
      track.mode = "disabled";
    }
  }
  const mode = showCaptions ? "showing" : "disabled";
  if (captions.track.mode !== mode) captions.track.mode = mode;
  cc.setAttribute("aria-pressed", String(showCaptions));
}
screen.addEventListener("loadedmetadata", syncCaptions);
screen.addEventListener("canplay", syncCaptions);
screen.textTracks?.addEventListener("addtrack", syncCaptions);
screen.textTracks?.addEventListener("change", syncCaptions);
cc.addEventListener("click", () => {
  showCaptions = !showCaptions;
  syncCaptions();
});

function syncFullscreen() {
  const active = document.fullscreenElement === shell || dialog.classList.contains("expanded");
  setButton(full, active ? "collapse" : "expand", active ? "Exit full screen" : "Full screen");
}
function toggleExpanded() {
  dialog.classList.toggle("expanded");
  syncFullscreen();
}
full.addEventListener("click", async () => {
  if (document.fullscreenElement === shell) {
    await document.exitFullscreen();
    syncFullscreen();
  } else if (dialog.classList.contains("expanded")) {
    toggleExpanded();
  } else if (shell.requestFullscreen && document.fullscreenEnabled) {
    try {
      await shell.requestFullscreen();
      syncFullscreen();
    } catch {
      toggleExpanded();
    }
  } else if (screen.webkitEnterFullscreen && screen.webkitSupportsFullscreen) {
    screen.webkitEnterFullscreen();
  } else {
    toggleExpanded();
  }
});
document.addEventListener("fullscreenchange", syncFullscreen);
dialog.addEventListener("cancel", (event) => {
  if (!dialog.classList.contains("expanded")) return;
  event.preventDefault();
  toggleExpanded();
});
dialog.addEventListener("close", () => {
  // A queued close event can arrive after another film has already opened.
  if (dialog.open) return;
  loading++;
  dialog.classList.remove("expanded");
  if (document.fullscreenElement === shell) document.exitFullscreen().catch(() => {});
  syncFullscreen();
  screen.pause();
  screen.removeAttribute("src");
  captions.removeAttribute("src");
  screen.load();
  // Native dialogs usually restore the opener synchronously. Respect a later user focus change.
  if (document.activeElement === document.body || dialog.contains(document.activeElement)) {
    opener?.focus({ preventScroll: true });
  }
  opener = null;
});
screen.addEventListener("error", () => {
  if (dialog.open && screen.error) mediaError.hidden = false;
});
if (screen.canPlayType("video/mp4") && screen.textTracks) {
  screen.controls = false;
  controls.hidden = false;
}

const stateButtons = document.querySelector(".states");
const folderCells = [...document.querySelectorAll(".folder-exhibit td")];
const organizedFolders = folderCells.map((cell) => cell.textContent);
const stateNotes = {
  before: "All five files start in Downloads.",
  organized: "Three sorted, one duplicate, one for review.",
  restored: "All five files are back in Downloads.",
};
stateButtons.hidden = false;
for (const button of stateButtons.querySelectorAll("button")) {
  button.addEventListener("click", () => {
    const state = button.dataset.state;
    for (const choice of stateButtons.querySelectorAll("button")) {
      choice.setAttribute("aria-pressed", String(choice === button));
    }
    folderCells.forEach((cell, index) => {
      cell.textContent = state === "organized" ? organizedFolders[index] : "Downloads";
    });
    document.querySelector("#state-note").textContent = stateNotes[state];
    document.querySelector(".folder-exhibit").dataset.state = state;
  });
}
