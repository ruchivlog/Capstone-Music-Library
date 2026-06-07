// ============================================================================
// MICROSERVICES PORT DESCRIPTORS AND CONFIGURATIONS
// ============================================================================
const PLAYLIST_BASE_URL = "http://localhost:8083/playlists";
const MUSIC_SERVICE_BASE_URL = "http://localhost:8082/songs";
const token = localStorage.getItem("token");

// Global State Management Cache Structures
let volatilePlaylistsStorageCache = [];      // Holds basic playlist rows
let currentPlaylistSongsCache = [];          // Holds full songs for ACTIVE playlist
let globalMusicCatalogMock = [];             // Dynamic database song array loaded from Port 8082
let activeSelectedPlaylistId = null;
let extractedAuthenticatedUserId = 101;      // Default fallback pointer

// Player Feature States
let audioPlayerStates = { isPlaying: false, isShuffleActive: false, isRepeatActive: false };

// ============================================================================
// SECURITY AND AUTHENTICATION MATRIX CONTEXT
// ============================================================================
function parseJsonWebTokenPayload(rawJwtString) {
    try {
        if (!rawJwtString) return null;
        const base64UrlContent = rawJwtString.split('.')[1];
        const base64String = base64UrlContent.replace(/-/g, '+').replace(/_/g, '/');
        const decodedJsonPayload = decodeURIComponent(window.atob(base64String).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        return JSON.parse(decodedJsonPayload);
    } catch (error) {
        console.error("Token Handshake Interruption Error:", error);
        return null;
    }
}

function initializeSecurityContextIdentityBoundaries() {
    const payloadDataNode = parseJsonWebTokenPayload(token);
    const userIdFormElement = document.getElementById("userId");
    const telemetryBadge = document.getElementById("identityTelemetryBadge");

    if (payloadDataNode) {
        extractedAuthenticatedUserId = payloadDataNode.userId || payloadDataNode.id || 101;
        const fallbackNameString = payloadDataNode.sub || payloadDataNode.username || "Active Client";
        if (userIdFormElement) userIdFormElement.value = extractedAuthenticatedUserId;
        if (telemetryBadge) telemetryBadge.innerText = fallbackNameString;
    } else {
        extractedAuthenticatedUserId = 101; 
        if (userIdFormElement) userIdFormElement.value = "101";
        if (telemetryBadge) telemetryBadge.innerText = "Sandbox Space";
    }
}

function handleLogout() {
    localStorage.removeItem("token");
    alert("Security session ended successfully.");
    window.location.reload();
}

// ============================================================================
// DYNAMIC DATABASE SONG DISCOVERY FETCH (Music-Service Port 8082)
// ============================================================================
function populateGlobalCatalogMockData() {
    fetch(MUSIC_SERVICE_BASE_URL, {
        method: "GET",
        headers: { "Authorization": "Bearer " + token }
    })
    .then(res => res.json())
    .then(databaseSongs => {
        globalMusicCatalogMock = databaseSongs;
        filterShowroomCatalog("");
    })
    .catch(err => {
        console.error("Error connecting to Music Microservice database (Port 8082):", err);
        globalMusicCatalogMock = [
            { id: 1, title: "Bohemian Rhapsody", artist: "Queen", album: "A Night at the Opera", musicDirector: "Roy Thomas Baker", releaseDate: "1975-10-31" },
            { id: 2, title: "Hotel California", artist: "Eagles", album: "Hotel California", musicDirector: "Bill Szymczyk", releaseDate: "1976-12-08" },
            { id: 3, title: "Midnight City", artist: "M83", album: "Hurry Up, We're Dreaming", musicDirector: "Justin Meldal-Johnsen", releaseDate: "2011-10-18" },
            { id: 4, title: "Starboy", artist: "The Weeknd", album: "Starboy", musicDirector: "Daft Punk", releaseDate: "2016-09-21" }
        ];
        filterShowroomCatalog("");
    });
}

// ============================================================================
// PLAYLIST CORE CRUD MANAGEMENT
// ============================================================================
function loadPlaylists() {
    const statusPill = document.getElementById("gatewayStatusIndicator");
    
    fetch(`${PLAYLIST_BASE_URL}/user/${extractedAuthenticatedUserId}`, {
        method: "GET",
        headers: { "Authorization": "Bearer " + token, "Content-Type": "application/json" }
    })
    .then(res => {
        if (!res.ok) throw new Error();
        return res.json();
    })
    .then(data => {
        if (statusPill) {
            statusPill.className = "text-success small";
            statusPill.innerHTML = '<i class="fas fa-circle-check me-1"></i> Connected Node ($8083)';
        }
        volatilePlaylistsStorageCache = data;
        renderPlaylistsMenu(volatilePlaylistsStorageCache);
    })
    .catch(() => {
        if (statusPill) {
            statusPill.className = "text-warning small";
            statusPill.innerHTML = '<i class="fas fa-triangle-exclamation me-1"></i> Sandbox Engine Mode';
        }
        if (!volatilePlaylistsStorageCache || volatilePlaylistsStorageCache.length === 0) {
            volatilePlaylistsStorageCache = [
                { id: 901, name: "Chill Out Acoustic Mix", userId: extractedAuthenticatedUserId },
                { id: 902, name: "Late Night Coding (Lo-Fi)", userId: extractedAuthenticatedUserId }
            ];
        }
        renderPlaylistsMenu(volatilePlaylistsStorageCache);
    });
}

function renderPlaylistsMenu(playlists) {
    const container = document.getElementById("playlistList");
    const counterBadge = document.getElementById("collectionTracksCounter");
    if (!container) return;

    if (counterBadge) counterBadge.innerText = `${playlists.length} Folders`;

    if (!playlists || playlists.length === 0) {
        container.innerHTML = `<div class="text-center py-3 text-muted extra-small-text">No workspace folders.</div>`;
        return;
    }

    container.innerHTML = playlists.map(p => `
        <div class="sidebar-link justify-content-between py-1 px-2 ${activeSelectedPlaylistId === p.id ? 'active' : ''}" style="font-size: 13px; cursor:pointer;" onclick="selectActiveWorkspacePlaylist(${p.id})">
            <div class="d-flex align-items-center gap-2 text-truncate">
                <i class="fas fa-list-ul extra-small-text text-muted"></i>
                <span class="text-truncate">${escapeHtml(p.name)}</span>
            </div>
            <div class="d-flex align-items-center gap-1" onclick="event.stopPropagation();">
                <button class="btn btn-sm p-0 text-muted" onclick="triggerModifySequenceModal(${p.id}, '${escapeHtml(p.name)}')"><i class="fas fa-pen extra-small-text text-warning" style="font-size:10px;"></i></button>
                <button class="btn btn-sm p-0 text-muted" onclick="deletePlaylist(${p.id})"><i class="fas fa-times extra-small-text text-danger" style="font-size:10px;"></i></button>
            </div>
        </div>
    `).join("");
}

function createPlaylist() {
    const nameField = document.getElementById("playlistName");
    const inputTitleText = nameField.value.trim();
    if (!inputTitleText) return alert("Please enter a name for the playlist.");

    const playlistPayload = { name: inputTitleText, userId: extractedAuthenticatedUserId };

    fetch(PLAYLIST_BASE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify(playlistPayload)
    })
    .then(() => {
        nameField.value = "";
        loadPlaylists();
    })
    .catch(() => {
        volatilePlaylistsStorageCache.unshift({ id: Date.now(), name: inputTitleText, userId: extractedAuthenticatedUserId });
        nameField.value = "";
        renderPlaylistsMenu(volatilePlaylistsStorageCache);
    });
}

