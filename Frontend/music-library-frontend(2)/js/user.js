// ============================================================================
// MICROSERVICES REGISTRY GATEWAY CONFIGURATIONS
// ============================================================================
// Ensure this matches the EXACT port your Spring Cloud API Gateway is running on
const SERVER_GATEWAY_CONTEXT = "http://localhost:8082"; 

// If your Gateway uses specific path routes configured in application.yml, update these routes:
const SPRING_SONGS_SERVICE = `${SERVER_GATEWAY_CONTEXT}/songs`;
const SPRING_PLAYLISTS_SERVICE = `${SERVER_GATEWAY_CONTEXT}/playlists`;

// High-fidelity image mappings sourced directly from your illustrative UI request profiles
const IMAGE_MAPPING_MATRIX = [
  "https://images.unsplash.com/photo-1518834107812-67b0b7c58434?auto=format&fit=crop&w=400&q=80", // Couple Vector art profile
  "https://images.unsplash.com/photo-1518173946687-a4c8a3b1f98e?auto=format&fit=crop&w=400&q=80", // Friends illustrative look
  "https://images.unsplash.com/photo-1487180142328-054b783fc471?auto=format&fit=crop&w=400&q=80", // Rockstar poster album
  "https://images.unsplash.com/photo-1516280440614-37939bbacd6a?auto=format&fit=crop&w=400&q=80"  // Purple aesthetic graphics art
];

// Production fallback matrix matching project specification guidelines
const CRITERIA_FALLBACK_SONG_MATRIX = [
  { id: 101, title: "I think about you when every song I listen to", artist: "Artist 1", musicDirector: "Robin Fredriksson", album: "Evolve", image: IMAGE_MAPPING_MATRIX[0], visible: true },
  { id: 102, title: "You are my favorite", artist: "Artist 2", musicDirector: "Alan Walker", album: "Different World", image: IMAGE_MAPPING_MATRIX[1], visible: true },
  { id: 103, title: "Phir Se Udd Chala", artist: "A.R. Rahman", musicDirector: "Mohit Chauhan", album: "Rockstar", image: IMAGE_MAPPING_MATRIX[2], visible: true },
  { id: 104, title: "You are my favorite person", artist: "Artist 4", musicDirector: "Steve Mac", album: "Studio Sessions", image: IMAGE_MAPPING_MATRIX[3], visible: true }
];

let cachedGlobalLibraryTracks = [];      
let cachedUserPlaylistFolders = [];      
let trackingWorkspaceFolderNode = null;  
let trackingWorkspaceFilteredSongs = []; 

let activeAudioExecutionQueue = [];      
let trackingQueueIndexPointer = 0;
let coreAudioDriverInstance = new Audio();
let isAudioActiveAndStreaming = false;
let isAudioLoopStateActive = false;

// ============================================================================
// MICROSERVICE CONTROLLER BACKEND API HANDSHAKES
// ============================================================================

function fetchCatalogFromSongsMicroservice() {
  logMicroserviceTransactionEvent(`📡 Attempting connection to Songs service at: ${SPRING_SONGS_SERVICE}`);
  
  fetch(SPRING_SONGS_SERVICE)
    .then(res => {
      if (!res.ok) throw new Error(`HTTP Error Status: ${res.status}`);
      return res.json();
    })
    .then(data => {
      if (Array.isArray(data)) {
        cachedGlobalLibraryTracks = data.filter(s => s.visible !== false);
        // Sync image payloads into remote arrays
        cachedGlobalLibraryTracks.forEach((track, i) => {
          if(!track.image) track.image = IMAGE_MAPPING_MATRIX[i % IMAGE_MAPPING_MATRIX.length];
        });
      }
      
      if (!cachedGlobalLibraryTracks || cachedGlobalLibraryTracks.length === 0) {
        cachedGlobalLibraryTracks = CRITERIA_FALLBACK_SONG_MATRIX;
      }
      renderPolaroidGridShowroom(cachedGlobalLibraryTracks);
      logMicroserviceTransactionEvent("✅ Successfully fetched song library from backend microservice.");
    })
    .catch((err) => {
      console.warn("Spring microservices server offline or CORS blocked. Deploying high-fidelity static mock components.", err);
      logMicroserviceTransactionEvent(`⚠️ Songs service unreachable (${err.message}). Using fallback mock data.`);
      cachedGlobalLibraryTracks = CRITERIA_FALLBACK_SONG_MATRIX;
      renderPolaroidGridShowroom(cachedGlobalLibraryTracks);
    });
}

