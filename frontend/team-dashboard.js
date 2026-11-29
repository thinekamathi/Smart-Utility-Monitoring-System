
const TEAM_API = "http://127.0.0.1:8080/api";

let teamComplaints = [];
let selectedComplaint = null;

const $ = (id) => document.getElementById(id);

async function teamApiRequest(url, options = {}) {
    const response = await fetch(`${TEAM_API}${url}`, {
        ...options,
        credentials: "include"
    });

    const contentType = response.headers.get("content-type") || "";

    const data = contentType.includes("application/json")
        ? await response.json()
        : await response.text();

    if (!response.ok) {
        throw new Error(
            data.message || data || "Something went wrong"
        );
    }

    return data;
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function formatDate(value) {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString("en-IN");
}

function showMessage(message, isError = true) {
    const element = $("teamMessage");

    element.textContent = message;
    element.style.color = isError ? "#c0392b" : "#167a50";
}

async function verifyTeamLogin() {
    try {
        const team = await teamApiRequest("/auth/team/me");

        $("teamWelcome").textContent =
            `${team.teamName} | ${team.teamCode} | ${team.utilityType}`;

        await loadTeamComplaints();

    } catch (error) {
        window.location.href = "team-login.html";
    }
}

async function loadTeamComplaints() {
    try {
        showMessage("");

        teamComplaints = await teamApiRequest("/team/complaints");

        updateSummary();
        renderTeamComplaints();

    } catch (error) {
        showMessage(error.message);
    }
}

function updateSummary() {
    const total = teamComplaints.length;

    const assigned = teamComplaints.filter(
        item => item.status === "Assigned"
    ).length;

    const progress = teamComplaints.filter(
        item => item.status === "In Progress"
    ).length;

    const resolved = teamComplaints.filter(
        item => item.status === "Resolved"
    ).length;

    $("totalAssigned").textContent = total;
    $("assignedCount").textContent = assigned;
    $("progressCount").textContent = progress;
    $("resolvedCount").textContent = resolved;
}

function getStatusClass(status) {
    if (status === "Assigned") return "status-assigned";
    if (status === "In Progress") return "status-progress";
    if (status === "Resolved") return "status-resolved";

    return "";
}

function renderTeamComplaints() {
    const tbody = $("teamComplaintsTableBody");
    const filter = $("complaintFilter").value;

    const filtered = filter === "All"
        ? teamComplaints
        : teamComplaints.filter(item => item.status === filter);

    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7">No complaints found.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = filtered.map(item => `
        <tr>
            <td>${escapeHTML(item.complaintCode)}</td>
            <td>${escapeHTML(item.issueType)}</td>
            <td>${escapeHTML(item.utilityType)}</td>
            <td>${escapeHTML(item.severity)}</td>
            <td>${escapeHTML(formatDate(item.reportedAt))}</td>
            <td>
                <span class="status-badge ${getStatusClass(item.status)}">
                    ${escapeHTML(item.status)}
                </span>
            </td>
            <td>
                <button
                    class="view-btn"
                    onclick="openComplaintDetails(${Number(item.complaintId)})"
                >
                    View
                </button>
            </td>
        </tr>
    `).join("");
}

function detailItem(label, value) {
    return `
        <div class="detail-item">
            <label>${escapeHTML(label)}</label>
            <p>${escapeHTML(value || "-")}</p>
        </div>
    `;
}

function openComplaintDetails(complaintId) {
    selectedComplaint = teamComplaints.find(
        item => Number(item.complaintId) === Number(complaintId)
    );

    if (!selectedComplaint) return;

    const item = selectedComplaint;

    $("complaintDetailsContent").innerHTML = `
        <div class="detail-grid">
            ${detailItem("Complaint ID", item.complaintCode)}
            ${detailItem("Status", item.status)}
            ${detailItem("Customer Name", item.contactName)}
            ${detailItem("Mobile Number", item.contactMobile)}
            ${detailItem("Utility", item.utilityType)}
            ${detailItem("Issue Type", item.issueType)}
            ${detailItem("Complaint Scope", item.complaintScope)}
            ${detailItem("Consumer Number", item.consumerNumber)}
            ${detailItem("Severity", item.severity)}
            ${detailItem("Affected Households", item.affectedHouseholds)}
            ${detailItem("Problem Since", formatDate(item.problemSince))}
            ${detailItem("Reported At", formatDate(item.reportedAt))}
            ${detailItem("Assigned At", formatDate(item.assignedAt))}
            ${detailItem("District", item.district)}
            ${detailItem("PIN Code", item.pinCode)}
            ${detailItem("Door Number", item.doorNumber)}
            ${detailItem("Street Name", item.streetName)}
            ${detailItem("Landmark", item.landmark)}
            ${detailItem("Zone / Depot", item.zoneOrDepot)}
            ${detailItem("Description", item.description)}
            ${detailItem("Additional Issue Details", item.issueDetails)}
        </div>
    `;

    $("teamStatusSection").hidden =
        item.status !== "Assigned";

    $("resolutionSection").hidden =
        item.status !== "In Progress";

    $("resolvedDetailsSection").hidden =
        item.status !== "Resolved";

    if (item.status === "Resolved") {
        $("resolvedDetailsContent").innerHTML = `
            ${detailItem(
                "Resolution Description",
                item.resolutionDescription
            )}
            ${detailItem(
                "Proof File",
                item.proofFileName
            )}
            ${detailItem(
                "Resolved At",
                formatDate(item.resolvedAt)
            )}
        `;
    }

    $("resolutionForm").reset();

    $("teamComplaintDetails").hidden = false;
    document.querySelector(".complaints-section").hidden = true;

    showMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
}

$("backToComplaintsBtn").addEventListener("click", function () {
    $("teamComplaintDetails").hidden = true;
    document.querySelector(".complaints-section").hidden = false;

    selectedComplaint = null;
});

$("startWorkBtn").addEventListener("click", async function () {
    if (!selectedComplaint) return;

    this.disabled = true;

    try {
        await teamApiRequest(
            `/team/complaints/${selectedComplaint.complaintId}/status`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    status: "In Progress"
                })
            }
        );

        await loadTeamComplaints();

        openComplaintDetails(selectedComplaint.complaintId);

        showMessage("Work started successfully.", false);

    } catch (error) {
        showMessage(error.message);
    } finally {
        this.disabled = false;
    }
});

$("resolutionForm").addEventListener("submit", async function (event) {
    event.preventDefault();

    if (!selectedComplaint) return;

    const description = $("resolutionDescription").value.trim();
    const proof = $("resolutionProof").files[0];

    if (!description) {
        showMessage("Enter the resolution description.");
        return;
    }

    if (!proof) {
        showMessage("Upload the proof photo.");
        return;
    }

    if (proof.size > 10 * 1024 * 1024) {
        showMessage("Proof photo must not exceed 10 MB.");
        return;
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(proof.type)) {
        showMessage("Upload JPG, PNG or WEBP only.");
        return;
    }

    const formData = new FormData();

    formData.append("resolutionDescription", description);
    formData.append("proof", proof);

    const button = $("resolveComplaintBtn");
    button.disabled = true;
    button.textContent = "Submitting...";

    try {
        await teamApiRequest(
            `/team/complaints/${selectedComplaint.complaintId}/resolve`,
            {
                method: "POST",
                body: formData
            }
        );

        const complaintId = selectedComplaint.complaintId;

        await loadTeamComplaints();

        openComplaintDetails(complaintId);

        showMessage("Complaint resolved successfully.", false);

    } catch (error) {
        showMessage(error.message);
    } finally {
        button.disabled = false;
        button.textContent = "Submit Resolution";
    }
});

$("complaintFilter").addEventListener(
    "change",
    renderTeamComplaints
);

$("refreshComplaintsBtn").addEventListener(
    "click",
    loadTeamComplaints
);

$("teamLogoutBtn").addEventListener("click", async function () {
    try {
        await teamApiRequest("/auth/logout", {
            method: "POST"
        });
    } finally {
        window.location.href = "team-login.html";
    }
});

verifyTeamLogin();
