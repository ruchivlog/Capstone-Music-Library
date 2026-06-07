// LOGIN
function login() {
    let email = document.getElementById("email").value;
    let password = document.getElementById("password").value;

    if(email === "" || password === "") {
        alert("Please fill all fields");
    } else {
        alert("Login Successful 🎉");
        window.location.href = "dashboard.html";
    }
}

// PLAY SONG
function playSong(song) {
    alert("Now Playing 🎵 " + song);
}

// LOGOUT
function logout() {
    alert("Logged out");
    window.location.href = "index.html";
}