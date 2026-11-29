
const TEAM_LOGIN_API = "http://127.0.0.1:8080/api";

const teamLoginForm = document.getElementById("teamLoginForm");

teamLoginForm.addEventListener("submit", async function (event) {

    event.preventDefault();
 
    const email = document.getElementById("teamEmail").value.trim().toLowerCase();
    const password = document.getElementById("teamPassword").value.trim();

    const button = document.getElementById("teamLoginButton");
    const message = document.getElementById("teamLoginMessage");

    button.disabled = true;
    button.textContent = "Logging in...";
    message.textContent = "";

    try {

        const response = await fetch(
            `${TEAM_LOGIN_API}/auth/team-login`,
            {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    password
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed.");
        }

        message.style.color = "green";
        message.textContent = "Login successful!";

        window.location.href = "team-dashboard.html";

    } catch (error) {

        message.style.color = "red";
        message.textContent = error.message;

    } finally {

        button.disabled = false;
        button.textContent = "Login";
    }
});
