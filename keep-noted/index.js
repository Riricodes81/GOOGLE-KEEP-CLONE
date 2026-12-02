var pinSvg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">' +
  '<path d="M9.828.722a.5.5 0 0 1 .354.146l4.95 4.95a.5.5 0 0 1 0 .707c-.48.48-1.072.588-1.503.588-.177 0-.335-.018-.46-.039l-3.134 3.134a6 6 0 0 1 .16 1.013c.046.702-.032 1.687-.72 2.375a.5.5 0 0 1-.707 0l-2.829-2.828-3.182 3.182c-.195.195-1.219.902-1.414.707s.512-1.22.707-1.414l3.182-3.182-2.828-2.829a.5.5 0 0 1 0-.707c.688-.688 1.673-.767 2.375-.72a6 6 0 0 1 1.013.16l3.134-3.133a3 3 0 0 1-.04-.461c0-.43.108-1.022.589-1.503a.5.5 0 0 1 .353-.146"/>' +
  "</svg>";

var dragSvg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">' +
  '<circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/>' +
  '<circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/>' +
  '<circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/>' +
  "</svg>";

var notes = JSON.parse(localStorage.getItem("notes")) || [];
var newNotePinned = false;

var createNote = document.getElementById("createNote");
var titleInput = document.getElementById("noteTitle");
var bodyInput = document.getElementById("noteBody");
var createPin = document.getElementById("createPin");
var closeBtn = document.getElementById("closeBtn");
var searchInput = document.getElementById("searchInput");
var menuBtn = document.getElementById("menuBtn");
var themeBtn = document.getElementById("themeBtn");
var sidebarBackdrop = document.getElementById("sidebarBackdrop");

var pinnedGrid = document.getElementById("pinnedGrid");
var othersGrid = document.getElementById("othersGrid");
var pinnedLabel = document.getElementById("pinnedLabel");
var othersLabel = document.getElementById("othersLabel");

var dragState = null;

function saveNotes() {
  localStorage.setItem("notes", JSON.stringify(notes));
}

notes.forEach(function (note, index) {
  if (!note.id) {
    note.id = Date.now() + index;
  }
  note.pinned = note.pinned === true;
});
saveNotes();

function findNote(id) {
  id = Number(id);
  for (var i = 0; i < notes.length; i++) {
    if (notes[i].id === id) {
      return notes[i];
    }
  }
  return null;
}

function togglePin(id) {
  var note = findNote(id);
  if (!note) {
    return;
  }
  note.pinned = !note.pinned;
  saveNotes();
  showNotes();
}

function deleteNote(id) {
  id = Number(id);
  notes = notes.filter(function (note) {
    return note.id !== id;
  });
  saveNotes();
  showNotes();
}

function createCard(note) {
  var card = document.createElement("article");
  card.className = "note";
  card.dataset.id = String(note.id);

  var pinBtn = document.createElement("button");
  pinBtn.type = "button";
  pinBtn.className = "pin-btn" + (note.pinned ? " active" : "");
  pinBtn.title = note.pinned ? "Unpin note" : "Pin note";
  pinBtn.setAttribute("aria-label", pinBtn.title);
  pinBtn.setAttribute("aria-pressed", note.pinned ? "true" : "false");
  pinBtn.innerHTML = pinSvg;
  pinBtn.addEventListener("click", function (event) {
    event.stopPropagation();
    togglePin(note.id);
  });

  var title = document.createElement("h3");
  title.textContent = note.title;

  var body = document.createElement("p");
  body.textContent = note.body;

  var handle = document.createElement("button");
  handle.type = "button";
  handle.className = "drag-handle";
  handle.title = "Drag to reorder";
  handle.setAttribute("aria-label", "Drag to reorder");
  handle.innerHTML = dragSvg;

  var delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "delete-btn";
  delBtn.title = "Delete note";
  delBtn.setAttribute("aria-label", "Delete note");
  delBtn.textContent = "Delete";
  delBtn.addEventListener("click", function (event) {
    event.stopPropagation();
    deleteNote(note.id);
  });

  card.appendChild(pinBtn);
  if (note.title !== "") {
    card.appendChild(title);
  }
  card.appendChild(body);
  card.appendChild(handle);
  card.appendChild(delBtn);

  card.addEventListener("pointerdown", onPointerDown);
  return card;
}

