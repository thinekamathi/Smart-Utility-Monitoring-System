
const AUTH_API = "http://127.0.0.1:8080/api/auth";

document.addEventListener("DOMContentLoaded", async () => {

    const userNameElement = document.getElementById("loggedInUser");
    const logoutButton = document.getElementById("logoutBtn");

    try {
        const response = await fetch(`${AUTH_API}/me`, {
            method: "GET",
            credentials: "include"
        });

        if (!response.ok) {
            sessionStorage.clear();
            window.location.replace("login.html");
            return;
        }

        const user = await response.json();

        if (userNameElement) {
            userNameElement.textContent = user.fullName;
        }

        const userRole = String(user.role || "").toUpperCase();

        document.body.dataset.role = userRole;

        const dashboardPage = document.getElementById("dashboardPage");

        if (dashboardPage) {
            dashboardPage.dataset.role = userRole;
        }

        // Dashboard cards based on role
        const userCards = document.getElementById("userSummaryCards");
        const adminCards = document.getElementById("adminSummaryCards");

        if (userCards) {
            userCards.style.display = userRole === "USER" ? "grid" : "none";
        }

        if (adminCards) {
            adminCards.style.display = userRole === "ADMIN" ? "grid" : "none";
        }

        // Hide unwanted sidebar options for ADMIN
        if (userRole === "ADMIN") {

            const hiddenAdminLinks = [
                'a[href="#areasPage"]',
                'a[href="#maintenancePage"]',
                'a[href="#trackingPage"]',
                'a[href="#mapPage"]',
                'a[href="#reportOutagePage"]'
            ];

            hiddenAdminLinks.forEach(selector => {
                const link = document.querySelector(`.sidebar ${selector}`);

                if (link) {
                    link.style.display = "none";
                }
            });

            ["areasPage", "maintenancePage", "trackingPage", "mapPage"]
                .forEach(pageId => {
                    const page = document.getElementById(pageId);

                    if (page) {
                        page.style.display = "none";
                    }
                });
        }

        // Hide unwanted sidebar options for USER
        if (userRole === "USER") {

            const hiddenUserLinks = [
                'a[href="#areasPage"]',
                'a[href="#maintenancePage"]',
                'a[href="#mapPage"]'
            ];

            hiddenUserLinks.forEach(selector => {
                const link = document.querySelector(`.sidebar ${selector}`);

                if (link) {
                    link.style.display = "none";
                }
            });

            ["areasPage", "maintenancePage", "mapPage"]
                .forEach(pageId => {
                    const page = document.getElementById(pageId);

                    if (page) {
                        page.style.display = "none";
                    }
                });
        }

        console.log("Logged-in Role:", userRole);

        // Logout
        if (logoutButton) {
            logoutButton.addEventListener("click", async () => {

                try {
                    await fetch(`${AUTH_API}/logout`, {
                        method: "POST",
                        credentials: "include"
                    });
                } catch (error) {
                    console.error("Logout error:", error);
                }

                sessionStorage.clear();
                window.location.replace("login.html");
            });
        }

    } catch (error) {
        console.error("Session verification failed:", error);

        sessionStorage.clear();
        window.location.replace("login.html");
    }
});
