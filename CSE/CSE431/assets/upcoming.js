// The schedule and calendar links remain usable if scripts are disabled.
(() => {
  const list = document.getElementById("upcoming");
  const events = JSON.parse(document.getElementById("course-dates").textContent);
  const destinations = {
    "Next class": "Schedule",
    "Next quiz": "Quizzes",
    "Homework due": "Homework"
  };
  let previous;

  function refresh() {
    const now = Date.now() / 1000;
    const first = events.findIndex(([, end]) => end > now);
    if (previous === first) return;
    previous = first;
    const shown = new Set();
    list.replaceChildren();

    for (const [kind, end, date, label, href] of events) {
      if (end <= now || shown.has(kind)) continue;
      shown.add(kind);
      const term = document.createElement("dt");
      const detail = document.createElement("dd");
      const link = document.createElement("a");
      term.textContent = kind;
      link.href = href;
      link.textContent = "See in " + destinations[kind];
      detail.append(date + " · " + label + " (", link, ")");
      list.append(term, detail);
    }
    list.hidden = shown.size === 0;
    document.getElementById("coming-up").textContent =
      shown.size === 0 ? "Spring 2027 dates" : "Coming up";
  }

  refresh();
  window.addEventListener("pageshow", refresh);
  window.setInterval(refresh, 60000);
})();