// ============================================================================
// PLAYLIST SONGS: SYNC, ADD, REMOVE, SEARCH
// ============================================================================
function selectActiveWorkspacePlaylist(playlistId) {
    activeSelectedPlaylistId = playlistId;
    renderPlaylistsMenu(volatilePlaylistsStorageCache); 

    const playlist = volatilePlaylistsStorageCache.find(p => p.id == playlistId);
    if (!playlist) return;

    document.getElementById("activePlaylistTitle").innerText = playlist.name;
    syncPlaylistSongsFromBackend(playlistId);
}

async function syncPlaylistSongsFromBackend(playlistId) {
    try {
        const res = await fetch(`${PLAYLIST_BASE_URL}/${playlistId}/songs`, {
            headers: { "Authorization": "Bearer " + token }
        });
        const playlistSongs = await res.json();
        const songDetails = await Promise.all(
            playlistSongs.map(async (rel) => {
                const songRes = await fetch(`${MUSIC_SERVICE_BASE_URL}/${rel.songId}`, {
                    headers: { "Authorization": "Bearer " + token }
                });
                return await songRes.json();
            })
        );
        currentPlaylistSongsCache = songDetails;
        renderSongsInsideCurrentPlaylistUI(songDetails);
    } catch (error) {
        console.error("Error syncing playlist songs:", error);
        if (!currentPlaylistSongsCache || currentPlaylistSongsCache.length === 0) {
            currentPlaylistSongsCache = [];
        }
        renderSongsInsideCurrentPlaylistUI(currentPlaylistSongsCache);
    }
}

