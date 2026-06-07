// ============================================================================
// MICROSERVICES PORT DESCRIPTORS AND CONFIGURATIONS
// ============================================================================
const PLAYLIST_BASE_URL = "http://localhost:8083/playlists";
const MUSIC_SERVICE_BASE_URL = "http://localhost:8082/songs";
const token = localStorage.getItem("token");

// Global State Management Cache Structures
let volatilePlaylistsStorageCache = [];      // Holds basic playlist rows: [{id, name, userId}]
let currentPlaylistSongsCache = [];          // Holds full hydated song objects for the ACTIVE playlist
let globalMusicCatalogMock = [];             // Dynamic database song array loaded from Port 8082
let activeSelectedPlaylistId = null;
let extractedAuthenticatedUserId = 101;      // Default sandbox/fallback identity pointer

// Player Feature States
let audioPlayerStates = { isPlaying: false, isShuffleActive: false, isRepeatActive: false };

// ============================================================================
// SECURITY AND AUTHENTICATION MATRIX CONTEXT (User Story #1)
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
        if (telemetryBadge) telemetryBadge.innerText = `Subject: ${fallbackNameString}`;
    } else {
        extractedAuthenticatedUserId = 101; 
        if (userIdFormElement) userIdFormElement.value = "101";
        if (telemetryBadge) telemetryBadge.innerText = "Context Mode: Sandbox Environment";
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
            { id: 2, title: "Hotel California", artist: "Eagles", album: "Hotel California", musicDirector: "Bill Szymczyk", releaseDate: "1976-12-08" }
        ];
        filterShowroomCatalog("");
    });
}

