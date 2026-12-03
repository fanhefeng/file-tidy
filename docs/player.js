const dialog = document.querySelector("#film-dialog");
const screen = dialog.querySelector("video");
const captions = screen.querySelector("track");
const mediaError = dialog.querySelector(".media-error");
const compact = window.matchMedia("(max-width: 640px)");
const films = {
  launch: { title: "Launch film", wide: 24, tall: 15 },
  demo: { title: "Product demo", wide: 19, tall: 12 },
};
let opener = null;

for (const link of document.querySelectorAll("[data-open-film]")) {
  const name = link.dataset.openFilm;
  const updateHref = () => {
    link.href = "media/" + name + (compact.matches ? "-tall.mp4" : "-wide.mp4");
  };
  updateHref();
  compact.addEventListener("change", updateHref);

  link.addEventListener("click", async (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.showModal) return;
    event.preventDefault();
    opener = link;
    const shape = compact.matches ? "tall" : "wide";
    const base = "media/" + name + "-" + shape;
    dialog.dataset.shape = shape;
    dialog.querySelector("#film-title").textContent = films[name].title;
    dialog.querySelector("#film-details").textContent = films[name][shape] + " seconds · English captions";
    mediaError.hidden = true;
    mediaError.querySelector("a").href = link.href;
    screen.poster = base + ".jpg";
    screen.src = link.href;
    captions.src = base + ".vtt";
    dialog.showModal();
    try {
      await screen.play();
    } catch (error) {
      if (dialog.open && error.name !== "AbortError") mediaError.hidden = false;
    }
  });
}
dialog.addEventListener("close", () => {
  // A queued close event can arrive after another film has already opened.
  if (dialog.open) return;
  screen.pause();
  screen.removeAttribute("src");
  captions.removeAttribute("src");
  screen.load();
  opener?.focus({ preventScroll: true });
  opener = null;
});
screen.addEventListener("error", () => {
  if (dialog.open) mediaError.hidden = false;
});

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