function renderSongsInsideCurrentPlaylistUI(songsList) {
    const rowsTarget = document.getElementById("activePlaylistSongRowsTarget");
    if (!rowsTarget) return;

    if (!songsList || songsList.length === 0) {
        rowsTarget.innerHTML = `
            <div class="text-center py-5 text-muted small">
                <i class="fas fa-folder-open d-block mb-2 text-white-50"></i> This dataset directory is empty. Filter and append catalog files from the left column tracking array.
            </div>`;
        return;
    }

    let trackCounter = 1;
    rowsTarget.innerHTML = songsList.map(song => `
        <div class="track-row-item" onclick="stageTrackForPlayback(${song.id})">
            <div class="text-muted small">${trackCounter++}</div>
            <div class="d-flex align-items-center gap-3 overflow-hidden">
                <div class="track-mini-art"></div>
                <div class="text-truncate">
                    <span class="d-block text-white small fw-bold text-truncate" style="color: #ffffff !important;">${escapeHtml(song.title)}</span>
                </div>
            </div>
            <div class="text-truncate small" style="color: #b3b9c4 !important;">${escapeHtml(song.artist || song.singer)}</div>
            <div class="text-truncate small" style="color: #949aab !important;">${escapeHtml(song.album || 'Unknown Production')}</div>
            <div class="text-end" onclick="event.stopPropagation();">
                <button class="btn btn-sm btn-outline-danger border-0 px-2 py-0 extra-small-text" style="font-size:11px;" 
                        onclick="removeSongFromActivePlaylist(${song.id});">
                    <i class="fas fa-minus-circle"></i> Remove
                </button>
            </div>
        </div>
    `).join("");
}

