
const API = "http://127.0.0.1:8080/api";

document.addEventListener("DOMContentLoaded", async () => {
    try {
        const response = await fetch(`${API}/auth/me`, {
            method: "GET",
            credentials: "include"
        });

        if (!response.ok) {
            window.location.href = "login.html";
            return;
        }

        const user = await response.json();

        if (user.role === "ADMIN" || user.role === "USER") {
            window.location.href = "index.html";
        } else {
            window.location.href = "login.html";
        }

    } catch (error) {
        console.error("Login verification failed:", error);
        window.location.href = "login.html";
    }
});