function fetchPlaylistDirectoriesFromMicroservice() {
  logMicroserviceTransactionEvent(`📡 Attempting connection to Playlist service at: ${SPRING_PLAYLISTS_SERVICE}`);

  fetch(SPRING_PLAYLISTS_SERVICE)
    .then(res => {
      if (!res.ok) throw new Error(`HTTP Error Status: ${res.status}`);
      return res.json();
    })
    .then(data => {
      if (Array.isArray(data)) {
        cachedUserPlaylistFolders = data;
      } else {
        cachedUserPlaylistFolders = [];
      }
      renderPlaylistDirectoriesGrid(cachedUserPlaylistFolders);
      renderSidebarPlaylistsMenu(cachedUserPlaylistFolders);
      logMicroserviceTransactionEvent("✅ Successfully fetched user playlists from backend microservice.");
    })
    .catch((err) => {
      console.warn("Spring microservices server offline or CORS blocked. Loading mock playlists.", err);
      logMicroserviceTransactionEvent(`⚠️ Playlist service unreachable (${err.message}). Using local temporary storage.`);
      
      if (!cachedUserPlaylistFolders || cachedUserPlaylistFolders.length === 0) {
        // Safe check if tracks aren't loaded yet
        const songA = cachedGlobalLibraryTracks[0] || CRITERIA_FALLBACK_SONG_MATRIX[0];
        const songB = cachedGlobalLibraryTracks[1] || CRITERIA_FALLBACK_SONG_MATRIX[1];
        const songC = cachedGlobalLibraryTracks[2] || CRITERIA_FALLBACK_SONG_MATRIX[2];
        const songD = cachedGlobalLibraryTracks[3] || CRITERIA_FALLBACK_SONG_MATRIX[3];

        cachedUserPlaylistFolders = [
          { id: 901, name: "New Track 1", songs: [songA, songC] },
          { id: 902, name: "New Track 2", songs: [songB] },
          { id: 903, name: "New Track 3", songs: [songD] }
        ];
      }
      renderPlaylistDirectoriesGrid(cachedUserPlaylistFolders);
      renderSidebarPlaylistsMenu(cachedUserPlaylistFolders);
    });
}

function triggerCreatePlaylistTransaction() {
  const fieldNode = document.getElementById("modalPlaylistNameField");
  if (!fieldNode) return;
  
  const folderNameTitle = fieldNode.value.trim();
  if (!folderNameTitle) return alert("Please specify a valid title name for this collection.");

  const payload = { name: folderNameTitle, songs: [] };

  fetch(SPRING_PLAYLISTS_SERVICE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  })
  .then(res => {
    if (!res.ok) throw new Error(`HTTP Error: ${res.status}`);
    return res.json();
  })
  .then(() => {
    fieldNode.value = "";
    const modalEl = document.getElementById('newPlaylistModal');
    if (modalEl) bootstrap.Modal.getInstance(modalEl).hide();
    fetchPlaylistDirectoriesFromMicroservice();
  })
  .catch((err) => {
    logMicroserviceTransactionEvent(`🚀 Backend offline. Created playlist locally inside browser memory: "${folderNameTitle}"`);
    cachedUserPlaylistFolders.push({ id: Date.now(), name: folderNameTitle, songs: [] });
    fieldNode.value = "";
    const modalEl = document.getElementById('newPlaylistModal');
    if (modalEl) bootstrap.Modal.getInstance(modalEl).hide();
    renderPlaylistDirectoriesGrid(cachedUserPlaylistFolders);
    renderSidebarPlaylistsMenu(cachedUserPlaylistFolders);
  });
}

