(function () {

    const TEAM_API = "http://127.0.0.1:8080/api";

    const teamElement = (id) => document.getElementById(id);

    let maintenanceTeams = [];
    let editingTeamId = null;

    // API REQUEST
    async function teamApiRequest(endpoint, options = {}) {

        const response = await fetch(`${TEAM_API}${endpoint}`, {
            credentials: "include",
            ...options
        });

        const contentType = response.headers.get("content-type") || "";

        const data = contentType.includes("application/json")
            ? await response.json()
            : await response.text();

        if (!response.ok) {
            const message = typeof data === "string"
                ? data
                : data?.message || data?.error || "Request failed.";

            throw new Error(message);
        }

        return data;
    }

    // ESCAPE TEXT
    function escapeTeamText(value) {

        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    // SHOW MESSAGE
    function showTeamMessage(message, type) {

        const messageElement = teamElement("maintenanceTeamMessage");

        if (!messageElement) return;

        messageElement.textContent = message;
        messageElement.className = type || "";
    }

    // LOAD MAINTENANCE TEAMS
    async function loadMaintenanceTeams() {

        const tableBody = teamElement("maintenanceTeamsTableBody");

        if (!tableBody) return;

        tableBody.innerHTML = `
            <tr><td colspan="7">Loading teams...</td></tr>
        `;

        try {

            const teams = await teamApiRequest("/admin/maintenance-teams");

            maintenanceTeams = Array.isArray(teams) ? teams : [];

            if (maintenanceTeams.length === 0) {

                tableBody.innerHTML = `
                    <tr>
                        <td colspan="7">No maintenance teams created yet.</td>
                    </tr>
                `;

                return;
            }

            tableBody.innerHTML = maintenanceTeams.map(team => {

                const active = team.active !== false;

                return `
                    <tr>
                        <td><strong>${escapeTeamText(team.teamName)}</strong></td>

                        <td>${escapeTeamText(team.teamCode)}</td>

                        <td>${escapeTeamText(team.utilityType)}</td>

                        <td>${escapeTeamText(team.phoneNumber || "-")}</td>

                        <td>${escapeTeamText(team.loginEmail || "-")}</td>

                        <td>
                            <span class="${active
                                ? "team-active-badge"
                                : "team-inactive-badge"}">
                                ${active ? "Active" : "Inactive"}
                            </span>
                        </td>

                        <td class="team-actions-cell">

                            <button
                                type="button"
                                class="team-edit-btn"
                                data-team-action="edit"
                                data-team-id="${escapeTeamText(team.id)}">
                                Edit
                            </button>

                            ${active ? `
                                <button
                                    type="button"
                                    class="team-delete-btn"
                                    data-team-action="delete"
                                    data-team-id="${escapeTeamText(team.id)}">
                                    Delete
                                </button>
                            ` : `
                                <span class="team-deactivated-text">
                                    Deactivated
                                </span>
                            `}

                        </td>
                    </tr>
                `;

            }).join("");

        } catch (error) {

            console.error("Maintenance team loading error:", error);

            tableBody.innerHTML = `
                <tr>
                    <td colspan="7">${escapeTeamText(error.message)}</td>
                </tr>
            `;
        }
    }

    // RESET FORM TO CREATE MODE
    function resetTeamForm() {

        editingTeamId = null;

        const form = teamElement("maintenanceTeamForm");
        const passwordInput = teamElement("newTeamPassword");
        const passwordGroup = passwordInput.closest(".form-group");
        const submitButton = teamElement("createMaintenanceTeamBtn");
        const cancelButton = teamElement("cancelEditMaintenanceTeamBtn");

        form.reset();

        passwordGroup.style.display = "";
        passwordInput.required = true;

        submitButton.textContent = "Create Team";

        cancelButton.style.display = "none";

        const heading = form.closest(".team-management-card")
            .querySelector("h3");

        heading.textContent = "Add New Team";
    }

    // START EDIT MODE
    function editMaintenanceTeam(team) {

        editingTeamId = team.id;

        teamElement("newTeamName").value = team.teamName || "";
        teamElement("newTeamCode").value = team.teamCode || "";
        teamElement("newTeamUtility").value = team.utilityType || "";
        teamElement("newTeamMobile").value = team.phoneNumber || "";
        teamElement("newTeamEmail").value = team.loginEmail || "";

        const passwordInput = teamElement("newTeamPassword");
        const passwordGroup = passwordInput.closest(".form-group");

        passwordInput.value = "";
        passwordInput.required = false;
        passwordGroup.style.display = "none";

        teamElement("createMaintenanceTeamBtn").textContent = "Save Changes";

        teamElement("cancelEditMaintenanceTeamBtn").style.display =
            "inline-block";

        const heading = teamElement("maintenanceTeamForm")
            .closest(".team-management-card")
            .querySelector("h3");

        heading.textContent = "Edit Maintenance Team";

        teamElement("maintenanceTeamForm").scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }

    // CREATE OR UPDATE TEAM
    async function saveMaintenanceTeam(event) {

        event.preventDefault();

        const teamName = teamElement("newTeamName").value.trim();
        const teamCode = teamElement("newTeamCode").value.trim().toUpperCase();
        const utilityType = teamElement("newTeamUtility").value;
        const phoneNumber = teamElement("newTeamMobile").value.trim();
        const loginEmail = teamElement("newTeamEmail").value.trim().toLowerCase();
        const password = teamElement("newTeamPassword").value;

        if (!teamName || !teamCode || !utilityType || !phoneNumber || !loginEmail) {

            showTeamMessage("Please fill all team details.", "error");
            return;
        }

        if (!/^[6-9][0-9]{9}$/.test(phoneNumber)) {

            showTeamMessage("Enter a valid 10-digit mobile number.", "error");
            return;
        }

        if (!editingTeamId && password.length < 8) {

            showTeamMessage(
                "Password must contain at least 8 characters.",
                "error"
            );

            return;
        }

        const button = teamElement("createMaintenanceTeamBtn");

        button.disabled = true;

        button.textContent = editingTeamId
            ? "Saving..."
            : "Creating...";

        const requestBody = {
            teamName,
            teamCode,
            utilityType,
            phoneNumber,
            loginEmail
        };

        try {

            if (editingTeamId) {

                await teamApiRequest(
                    `/admin/maintenance-teams/${editingTeamId}`,
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(requestBody)
                    }
                );

                showTeamMessage(
                    "Maintenance team updated successfully.",
                    "success"
                );

            } else {

                requestBody.password = password;

                await teamApiRequest("/admin/maintenance-teams", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(requestBody)
                });

                showTeamMessage(
                    "Maintenance team created successfully.",
                    "success"
                );
            }

            resetTeamForm();

            await loadMaintenanceTeams();

        } catch (error) {

            console.error("Team save error:", error);

            showTeamMessage(error.message, "error");

        } finally {

            button.disabled = false;

            button.textContent = editingTeamId
                ? "Save Changes"
                : "Create Team";
        }
    }

    // DELETE / DEACTIVATE TEAM
    async function deleteMaintenanceTeam(team) {

        const confirmed = confirm(
            `Are you sure you want to deactivate "${team.teamName}"?\n\nThe team will become unavailable for new complaint assignments. Existing complaint history will be preserved.`
        );

        if (!confirmed) return;

        try {

            await teamApiRequest(
                `/admin/maintenance-teams/${team.id}`,
                {
                    method: "DELETE"
                }
            );

            showTeamMessage(
                "Team deactivated successfully.",
                "success"
            );

            await loadMaintenanceTeams();

        } catch (error) {

            console.error("Team deactivation error:", error);

            showTeamMessage(error.message, "error");
        }
    }

    // VERIFY ADMIN
    async function verifyTeamAdmin() {

        try {

            const user = await teamApiRequest("/auth/me");

            if (!user || String(user.role).toUpperCase() !== "ADMIN") {

                const teamLink = document.querySelector(
                    '.sidebar nav a[href="#maintenanceTeamsPage"]'
                );

                if (teamLink) {
                    teamLink.style.display = "none";
                }

                return false;
            }

            return true;

        } catch (error) {

            console.error("Admin verification failed:", error);

            return false;
        }
    }

    // INITIALIZE
    async function initializeMaintenanceTeams() {

        const form = teamElement("maintenanceTeamForm");

        if (!form) return;

        const isAdmin = await verifyTeamAdmin();

        if (!isAdmin) return;

        form.addEventListener("submit", saveMaintenanceTeam);

        teamElement("cancelEditMaintenanceTeamBtn")
            .addEventListener("click", resetTeamForm);

        const refreshButton = teamElement("refreshMaintenanceTeamsBtn");

        if (refreshButton) {
            refreshButton.addEventListener("click", loadMaintenanceTeams);
        }

        const tableBody = teamElement("maintenanceTeamsTableBody");

        tableBody.addEventListener("click", async event => {

            const actionButton = event.target.closest("[data-team-action]");

            if (!actionButton) return;

            const teamId = actionButton.dataset.teamId;

            const selectedTeam = maintenanceTeams.find(
                team => String(team.id) === String(teamId)
            );

            if (!selectedTeam) return;

            if (actionButton.dataset.teamAction === "edit") {
                editMaintenanceTeam(selectedTeam);
            }

            if (actionButton.dataset.teamAction === "delete") {
                await deleteMaintenanceTeam(selectedTeam);
            }
        });

        await loadMaintenanceTeams();

        document.querySelectorAll(
            '.sidebar nav a[href="#maintenanceTeamsPage"]'
        ).forEach(link => {

            link.addEventListener("click", () => {
                setTimeout(loadMaintenanceTeams, 100);
            });

        });
    }

    document.addEventListener("DOMContentLoaded", initializeMaintenanceTeams);

})();