function showNotes() {
  var search = searchInput.value.toLowerCase();
  var pinnedCount = 0;
  var othersCount = 0;

  pinnedGrid.innerHTML = "";
  othersGrid.innerHTML = "";

  notes.forEach(function (note) {
    var text = (note.title + " " + note.body).toLowerCase();
    if (text.indexOf(search) === -1) {
      return;
    }

    var card = createCard(note);
    if (note.pinned) {
      pinnedGrid.appendChild(card);
      pinnedCount++;
    } else {
      othersGrid.appendChild(card);
      othersCount++;
    }
  });

  pinnedLabel.classList.toggle("is-hidden", pinnedCount === 0);
  pinnedGrid.classList.toggle("is-hidden", pinnedCount === 0);
  othersLabel.classList.toggle("is-hidden", !(pinnedCount > 0 && othersCount > 0));
}

function closeCreateBox() {
  var title = titleInput.value.trim();
  var body = bodyInput.value.trim();

  if (title !== "" || body !== "") {
    notes.unshift({
      id: Date.now(),
      title: title,
      body: body,
      pinned: newNotePinned
    });
    saveNotes();
    showNotes();
  }

  titleInput.value = "";
  bodyInput.value = "";
  newNotePinned = false;
  createPin.classList.remove("active");
  createPin.setAttribute("aria-pressed", "false");
  createNote.classList.remove("expanded");
  closeBtn.blur();
}

function gridColumnCount(grid) {
  var template = window.getComputedStyle(grid).gridTemplateColumns;
  if (!template || template === "none") {
    return 1;
  }
  return template.split(" ").length;
}

function moveNote(movingId, targetId, before, destPinned) {
  movingId = Number(movingId);
  var moving = findNote(movingId);
  if (!moving) {
    return;
  }

  notes = notes.filter(function (note) {
    return note.id !== movingId;
  });

  if (destPinned === true || destPinned === false) {
    moving.pinned = destPinned;
  }

  if (targetId == null) {
    if (moving.pinned) {
      var lastPinned = -1;
      for (var i = 0; i < notes.length; i++) {
        if (notes[i].pinned) {
          lastPinned = i;
        }
      }
      notes.splice(lastPinned + 1, 0, moving);
    } else {
      notes.push(moving);
    }
  } else {
    var index = -1;
    targetId = Number(targetId);
    for (var j = 0; j < notes.length; j++) {
      if (notes[j].id === targetId) {
        index = j;
        break;
      }
    }
    if (index === -1) {
      notes.push(moving);
    } else {
      notes.splice(before ? index : index + 1, 0, moving);
    }
  }

  saveNotes();
  showNotes();
}

function clearDropMarkers() {
  var marked = document.querySelectorAll(".drop-before, .drop-after, .drop-above, .drop-below, .drop-grid");
  for (var i = 0; i < marked.length; i++) {
    marked[i].classList.remove("drop-before", "drop-after", "drop-above", "drop-below", "drop-grid");
  }
}

function endDrag() {
  if (!dragState) {
    return;
  }
  dragState.card.classList.remove("dragging");
  document.body.classList.remove("is-dragging");
  clearDropMarkers();
  dragState = null;
}

