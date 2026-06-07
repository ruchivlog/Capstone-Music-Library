const BASE_URL = "http://localhost:8082/songs";

// Initialize Bootstrap Modal variable
let editModalInstance;

// ================= LOAD SONGS =================
function loadSongs() {
  fetch(BASE_URL)
    .then(res => res.json())
    .then(data => renderSongs(data))
    .catch(err => console.log("LOAD ERROR:", err));
}

// ================= RENDER TO TABLE =================
function renderSongs(songs) {
  const container = document.getElementById("songList");
  if (!container) return;

  if (songs.length === 0) {
    container.innerHTML = `
      <tr>
        <td colspan="4" class="text-center py-4 text-muted">No tracks found matching criteria.</td>
      </tr>`;
    return;
  }

  container.innerHTML = songs.map(song => `
    <tr class="song-row">
      <td>
        <div class="fw-bold text-white mb-1">${song.title}</div>
        <div class="text-secondary small">${song.artist}</div>
      </td>
      <td class="text-secondary align-middle">
        ${song.musicDirector ? song.musicDirector : '<em class="opacity-50">N/A</em>'}
      </td>
      <td class="text-secondary align-middle">
        ${song.album ? song.album : '<em class="opacity-50">Single Track</em>'}
      </td>
      <td class="text-end align-middle">
        <button class="btn btn-sm btn-outline-light rounded-pill px-3 me-2" 
                onclick="openEditModal(${song.id}, '${escapeHtml(song.title)}', '${escapeHtml(song.artist)}', '${escapeHtml(song.musicDirector)}', '${escapeHtml(song.album)}', '${song.releaseDate}')">
          <i class="fas fa-edit me-1"></i> Edit
        </button>
        <button class="btn btn-sm btn-outline-danger rounded-pill px-3" onclick="deleteSong(${song.id})">
          <i class="fas fa-trash-alt me-1"></i> Delete
        </button>
      </td>
    </tr>
  `).join("");
}

// ================= ADD SONG =================
function addSong() {
  const title = document.getElementById("title")?.value;
  const artist = document.getElementById("artist")?.value;
  const musicDirector = document.getElementById("musicDirector")?.value;
  const album = document.getElementById("album")?.value;
  const date = document.getElementById("date")?.value;

  if (!title || !artist) {
    alert("Title and Artist fields are mandatory.");
    return;
  }

  const song = {
    title,
    artist,
    musicDirector: musicDirector ? musicDirector : "N/A",
    album,
    releaseDate: date ? date : null
  };

  fetch(BASE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(song)
  })
  .then(res => {
    if (!res.ok) throw new Error("ADD FAILED");
    return res.json();
  })
  .then(() => {
    alert("Song Added Successfully 🎵");
    clearForm();
    loadSongs();
  })
  .catch(err => console.log("ADD ERROR:", err));
}

// ================= OPEN EDIT MODAL =================
function openEditModal(id, title, artist, director, album, date) {
  document.getElementById("editId").value = id;
  document.getElementById("editTitle").value = title === "undefined" ? "" : title;
  document.getElementById("editArtist").value = artist === "undefined" ? "" : artist;
  document.getElementById("editMusicDirector").value = (director === "undefined" || director === "N/A") ? "" : director;
  document.getElementById("editAlbum").value = album === "undefined" ? "" : album;
  document.getElementById("editDate").value = (date === "undefined" || date === "null") ? "" : date;

  // Trigger structural modal pop
  if(!editModalInstance) {
    editModalInstance = new bootstrap.Modal(document.getElementById('editModal'));
  }
  editModalInstance.show();
}

// ================= UPDATE SONG (PUT) =================
function updateSong() {
  const id = document.getElementById("editId").value;
  const title = document.getElementById("editTitle").value;
  const artist = document.getElementById("editArtist").value;
  const musicDirector = document.getElementById("editMusicDirector").value;
  const album = document.getElementById("editAlbum").value;
  const date = document.getElementById("editDate").value;

  if (!title || !artist) {
    alert("Title and Artist fields cannot be empty.");
    return;
  }

  const updatedSong = {
    id: parseInt(id),
    title,
    artist,
    musicDirector: musicDirector ? musicDirector : "N/A",
    album,
    releaseDate: date ? date : null
  };

  // Sends the modified entity via a PUT request to your Spring Boot endpoint
  fetch(`${BASE_URL}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updatedSong)
  })
  .then(res => {
    if (!res.ok) throw new Error("UPDATE FAILED");
    return res.json();
  })
  .then(() => {
    alert("Track Updated Successfully 📝");
    editModalInstance.hide();
    loadSongs();
  })
  .catch(err => console.log("UPDATE ERROR:", err));
}

// ================= DELETE SONG =================
function deleteSong(id) {
  if (!confirm("Are you sure you want to delete this song?")) return;

  fetch(`${BASE_URL}/${id}`, {
    method: "DELETE"
  })
  .then(() => {
    alert("Track Removed from Catalog ❌");
    loadSongs();
  })
  .catch(err => console.log("DELETE ERROR:", err));
}

// ================= SEARCH =================
function searchSong(value) {
  fetch(BASE_URL)
    .then(res => res.json())
    .then(data => {
      const filtered = data.filter(song =>
        song.title.toLowerCase().includes(value.toLowerCase()) ||
        song.artist.toLowerCase().includes(value.toLowerCase()) ||
        (song.musicDirector && song.musicDirector.toLowerCase().includes(value.toLowerCase()))
      );
      renderSongs(filtered);
    });
}

// ================= CLEAR FORM =================
function clearForm() {
  document.getElementById("title").value = "";
  document.getElementById("artist").value = "";
  document.getElementById("musicDirector").value = "";
  document.getElementById("album").value = "";
  document.getElementById("date").value = "";
}

// Safe string parser function for attributes injection
function escapeHtml(str) {
  if(!str) return "";
  return str.replace(/'/g, "\\'");
}

// Initialize on page ready state
document.addEventListener("DOMContentLoaded", loadSongs);