
const AUTH_API = "http://127.0.0.1:8080/api/auth";

document.addEventListener("DOMContentLoaded", () => {

    // LOGIN
    const loginForm = document.getElementById("loginForm");

    if (loginForm) {
        loginForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value;

            try {
                const response = await fetch(`${AUTH_API}/login`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({ email, password })
                });

                const data = await response.json();

                if (!response.ok) {
                    alert(data.message || "Login failed");
                    return;
                }

                sessionStorage.setItem("userId", data.userId);
                sessionStorage.setItem("fullName", data.fullName);
                sessionStorage.setItem("email", data.email);
                sessionStorage.setItem("role", data.role);

                window.location.href = "index.html";

            } catch (error) {
                console.error(error);
                alert("Unable to connect to server. Please try again.");
            }
        });
    }

    // REGISTER
    const registerForm = document.getElementById("registerForm");

    if (registerForm) {
        registerForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            const fullName = document.getElementById("fullName").value.trim();
            const mobileNumber = document.getElementById("mobileNumber").value.trim();
            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value;

            if (!/^[6-9][0-9]{9}$/.test(mobileNumber)) {
                alert("Please enter a valid 10-digit mobile number.");
                return;
            }

            const registerData = {
                fullName,
                mobileNumber,
                email,
                password
            };

            try {
                const response = await fetch(`${AUTH_API}/register`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify(registerData)
                });

                const data = await response.json();

                if (!response.ok) {
                    alert(data.message || "Registration failed");
                    return;
                }

                alert("Registration successful! Please login.");
                window.location.href = "login.html";

            } catch (error) {
                console.error(error);
                alert("Unable to connect to server. Please try again.");
            }
        });
    }
});