function dropTargetFromPoint(x, y) {
  var previous = dragState.card.style.pointerEvents;
  dragState.card.style.pointerEvents = "none";
  var element = document.elementFromPoint(x, y);
  dragState.card.style.pointerEvents = previous;

  if (!element) {
    return null;
  }

  var card = element.closest(".note");
  if (card && card !== dragState.card) {
    var rect = card.getBoundingClientRect();
    var cols = gridColumnCount(card.parentElement);
    var before;
    var edge;
    if (cols <= 1) {
      before = y < rect.top + rect.height / 2;
      edge = before ? "drop-above" : "drop-below";
    } else {
      before = x < rect.left + rect.width / 2;
      edge = before ? "drop-before" : "drop-after";
    }
    return {
      card: card,
      before: before,
      edge: edge,
      pinned: card.parentElement.id === "pinnedGrid"
    };
  }

  var grid = element.closest(".notes-grid");
  if (grid && !grid.classList.contains("is-hidden")) {
    return {
      card: null,
      grid: grid,
      pinned: grid.id === "pinnedGrid"
    };
  }

  return null;
}

function onPointerDown(event) {
  if (event.button !== undefined && event.button !== 0) {
    return;
  }

  var handle = event.target.closest(".drag-handle");
  if (!handle) {
    return;
  }

  var card = handle.closest(".note");
  if (!card) {
    return;
  }

  event.preventDefault();
  handle.setPointerCapture(event.pointerId);

  dragState = {
    id: card.dataset.id,
    card: card,
    pointerId: event.pointerId,
    active: false,
    startX: event.clientX,
    startY: event.clientY,
    drop: null
  };
}

function onPointerMove(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) {
    return;
  }

  var dx = event.clientX - dragState.startX;
  var dy = event.clientY - dragState.startY;

  if (!dragState.active) {
    if (Math.hypot(dx, dy) < 4) {
      return;
    }
    dragState.active = true;
    dragState.card.classList.add("dragging");
    document.body.classList.add("is-dragging");
  }

  event.preventDefault();

  if (event.clientY < 72) {
    window.scrollBy(0, -14);
  } else if (event.clientY > window.innerHeight - 72) {
    window.scrollBy(0, 14);
  }

  clearDropMarkers();
  var drop = dropTargetFromPoint(event.clientX, event.clientY);
  dragState.drop = drop;

  if (!drop) {
    return;
  }

  if (drop.card) {
    drop.card.classList.add(drop.edge);
  } else if (drop.grid) {
    drop.grid.classList.add("drop-grid");
  }
}

function onPointerUp(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) {
    return;
  }

  var state = dragState;
  var drop = state.drop;
  endDrag();

  if (!state.active || !drop) {
    return;
  }

  if (drop.card) {
    moveNote(state.id, drop.card.dataset.id, drop.before, drop.pinned);
  } else if (drop.grid) {
    moveNote(state.id, null, false, drop.pinned);
  }
}

function onPointerCancel(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) {
    return;
  }
  endDrag();
}

function openCreateBox() {
  createNote.classList.add("expanded");
}

bodyInput.addEventListener("focus", openCreateBox);
titleInput.addEventListener("focus", openCreateBox);
createNote.addEventListener("pointerdown", openCreateBox);

createPin.addEventListener("click", function () {
  newNotePinned = !newNotePinned;
  createPin.classList.toggle("active", newNotePinned);
  createPin.setAttribute("aria-pressed", newNotePinned ? "true" : "false");
});

closeBtn.addEventListener("click", closeCreateBox);

searchInput.addEventListener("input", showNotes);

menuBtn.addEventListener("click", function () {
  document.body.classList.toggle("sidebar-toggled");
});

sidebarBackdrop.addEventListener("click", function () {
  document.body.classList.remove("sidebar-toggled");
});

if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark");
  themeBtn.textContent = "☀️";
  themeBtn.setAttribute("aria-label", "Switch to light mode");
} else {
  themeBtn.setAttribute("aria-label", "Switch to dark mode");
}

themeBtn.addEventListener("click", function () {
  document.body.classList.toggle("dark");
  var dark = document.body.classList.contains("dark");
  localStorage.setItem("theme", dark ? "dark" : "light");
  themeBtn.textContent = dark ? "☀️" : "🌙";
  themeBtn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
});

document.addEventListener("pointermove", onPointerMove);
document.addEventListener("pointerup", onPointerUp);
document.addEventListener("pointercancel", onPointerCancel);

showNotes();