function addSongToActivePlaylist(songId) {
    if (!activeSelectedPlaylistId) {
        alert("Action Aborted: Highlight an active playlist layout workspace from the left pane configuration first.");
        return;
    }

    fetch(`${PLAYLIST_BASE_URL}/${activeSelectedPlaylistId}/songs/${songId}`, {
        method: "POST",
        headers: { "Authorization": "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({}) 
    })
    .then(res => {
        if (!res.ok) throw new Error("Server rejected saving track");
        const addedSong = globalMusicCatalogMock.find(s => s.id == songId);
        if (addedSong && !currentPlaylistSongsCache.some(s => s.id == songId)) {
            currentPlaylistSongsCache.push(addedSong);
        }
        renderSongsInsideCurrentPlaylistUI(currentPlaylistSongsCache);
        syncPlaylistSongsFromBackend(activeSelectedPlaylistId);
    })
    .catch((err) => {
        console.error("Database storage failed, running visual cache append:", err);
        const matchingSong = globalMusicCatalogMock.find(s => s.id == songId);
        if (matchingSong && !currentPlaylistSongsCache.some(s => s.id == songId)) {
            currentPlaylistSongsCache.push(matchingSong);
        }
        renderSongsInsideCurrentPlaylistUI(currentPlaylistSongsCache);
    });
}

function removeSongFromActivePlaylist(songId) {
    if (!activeSelectedPlaylistId) return;

    currentPlaylistSongsCache = currentPlaylistSongsCache.filter(s => s.id != songId);
    renderSongsInsideCurrentPlaylistUI(currentPlaylistSongsCache);

    fetch(`${PLAYLIST_BASE_URL}/${activeSelectedPlaylistId}/songs/${songId}`, {
        method: "DELETE",
        headers: { "Authorization": "Bearer " + token }
    })
    .then(res => {
        if (!res.ok) throw new Error("Server rejected track deletion");
        syncPlaylistSongsFromBackend(activeSelectedPlaylistId);
    })
    .catch((err) => {
        console.error("Database deletion failed, keeping local visual cache layout:", err);
        renderSongsInsideCurrentPlaylistUI(currentPlaylistSongsCache);
    });
}

function filterSongsInsideCurrentPlaylist(queryText) {
    if (!activeSelectedPlaylistId) return;
    const filteredMatches = currentPlaylistSongsCache.filter(s => 
        (s.title || '').toLowerCase().includes(queryText.toLowerCase())
    );
    renderSongsInsideCurrentPlaylistUI(filteredMatches);
}

// ============================================================================
// GLOBAL REPOSITORIES AND CATALOG (BACKGROUND UPDATED TO MATCH DARK THEME)
// ============================================================================
function filterShowroomCatalog(queryText) {
    const filteredCatalog = globalMusicCatalogMock.filter(s => 
        (s.artist || '').toLowerCase().includes(queryText.toLowerCase()) ||
        (s.album || '').toLowerCase().includes(queryText.toLowerCase()) ||
        (s.title || '').toLowerCase().includes(queryText.toLowerCase())
    );

    const catalogContainer = document.getElementById("globalSongDiscoveryCatalog");
    if (!catalogContainer) return;

    if (filteredCatalog.length === 0) {
        catalogContainer.innerHTML = `<div class="text-muted text-center py-2" style="font-size:11px;">No matches.</div>`;
        return;
    }

    catalogContainer.innerHTML = filteredCatalog.map(song => `
        <div class="d-flex align-items-center justify-content-between p-2 rounded" style="font-size: 12px; margin-bottom:4px; background-color: #1a1d29 !important;">
            <div class="overflow-hidden me-2" style="cursor:pointer;" onclick="stageTrackForPlayback(${song.id})">
                <span class="d-block text-white text-truncate fw-bold" style="color: #ffffff !important;">${escapeHtml(song.title)}</span>
                <span class="text-truncate d-block" style="font-size:11px; color: #b3b9c4 !important;">${escapeHtml(song.artist || song.singer)}</span>
            </div>
            <button class="btn btn-sm p-0 text-info" onclick="addSongToActivePlaylist(${song.id})"><i class="fas fa-plus-circle"></i></button>
        </div>
    `).join("");
}

function triggerModifySequenceModal(id, currentName) {
    document.getElementById("editPlaylistId").value = id;
    document.getElementById("editPlaylistName").value = currentName;
    new bootstrap.Modal(document.getElementById('updatePlaylistModal')).show();
}

function commitPlaylistUpdateSequence() {
    const targetId = document.getElementById("editPlaylistId").value;
    const updatedNameValue = document.getElementById("editPlaylistName").value.trim();
    if (!updatedNameValue) return alert("Playlist name cannot be blank.");

    fetch(`${PLAYLIST_BASE_URL}/${targetId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify({ name: updatedNameValue, userId: extractedAuthenticatedUserId })
    })
    .then(() => {
        closeActiveBootstrapModalInstance();
        loadPlaylists();
        if (activeSelectedPlaylistId == targetId) {
            document.getElementById("activePlaylistTitle").innerText = updatedNameValue;
        }
    })
    .catch(() => {
        const entityRecord = volatilePlaylistsStorageCache.find(p => p.id == targetId);
        if (entityRecord) entityRecord.name = updatedNameValue;
        closeActiveBootstrapModalInstance();
        renderPlaylistsMenu(volatilePlaylistsStorageCache);
        if (activeSelectedPlaylistId == targetId) {
            document.getElementById("activePlaylistTitle").innerText = updatedNameValue;
        }
    });
}

// ============================================================================
// AUDIO CONTROL INTERFACES UTILITIES & RECOVERY ENGINE
// ============================================================================
function deletePlaylist(id) {
    if (!confirm("Are you sure you want to permanently delete this playlist folder?")) return;

    fetch(`${PLAYLIST_BASE_URL}/${id}`, {
        method: "DELETE",
        headers: { "Authorization": "Bearer " + token }
    })
    .then(() => {
        if (activeSelectedPlaylistId == id) activeSelectedPlaylistId = null;
        loadPlaylists();
        clearWorkspaceDisplay();
    })
    .catch(() => {
        volatilePlaylistsStorageCache = volatilePlaylistsStorageCache.filter(p => p.id != id);
        if (activeSelectedPlaylistId == id) activeSelectedPlaylistId = null;
        renderPlaylistsMenu(volatilePlaylistsStorageCache);
        clearWorkspaceDisplay();
    });
}

function stageTrackForPlayback(songId) {
    const song = currentPlaylistSongsCache.find(s => s.id == songId) || globalMusicCatalogMock.find(s => s.id == songId);
    if (song) {
        document.getElementById("dockedTrackTitle").innerText = song.title;
        document.getElementById("currentPlayingTrackDisplay").innerText = `${song.artist || song.singer} — ${song.album || 'Single Record Reference'}`;
        simulatePlaybackAction('Play');
    }
}

function simulatePlaybackAction(actionType) {
    const playBtnIcon = document.getElementById("btnPlay").querySelector("i");
    const labelIndicator = document.getElementById("currentPlayingTrackDisplay");

    if (actionType === "Play") {
        audioPlayerStates.isPlaying = true;
        playBtnIcon.className = "fas fa-pause";
    } else if (actionType === "Stop") {
        audioPlayerStates.isPlaying = false;
        playBtnIcon.className = "fas fa-play";
        document.getElementById("dockedTrackTitle").innerText = "Playback Stopped";
        labelIndicator.innerText = "Engine Idle State Layer";
    }
}

function togglePlayerFeature(featureType) {
    if (featureType === "Shuffle") {
        audioPlayerStates.isShuffleActive = !audioPlayerStates.isShuffleActive;
        document.getElementById("btnShuffle").classList.toggle("active-toggle", audioPlayerStates.isShuffleActive);
    } else if (featureType === "Repeat") {
        audioPlayerStates.isRepeatActive = !audioPlayerStates.isRepeatActive;
        document.getElementById("btnRepeat").classList.toggle("active-toggle", audioPlayerStates.isRepeatActive);
    }
}

function clearWorkspaceDisplay() {
    document.getElementById("activePlaylistTitle").innerText = "No Playlist Selected";
    document.getElementById("activePlaylistSongRowsTarget").innerHTML = `
        <div class="text-center py-5 text-muted small">
            Select a data node from the sidebar workspace to display active reference contents.
        </div>`;
}

function closeActiveBootstrapModalInstance() {
    const modalEl = document.getElementById('updatePlaylistModal');
    if (modalEl) {
        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (modalInstance) modalInstance.hide();
    }
}

function escapeHtml(stringText) {
    if (!stringText) return '';
    return String(stringText).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

document.addEventListener("DOMContentLoaded", () => {
    initializeSecurityContextIdentityBoundaries();
    populateGlobalCatalogMockData(); 
    loadPlaylists();
});