// ============================================================================
// PLAYLIST CORE CRUD MANAGEMENT (User Stories #5, #7, #10)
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
            statusPill.className = "system-status-pill connected";
            statusPill.innerHTML = '<i class="fas fa-circle-check me-1"></i> Microservice Online ($8083)';
        }
        volatilePlaylistsStorageCache = data;
        renderPlaylistsMenu(volatilePlaylistsStorageCache);
    })
    .catch(() => {
        if (statusPill) {
            statusPill.className = "system-status-pill text-warning";
            statusPill.innerHTML = '<i class="fas fa-triangle-exclamation me-1"></i> Service Offline - Sandbox Active';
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
        container.innerHTML = `<div class="text-center py-4 text-muted small border border-secondary rounded-3">No playlists found.</div>`;
        return;
    }

    container.innerHTML = playlists.map(p => `
        <div class="playlist-row-card d-flex align-items-center justify-content-between ${activeSelectedPlaylistId === p.id ? 'active' : ''}" onclick="selectActiveWorkspacePlaylist(${p.id})">
            <div class="d-flex align-items-center gap-2 overflow-hidden">
                <div class="playlist-icon-frame"><i class="fas fa-music"></i></div>
                <div class="overflow-hidden">
                    <h6 class="m-0 fw-bold text-truncate text-white" style="font-size: 14px;">${escapeHtml(p.name)}</h6>
                    <small class="text-muted extra-small-text d-block" style="font-size: 11px;">System Node ID: #0${p.id}</small>
                </div>
            </div>
            <div class="d-flex align-items-center gap-1" onclick="event.stopPropagation();">
                <button class="btn btn-sm text-muted p-1" onclick="triggerModifySequenceModal(${p.id}, '${escapeHtml(p.name)}')">
                    <i class="fas fa-pen text-warning"></i>
                </button>
                <button class="btn btn-sm text-danger p-1" onclick="deletePlaylist(${p.id})">
                    <i class="fas fa-trash-can"></i>
                </button>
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

// ============================================================================
// PLAYLIST SONGS: SYNC, ADD, REMOVE, SEARCH (User Stories #3, #6, #8, #11)
// ============================================================================
function selectActiveWorkspacePlaylist(playlistId) {
    activeSelectedPlaylistId = playlistId;
    renderPlaylistsMenu(volatilePlaylistsStorageCache); 

    const playlist = volatilePlaylistsStorageCache.find(p => p.id == playlistId);
    if (!playlist) return;

    document.getElementById("activePlaylistTitle").innerText = playlist.name;
    syncPlaylistSongsFromBackend(playlistId);
}

// Your async database logic
async function syncPlaylistSongsFromBackend(playlistId) {
    try {
        // Step 1: Get playlist-song mapping from playlist-service
        const res = await fetch(`${PLAYLIST_BASE_URL}/${playlistId}/songs`, {
            headers: { "Authorization": "Bearer " + token }
        });

        const playlistSongs = await res.json();

        // Step 2: Fetch real song details from music-service
        const songDetails = await Promise.all(
            playlistSongs.map(async (rel) => {
                const songRes = await fetch(`http://localhost:8082/songs/${rel.songId}`, {
                    headers: { "Authorization": "Bearer " + token }
                });
                return await songRes.json();
            })
        );

        // Step 3: Update UI cache
        currentPlaylistSongsCache = songDetails;

        // Step 4: Render UI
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
                <i class="fas fa-music-slash fa-xl mb-2 text-secondary d-block"></i> No tracks map to this playlist.
            </div>`;
        return;
    }

    rowsTarget.innerHTML = songsList.map(song => `
        <div class="track-row-item" onclick="showTrackDetailsAlert(${song.id})">
            <div>
                <h6 class="m-0 fw-bold text-white small">${escapeHtml(song.title)}</h6>
                <small class="text-muted extra-small-text" style="font-size:11.5px;">
                    Artist: ${escapeHtml(song.artist || song.singer)} | Dir: ${escapeHtml(song.musicDirector)}
                </small>
            </div>
            <button class="btn btn-sm btn-outline-danger px-2 py-1" style="font-size:11px;" 
                    onclick="event.stopPropagation(); removeSongFromActivePlaylist(${song.id});">
                <i class="fas fa-minus-circle me-1"></i> Remove
            </button>
        </div>
    `).join("");
}
// FIXED: Added clear content-type, authorization headers, and a body instantiation matching PlaylistSongController
// FIXED: Added clear content-type, authorization headers, and immediate UI rendering
function addSongToActivePlaylist(songId) {
    if (!activeSelectedPlaylistId) {
        alert("Action Aborted: Please highlight an active playlist folder from the left pane first.");
        return;
    }

    fetch(`${PLAYLIST_BASE_URL}/${activeSelectedPlaylistId}/songs/${songId}`, {
        method: "POST",
        headers: { 
            "Authorization": "Bearer " + token,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({}) 
    })
    .then(res => {
        if (!res.ok) throw new Error("Server rejected saving track");
        
        // 1. Find the song object from your global catalog list
        const addedSong = globalMusicCatalogMock.find(s => s.id == songId);
        
        // 2. Prevent adding duplicates to your local dashboard view array
        if (addedSong && !currentPlaylistSongsCache.some(s => s.id == songId)) {
            currentPlaylistSongsCache.push(addedSong);
        }
        
        // CRITICAL FIX: Instantly redraw the dashboard rows layout view!
        renderSongsInsideCurrentPlaylistUI(currentPlaylistSongsCache);
        
        // 3. Keep the background data synced with your running microservice state instance
        syncPlaylistSongsFromBackend(activeSelectedPlaylistId);
    })
    .catch((err) => {
        console.error("Database storage failed, running visual cache append:", err);
        const matchingSong = globalMusicCatalogMock.find(s => s.id == songId);
        if (matchingSong && !currentPlaylistSongsCache.some(s => s.id == songId)) {
            currentPlaylistSongsCache.push(matchingSong);
        }
        // Fallback UI rendering
        renderSongsInsideCurrentPlaylistUI(currentPlaylistSongsCache);
    });
}

// Hits: DELETE /playlists/{playlistId}/songs/{songId}
function removeSongFromActivePlaylist(songId) {
    if (!activeSelectedPlaylistId) return;

    // 1. INSTANT DASHBOARD REMIVAL (Optimistic Update)
    // Filter out the song from the local UI cache immediately 
    currentPlaylistSongsCache = currentPlaylistSongsCache.filter(s => s.id != songId);
    
    // Redraw the center dashboard layout instantly on click
    renderSongsInsideCurrentPlaylistUI(currentPlaylistSongsCache);

    // 2. DISPATCH CALL TO BACKEND PIPELINE IN THE BACKGROUND
    fetch(`${PLAYLIST_BASE_URL}/${activeSelectedPlaylistId}/songs/${songId}`, {
        method: "DELETE",
        headers: { 
            "Authorization": "Bearer " + token 
        }
    })
    .then(res => {
        if (!res.ok) throw new Error("Server rejected track deletion");
        // 3. Safely sync state configuration background indicators
        syncPlaylistSongsFromBackend(activeSelectedPlaylistId);
    })
    .catch((err) => {
        console.error("Database deletion failed, keeping local visual cache layout:", err);
        // Fallback safety checkpoint redraw
        renderSongsInsideCurrentPlaylistUI(currentPlaylistSongsCache);
    });
}
// User Story #6: Local dynamic search filter inside your selected playlist
function filterSongsInsideCurrentPlaylist(queryText) {
    if (!activeSelectedPlaylistId) return;
    
    const filteredMatches = currentPlaylistSongsCache.filter(s => 
        (s.title || '').toLowerCase().includes(queryText.toLowerCase())
    );
    renderSongsInsideCurrentPlaylistUI(filteredMatches);
}

// User Story #4: Query Global Showroom Catalog 
function filterShowroomCatalog(queryText) {
    const filteredCatalog = globalMusicCatalogMock.filter(s => 
        (s.artist || '').toLowerCase().includes(queryText.toLowerCase()) ||
        (s.album || '').toLowerCase().includes(queryText.toLowerCase()) ||
        (s.musicDirector || '').toLowerCase().includes(queryText.toLowerCase()) ||
        (s.title || '').toLowerCase().includes(queryText.toLowerCase())
    );

    const catalogContainer = document.getElementById("globalSongDiscoveryCatalog");
    if (!catalogContainer) return;

    if (filteredCatalog.length === 0) {
        catalogContainer.innerHTML = `<div class="text-muted text-center py-3 small">No songs matching search filters found.</div>`;
        return;
    }

    catalogContainer.innerHTML = filteredCatalog.map(song => `
        <div class="track-row-item" onclick="showTrackDetailsAlert(${song.id})">
            <div>
                <h6 class="m-0 fw-bold text-white small">${escapeHtml(song.title)}</h6>
                <small class="text-muted" style="font-size: 11.5px;">Artist: ${escapeHtml(song.artist || song.singer)} | Album: ${escapeHtml(song.album)}</small>
            </div>
            <button class="btn btn-sm btn-primary px-2 py-1 text-white" style="font-size:11px;" onclick="event.stopPropagation(); addSongToActivePlaylist(${song.id})">
                <i class="fas fa-plus me-1"></i> Add Track
            </button>
        </div>
    `).join("");
}

function showTrackDetailsAlert(songId) {
    const song = currentPlaylistSongsCache.find(s => s.id == songId) || globalMusicCatalogMock.find(s => s.id == songId);
    if (song) {
        alert(`=== Song Details Matrix ===\n\nTitle: ${song.title}\nSinger/Artist: ${song.artist || song.singer || 'N/A'}\nMusic Director: ${song.musicDirector || 'N/A'}\nAlbum Name: ${song.album || 'N/A'}\nRelease Date: ${song.releaseDate || 'N/A'}`);
    }
}

// ============================================================================
// CONTROLS & COMPONENT UTILITIES
// ============================================================================
function simulatePlaybackAction(actionType) {
    const playBtnIcon = document.getElementById("btnPlay").querySelector("i");
    const consoleIndicator = document.getElementById("currentPlayingTrackDisplay");

    if (actionType === "Play") {
        audioPlayerStates.isPlaying = true;
        playBtnIcon.className = "fas fa-pause";
        consoleIndicator.innerHTML = `<span class="spinner-grow spinner-grow-sm text-success me-1"></span> Audio Context Stream pipeline active...`;
    } else if (actionType === "Stop") {
        audioPlayerStates.isPlaying = false;
        playBtnIcon.className = "fas fa-play";
        consoleIndicator.innerText = "Playback Stopped Engine Idle Mode";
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

// UI Cleaner
function clearWorkspaceDisplay() {
    document.getElementById("activePlaylistTitle").innerText = "No Playlist Selected";
    document.getElementById("activePlaylistSongRowsTarget").innerHTML = `
        <div class="text-center py-5 text-muted small">
            Select a playlist entry from the left column options list to view tracking array tables.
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