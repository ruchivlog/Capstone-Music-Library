const songs = [
    { name: "Believer", artist: "Imagine Dragons" },
    { name: "Faded", artist: "Alan Walker" },
    { name: "Perfect", artist: "Ed Sheeran" },
    { name: "Shape of You", artist: "Ed Sheeran" }
];


// ---------------- LOGIN ----------------
function login() {
    let email = document.getElementById("email")?.value;

    if (!email) {
        alert("Enter details");
        return;
    }

    if (email.includes("admin")) {
        window.location.href = "admin-dashboard.html";
    } else {
        window.location.href = "user-dashboard.html";
    }
}


// ---------------- REGISTER ----------------
function register() {
    let role = document.getElementById("role")?.value;

    alert("Registered Successfully 🎉");

    if (role === "ADMIN") {
        window.location.href = "admin-dashboard.html";
    } else {
        window.location.href = "user-dashboard.html";
    }
}


// ---------------- LOAD SONGS ----------------
function loadSongs() {
    const container = document.getElementById("songList");

    container.innerHTML = songs.map(song => `
        <div class="song-card" onclick="playSong('${song.name}')">
            <h5>${song.name}</h5>
            <p>${song.artist}</p>
        </div>
    `).join("");
}

// ---------------- PLAY SONG ----------------
function playSong(name) {
    const player = document.getElementById("currentSong");

    if (player) {
        player.innerText = "Playing: " + name;
    }
}


// ---------------- PLAYER CONTROLS ----------------
function play() {
    alert("▶ Playing");
}

function pause() {
    alert("⏸ Paused");
}

function next() {
    alert("⏭ Next song");
}

function prev() {
    alert("⏮ Previous song");
}


// ---------------- LOGOUT ----------------
function logout() {
    localStorage.clear();
    window.location.href = "login.html";
}


// ---------------- INIT ----------------
document.addEventListener("DOMContentLoaded", function () {
    loadSongs();
});