function appendTrackToTargetPlaylistDirectory(playlistId) {
  const bufferedNode = document.getElementById("bufferedSongIdPointer");
  if (!bufferedNode) return;
  
  const songId = parseInt(bufferedNode.value);
  const trackDataNode = cachedGlobalLibraryTracks.find(s => s.id === songId);
  if (!trackDataNode) return;

  fetch(`${SPRING_PLAYLISTS_SERVICE}/${playlistId}/add-song/${songId}`, { method: "POST" })
    .then(res => {
      if (!res.ok) throw new Error(`HTTP Error: ${res.status}`);
      return res.json();
    })
    .then(() => {
      const modalEl = document.getElementById('moveSongToPlaylistModal');
      if (modalEl) bootstrap.Modal.getInstance(modalEl).hide();
      fetchPlaylistDirectoriesFromMicroservice();
    })
    .catch((err) => {
      const parentFolder = cachedUserPlaylistFolders.find(p => p.id === playlistId);
      if (parentFolder) {
        if (!parentFolder.songs) parentFolder.songs = [];
        if (!parentFolder.songs.some(s => s.id === songId)) {
          parentFolder.songs.push(trackDataNode);
          logMicroserviceTransactionEvent(`📥 Mapped track "${trackDataNode.title}" into local mock directory [${parentFolder.name}]`);
        } else {
          alert("This file record already exists in this folder.");
        }
      }
      
      const modalEl = document.getElementById('moveSongToPlaylistModal');
      if (modalEl) bootstrap.Modal.getInstance(modalEl).hide();
      
      if (trackingWorkspaceFolderNode && trackingWorkspaceFolderNode.id === playlistId) {
        loadTargetActivePlaylistDirectoryWorkspace(playlistId);
      } else {
        renderPlaylistDirectoriesGrid(cachedUserPlaylistFolders);
        renderSidebarPlaylistsMenu(cachedUserPlaylistFolders);
      }
    });
}

function ejectSongFromActiveWorkspacePlaylist(songId) {
  if (!trackingWorkspaceFolderNode) return;

  fetch(`${SPRING_PLAYLISTS_SERVICE}/${trackingWorkspaceFolderNode.id}/remove-song/${songId}`, { method: "DELETE" })
    .then(res => {
      if (!res.ok) throw new Error(`HTTP Error: ${res.status}`);
      return true;
    })
    .then(() => { 
      fetchPlaylistDirectoriesFromMicroservice();
      setTimeout(() => { loadTargetActivePlaylistDirectoryWorkspace(trackingWorkspaceFolderNode.id); }, 300);
    })
    .catch(() => {
      trackingWorkspaceFolderNode.songs = trackingWorkspaceFolderNode.songs.filter(s => s.id !== songId);
      logMicroserviceTransactionEvent(`🗑 Removed track ID ${songId} references out of local workspace array.`);
      loadTargetActivePlaylistDirectoryWorkspace(trackingWorkspaceFolderNode.id);
      renderPlaylistDirectoriesGrid(cachedUserPlaylistFolders);
    });
}

function deleteTargetActivePlaylist() {
  if (!trackingWorkspaceFolderNode) return;
  if (!confirm("Confirm action: Clear this folder out of system entities tables?")) return;

  fetch(`${SPRING_PLAYLISTS_SERVICE}/${trackingWorkspaceFolderNode.id}`, { method: "DELETE" })
    .then(res => {
      if (!res.ok) throw new Error(`HTTP Error: ${res.status}`);
      return true;
    })
    .then(() => {
      trackingWorkspaceFolderNode = null;
      document.getElementById("activePlaylistSubWorkspace").style.display = "none";
      fetchPlaylistDirectoriesFromMicroservice();
    })
    .catch(() => {
      cachedUserPlaylistFolders = cachedUserPlaylistFolders.filter(p => p.id !== trackingWorkspaceFolderNode.id);
      logMicroserviceTransactionEvent(`💥 Purged mock data folder sequence node ID: ${trackingWorkspaceFolderNode.id}`);
      trackingWorkspaceFolderNode = null;
      document.getElementById("activePlaylistSubWorkspace").style.display = "none";
      renderPlaylistDirectoriesGrid(cachedUserPlaylistFolders);
      renderSidebarPlaylistsMenu(cachedUserPlaylistFolders);
    });
}

