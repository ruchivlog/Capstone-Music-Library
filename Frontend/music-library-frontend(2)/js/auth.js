// ===============================
// CONFIG (API BASE URL)
// ===============================
const API_BASE = "http://localhost:8086";


// ===============================
// LOGIN (JWT READY)
// ===============================
async function login() {

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    if (!email || !password) {
        alert("Please fill all fields");
        return;
    }

    try {

        const response = await fetch(`${API_BASE}/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        const data = await response.json();

        console.log("LOGIN RESPONSE:", data);

        if (!data.token) {
            alert("Invalid credentials");
            return;
        }

        // ===============================
        // STORE TOKEN (IMPORTANT)
        // ===============================
        localStorage.setItem("token", data.token);

        // role optional (if backend sends)
        const role = data.role || "USER";
        localStorage.setItem("role", role);

        alert("Login successful 🎉");

        redirectUser(role);

    } catch (error) {
        console.error("Login Error:", error);
        alert("Server error during login");
    }
}


// ===============================
// REGISTER
// ===============================
async function register() {

    const name = document.getElementById("name").value;
    const email = document.getElementById("email").value;
    const phone = document.getElementById("phone").value;
    const password = document.getElementById("password").value;
    const role = document.getElementById("role").value;

    if (!email || !password) {
        alert("Email and Password required");
        return;
    }

    try {

        const response = await fetch(`${API_BASE}/auth/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                email,
                phone,
                password,
                role
            })
        });

        if (!response.ok) {
            alert("Registration failed");
            return;
        }

        alert("Registered successfully 🎉");
        window.location.href = "login.html";

    } catch (error) {
        console.error("Register Error:", error);
        alert("Server error during registration");
    }
}

// ===============================
// LOGOUT
// ===============================
function logout() {
    localStorage.clear();
    window.location.href = "login.html";
}


// ===============================
// REDIRECT
// ===============================
function redirectUser(role) {

    if (role === "ADMIN") {
        window.location.href = "admin-dashboard.html";
    } else {
        window.location.href = "user-dashboard.html";
    }
}


// ===============================
// GET TOKEN (HELPER - IMPORTANT)
// ===============================
function getToken() {
    return localStorage.getItem("token");
}