// ============================================================================
// HIGH-FIDELITY COMPONENT DYNAMIC RENDER ENGINES
// ============================================================================

function renderPolaroidGridShowroom(tracksList) {
  const targetGrid = document.getElementById("polaroidShowroomTargetGrid");
  if (!targetGrid) return;

  const counterNode = document.getElementById("catalogSongsCounter");
  if (counterNode) counterNode.innerText = `${tracksList.length} Tracks Available`;

  if (!tracksList || tracksList.length === 0) {
    targetGrid.innerHTML = `<div class="col-12 text-muted text-center py-4 extra-small-text">No library tracks matched your active query strings token.</div>`;
    return;
  }

  targetGrid.innerHTML = tracksList.map((track, index) => {
    const safeTitle = escapeHtml(track.title);
    const safeArtist = escapeHtml(track.artist);
    const safeImage = track.image || IMAGE_MAPPING_MATRIX[0];
    return `
      <div class="col">
        <div class="music-dashboard-card d-flex flex-column" onclick="playDirectCatalogShowroomTrackItem(${index})">
          <div class="card-media-square-frame mb-3">
            <img src="${safeImage}" alt="Cover art illustration portfolio layer container artwork">
            
            <button class="btn btn-light rounded-circle shadow-sm position-absolute d-flex align-items-center justify-content-center" 
                    style="top:10px; right:10px; width:28px; height:28px; font-size:11px; z-index:30; background: rgba(255,255,255,0.9);" 
                    onclick="event.stopPropagation(); triggerPlaylistLinkBindingModal(${track.id})">
              <i class="fas fa-plus text-black"></i>
            </button>

            <div class="card-mini-player-overlay position-absolute bottom-0 start-0 w-100" onclick="event.stopPropagation();">
              <div class="progress card-micro-timeline-progress mb-1">
                <div class="progress-bar" style="width: 40%"></div>
              </div>
              <div class="d-flex justify-content-between text-muted mb-1" style="font-size: 8.5px; font-weight:600;">
                <span>0:00</span>
                <span>1:30</span>
              </div>
              <div class="d-flex justify-content-center align-items-center gap-3">
                <button class="card-action-icon-btn"><i class="far fa-heart"></i></button>
                <button class="card-action-icon-btn"><i class="fas fa-backward"></i></button>
                <button class="card-action-icon-btn text-white fs-6" onclick="playDirectCatalogShowroomTrackItem(${index})"><i class="fas fa-play-circle fa-lg"></i></button>
                <button class="card-action-icon-btn"><i class="fas fa-forward"></i></button>
                <button class="card-action-icon-btn"><i class="fas fa-sync-alt"></i></button>
              </div>
            </div>
          </div>

          <div class="card-text-metadata-frame mt-auto" onclick="event.stopPropagation(); displaySelectedSongMetadataInspector(${track.id})">
            <h6 class="text-truncate m-0" title="${safeTitle}" style="line-height:1.3;">${safeTitle}</h6>
            <p class="text-muted extra-small-text text-truncate m-0 mt-1" title="${safeArtist}">${safeArtist}</p>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function renderPlaylistDirectoriesGrid(playlistCollection) {
  const container = document.getElementById("playlistFoldersGridContainer");
  if (!container) return;

  if (!playlistCollection || playlistCollection.length === 0) {
    container.innerHTML = `<div class="col-12 text-muted extra-small-text py-2">No operational playlists found in account databases.</div>`;
    return;
  }

  container.innerHTML = playlistCollection.map(folder => {
    const trackCount = folder.songs ? folder.songs.length : 0;
    return `
      <div class="col">
        <div class="card border-0 p-1 track-row-strip h-100" style="background-color: var(--panel-bg) !important;" onclick="loadTargetActivePlaylistDirectoryWorkspace(${folder.id})">
          <div class="card-body d-flex align-items-center gap-3 py-2">
            <div class="p-2 bg-dark rounded-3 text-primary d-flex align-items-center justify-content-center" style="width:44px; height:44px; background-color: rgba(255,255,255,0.02) !important;">
              <i class="fas fa-folder fa-lg"></i>
            </div>
            <div class="overflow-hidden">
              <h6 class="card-title fw-bold text-truncate m-0" style="font-size: 14px;">${escapeHtml(folder.name)}</h6>
              <p class="card-text text-muted extra-small-text m-0 mt-0.5">${trackCount} Tracks synchronized</p>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function renderSidebarPlaylistsMenu(playlistCollection) {
  const menuTarget = document.getElementById("sidebarPlaylistsMenuList");
  if(!menuTarget) return;

  if (!playlistCollection || playlistCollection.length === 0) {
    menuTarget.innerHTML = `<div class="text-muted px-3" style="font-size: 11px;">No playlists active</div>`;
    return;
  }

  menuTarget.innerHTML = playlistCollection.map(folder => `
    <div class="menu-playlist-link-row d-flex align-items-center gap-2" onclick="switchMainView('playlist'); loadTargetActivePlaylistDirectoryWorkspace(${folder.id});">
      <div class="user-avatar-frame" style="width:20px; height:20px; border:none; background: rgba(255,255,255,0.1); display: flex; align-items: center; justify-content: center;">
        <i class="fas fa-music text-muted d-block text-center" style="font-size:9px;"></i>
      </div>
      <div class="flex-grow-1 overflow-hidden">
        <div class="text-white-50 text-truncate extra-small-text fw-medium">${escapeHtml(folder.name)}</div>
        <div class="text-muted text-truncate" style="font-size:9px;">Playlist Folder</div>
      </div>
    </div>
  `).join("");
}

function displaySelectedSongMetadataInspector(songId) {
  const targetNode = cachedGlobalLibraryTracks.find(s => s.id === songId);
  if (!targetNode) return;
  alert(
    `--- 🎵 Full Track Specifications Profile ---\n\n` +
    `• Song Title Signature: ${targetNode.title}\n` +
    `• Main Recording Artist: ${targetNode.artist}\n` +
    `• Project Music Director: ${targetNode.musicDirector || 'N/A'}\n` +
    `• Master Album Reference: ${targetNode.album || 'Single'}\n` +
    `• Global System Identity ID: ${targetNode.id}\n`
  );
}

// ============================================================================
// SYSTEM BALANCED ADVANCED QUERIES FILTERS HANDLERS
// ============================================================================

function filterShowroomCatalog(queryToken) {
  if (!queryToken || !queryToken.trim()) {
    renderPolaroidGridShowroom(cachedGlobalLibraryTracks);
    return;
  }
  const key = queryToken.toLowerCase();
  const compositeMatches = cachedGlobalLibraryTracks.filter(track => 
    (track.title && track.title.toLowerCase().includes(key)) ||
    (track.artist && track.artist.toLowerCase().includes(key)) ||
    (track.musicDirector && track.musicDirector.toLowerCase().includes(key)) ||
    (track.album && track.album.toLowerCase().includes(key))
  );
  renderPolaroidGridShowroom(compositeMatches);
}

function filterSongsInsideCurrentPlaylist(queryToken) {
  if (!trackingWorkspaceFolderNode || !trackingWorkspaceFolderNode.songs) return;
  if (!queryToken || !queryToken.trim()) {
    trackingWorkspaceFilteredSongs = [...trackingWorkspaceFolderNode.songs];
    renderWorkspaceActivePlaylistTracksTable(trackingWorkspaceFilteredSongs);
    return;
  }
  const key = queryToken.toLowerCase();
  trackingWorkspaceFilteredSongs = trackingWorkspaceFolderNode.songs.filter(s => 
    s.title && s.title.toLowerCase().includes(key)
  );
  renderWorkspaceActivePlaylistTracksTable(trackingWorkspaceFilteredSongs);
}

// ============================================================================
// INTERFACE WORKSPACE CONTROLLER CORE APPS ROUTING
// ============================================================================

function switchMainView(destinationTarget) {
  const homeNode = document.getElementById("homeDashboardView");
  const playNode = document.getElementById("playlistDashboardView");

  if (!homeNode || !playNode) return;

  if (destinationTarget === 'home') {
    homeNode.style.display = "block";
    playNode.style.display = "none";
    fetchCatalogFromSongsMicroservice();
  } else {
    homeNode.style.display = "none";
    playNode.style.display = "block";
    fetchPlaylistDirectoriesFromMicroservice();
  }
}

function triggerPlaylistLinkBindingModal(songId) {
  const bufferInput = document.getElementById("bufferedSongIdPointer");
  if (bufferInput) bufferInput.value = songId;
  
  const listTargetBox = document.getElementById("modalPlaylistsGroupLinkTarget");
  if (!listTargetBox) return;

  if (!cachedUserPlaylistFolders || cachedUserPlaylistFolders.length === 0) {
    listTargetBox.innerHTML = `<p class="text-danger extra-small-text p-2 mb-0">No playlist records exist. Create one from the playlists workspace view panel.</p>`;
  } else {
    listTargetBox.innerHTML = cachedUserPlaylistFolders.map(folder => `
      <button type="button" class="list-group-item list-group-item-action bg-dark text-white border-secondary small py-2 extra-small-text" style="border-color: rgba(255,255,255,0.05) !important;" onclick="appendTrackToTargetPlaylistDirectory(${folder.id})">
        <i class="fas fa-folder text-primary me-2"></i> ${escapeHtml(folder.name)}
      </button>
    `).join("");
  }

  const modalEl = document.getElementById('moveSongToPlaylistModal');
  if (modalEl) {
    const bootstrapModalLauncher = new bootstrap.Modal(modalEl);
    bootstrapModalLauncher.show();
  }
}

function loadTargetActivePlaylistDirectoryWorkspace(folderId) {
  const folderObj = cachedUserPlaylistFolders.find(p => p.id === folderId);
  if (!folderObj) return;

  trackingWorkspaceFolderNode = folderObj;
  if (!trackingWorkspaceFolderNode.songs) trackingWorkspaceFolderNode.songs = [];
  trackingWorkspaceFilteredSongs = [...trackingWorkspaceFolderNode.songs];

  const titleNode = document.getElementById("workspacePlaylistTitle");
  const descNode = document.getElementById("workspacePlaylistDesc");
  const subWorkspaceNode = document.getElementById("activePlaylistSubWorkspace");

  if (titleNode) titleNode.innerText = trackingWorkspaceFolderNode.name;
  if (descNode) descNode.innerText = `Data allocation folder containing ${trackingWorkspaceFolderNode.songs.length} synchronized files.`;
  if (subWorkspaceNode) {
    subWorkspaceNode.style.display = "block";
    renderWorkspaceActivePlaylistTracksTable(trackingWorkspaceFilteredSongs);
    subWorkspaceNode.scrollIntoView({ behavior: 'smooth' });
  }
}

function renderWorkspaceActivePlaylistTracksTable(songsArray) {
  const targetRowsBox = document.getElementById("activePlaylistSongRowsTarget");
  if (!targetRowsBox) return;

  if (!songsArray || songsArray.length === 0) {
    targetRowsBox.innerHTML = `<div class="text-muted text-center py-4 extra-small-text">No active tracks found inside this playlist collection folder.</div>`;
    return;
  }

  targetRowsBox.innerHTML = songsArray.map((track, idx) => `
    <div class="row mx-0 px-2 py-2 align-items-center track-row-strip border-bottom border-secondary mb-1" style="border-color: rgba(255,255,255,0.03) !important;" onclick="playDirectPlaylistWorkspaceTrackItem(${idx})">
      <div class="col-md-5 d-flex align-items-center gap-3">
        <i class="fas fa-play text-primary extra-small-text"></i>
        <div class="overflow-hidden">
          <div class="fw-bold text-white text-truncate extra-small-text">${escapeHtml(track.title)}</div>
          <span class="text-muted" style="font-size: 10px;">ID Ref: #${track.id}</span>
        </div>
      </div>
      <div class="col-md-4 text-muted extra-small-text text-truncate">
        Artist: ${escapeHtml(track.artist)} <br> <span class="text-secondary" style="font-size:10px;">Director: ${escapeHtml(track.musicDirector || 'N/A')}</span>
      </div>
      <div class="col-md-3 d-flex align-items-center justify-content-between">
        <span class="text-primary extra-small-text text-truncate" style="max-width: 100px;">${escapeHtml(track.album || 'Single')}</span>
        <button class="btn btn-sm btn-outline-danger border-0 p-1" title="Eject reference data sequence block out of layout array" onclick="event.stopPropagation(); ejectSongFromActiveWorkspacePlaylist(${track.id})">
          <i class="fas fa-minus-circle"></i>
        </button>
      </div>
    </div>
  `).join("");
}

// ============================================================================
// CORE MEDIA EXECUTION ENGINE SYSTEM CONTEXT DRIVERS
// ============================================================================

function playDirectCatalogShowroomTrackItem(targetIndex) {
  if (!cachedGlobalLibraryTracks || cachedGlobalLibraryTracks.length === 0) return;
  activeAudioExecutionQueue = [...cachedGlobalLibraryTracks];
  trackingQueueIndexPointer = targetIndex;
  dispatchAudioStreamPayload(activeAudioExecutionQueue[trackingQueueIndexPointer]);
}

function playDirectPlaylistWorkspaceTrackItem(targetIndex) {
  if (!trackingWorkspaceFilteredSongs || trackingWorkspaceFilteredSongs.length === 0) return;
  activeAudioExecutionQueue = [...trackingWorkspaceFilteredSongs];
  trackingQueueIndexPointer = targetIndex;
  dispatchAudioStreamPayload(activeAudioExecutionQueue[trackingQueueIndexPointer]);
}

function dispatchAudioStreamPayload(track) {
  if (!track) return;

  const SAMPLE_MP3_CHANNELS = {
    101: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    102: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    103: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    104: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3"
  };

  coreAudioDriverInstance.src = SAMPLE_MP3_CHANNELS[track.id] || "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3";
  coreAudioDriverInstance.load();

  const titleNode = document.getElementById("deckTrackTitle");
  const subtextNode = document.getElementById("deckTrackSubtext");
  const imageNode = document.getElementById("deckTrackImageNode");

  if (titleNode) titleNode.innerText = track.title;
  if (subtextNode) subtextNode.innerText = `${track.artist} • ${track.album || 'Single Collection'}`;
  if (imageNode) imageNode.src = track.image || IMAGE_MAPPING_MATRIX[0];

  coreAudioDriverInstance.play()
    .then(() => {
      isAudioActiveAndStreaming = true;
      const playBtn = document.getElementById("deckMasterPlayTriggerBtn");
      if (playBtn) playBtn.innerHTML = '<i class="fas fa-pause text-black fs-6"></i>';
    })
    .catch(err => console.error("Media system audio driver blocked or playback stream interrupted:", err));
}

function togglePlaybackEngine() {
  if (!coreAudioDriverInstance.src && activeAudioExecutionQueue.length > 0) {
    dispatchAudioStreamPayload(activeAudioExecutionQueue[0]);
    return;
  }
  const playBtn = document.getElementById("deckMasterPlayTriggerBtn");
  if (!playBtn) return;

  if (isAudioActiveAndStreaming) {
    coreAudioDriverInstance.pause();
    isAudioActiveAndStreaming = false;
    playBtn.innerHTML = '<i class="fas fa-play text-black fs-6" style="padding-left:2px;"></i>';
  } else {
    coreAudioDriverInstance.play()
      .then(() => {
        isAudioActiveAndStreaming = true;
        playBtn.innerHTML = '<i class="fas fa-pause text-black fs-6"></i>';
      })
      .catch(err => console.error("Playback driver error:", err));
  }
}

function skipNextTrack() {
  if (!activeAudioExecutionQueue || activeAudioExecutionQueue.length === 0) return;
  trackingQueueIndexPointer = (trackingQueueIndexPointer + 1) % activeAudioExecutionQueue.length;
  dispatchAudioStreamPayload(activeAudioExecutionQueue[trackingQueueIndexPointer]);
}

function skipPreviousTrack() {
  if (!activeAudioExecutionQueue || activeAudioExecutionQueue.length === 0) return;
  trackingQueueIndexPointer = (trackingQueueIndexPointer - 1 + activeAudioExecutionQueue.length) % activeAudioExecutionQueue.length;
  dispatchAudioStreamPayload(activeAudioExecutionQueue[trackingQueueIndexPointer]);
}

function shuffleActiveQueue() {
  if (!activeAudioExecutionQueue || activeAudioExecutionQueue.length <= 1) {
    return alert("Queue track allocation matrix count insufficient to run shuffle workflows.");
  }
  
  for (let i = activeAudioExecutionQueue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [activeAudioExecutionQueue[i], activeAudioExecutionQueue[j]] = [activeAudioExecutionQueue[j], activeAudioExecutionQueue[i]];
  }
  trackingQueueIndexPointer = 0;
  dispatchAudioStreamPayload(activeAudioExecutionQueue[trackingQueueIndexPointer]);
  logMicroserviceTransactionEvent("🔀 Shuffled core play queue sequence matrix vectors.");
}

function toggleLoopPlaybackEngine() {
  isAudioLoopStateActive = !isAudioLoopStateActive;
  const loopIcon = document.getElementById("deckLoopStateIcon");
  if (loopIcon) loopIcon.style.color = isAudioLoopStateActive ? "#6366f1" : "#8e8ea0";
}

function adjustAudioCurrentTimelineTime(sliderValue) {
  if (!coreAudioDriverInstance.duration) return;
  coreAudioDriverInstance.currentTime = (sliderValue / 100) * coreAudioDriverInstance.duration;
}

function adjustAudioDriverVolume(volumeValue) {
  coreAudioDriverInstance.volume = volumeValue;
}

// ============================================================================
// HARDWARE TIMELINE INTERVAL EVENT LISTENERS
// ============================================================================

coreAudioDriverInstance.addEventListener("timeupdate", () => {
  if (!coreAudioDriverInstance.duration) return;
  const progressRatio = (coreAudioDriverInstance.currentTime / coreAudioDriverInstance.duration) * 100;
  
  const scrubber = document.getElementById("deckMasterScrubberInput");
  const currentLabel = document.getElementById("deckCurrentTimeLabel");
  const durationLabel = document.getElementById("deckDurationLabel");

  if (scrubber) scrubber.value = progressRatio || 0;
  if (currentLabel) currentLabel.innerText = formatSecondsToMinutesStringLabels(coreAudioDriverInstance.currentTime);
  if (durationLabel) durationLabel.innerText = formatSecondsToMinutesStringLabels(coreAudioDriverInstance.duration);
});

coreAudioDriverInstance.addEventListener("ended", () => {
  if (isAudioLoopStateActive) {
    coreAudioDriverInstance.currentTime = 0;
    coreAudioDriverInstance.play().catch(e => console.log(e));
  } else {
    skipNextTrack();
  }
});

function formatSecondsToMinutesStringLabels(rawSeconds) {
  if (isNaN(rawSeconds) || !rawSeconds) return "0:00";
  let minutes = Math.floor(rawSeconds / 60);
  let remainingSeconds = Math.floor(rawSeconds % 60);
  return `${minutes}:${remainingSeconds < 10 ? "0" : ""}${remainingSeconds}`;
}

// ============================================================================
// SYSTEM LOGS MONITOR CHANNELS
// ============================================================================

function toggleSystemLogsPanel() {
  const panelNode = document.getElementById("logsDropdownPanel");
  if (panelNode) panelNode.style.display = panelNode.style.display === "block" ? "none" : "block";
}

function logMicroserviceTransactionEvent(logMessageText) {
  const container = document.getElementById("logsContainerElement");
  if (!container) return;

  const logRowNode = document.createElement("div");
  logRowNode.className = "text-white-50 border-bottom pb-1 mb-1";
  logRowNode.style.fontSize = "11.5px";
  logRowNode.style.borderColor = "rgba(255,255,255,0.03)";
  logRowNode.innerHTML = `⚡ ${logMessageText}`;
  container.insertBefore(logRowNode, container.firstChild);
}

function escapeHtml(rawString) {
  if (!rawString) return '';
  return rawString.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

window.onload = function() {
  // Graceful initialization chain
  fetchCatalogFromSongsMicroservice();
  fetchPlaylistDirectoriesFromMicroservice();

  logMicroserviceTransactionEvent("Discovery Registry Client: Introspecting Eureka Server environment...");
  logMicroserviceTransactionEvent("API Gateway Router: Ready to process fetch network operations.");
};