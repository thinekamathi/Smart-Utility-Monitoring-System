
// ==========================================
// SMART UTILITY MONITORING SYSTEM
// ADMIN COMPLAINT MANAGEMENT
// ==========================================

const ADMIN_API = "http://127.0.0.1:8080/api";

let adminComplaints = [];
let adminTeams = [];
let activeComplaintFilter = "All";
let selectedAdminComplaint = null;
let adminProofObjectUrl = null;

const adminElement = (id) => document.getElementById(id);


// ==========================================
// 1. API REQUEST
// ==========================================

async function adminApiRequest(endpoint, options = {}) {

    const response = await fetch(`${ADMIN_API}${endpoint}`, {
        credentials: "include",
        ...options
    });

    const contentType = response.headers.get("content-type") || "";

    let data = null;

    if (contentType.includes("application/json")) {
        data = await response.json();
    } else {
        data = await response.text();
    }

    if (!response.ok) {

        const errorMessage =
            typeof data === "string"
                ? data
                : data?.message || data?.error || "Request failed.";

        throw new Error(errorMessage);
    }

    return data;
}


// ==========================================
// 2. SAFE HTML
// ==========================================

function adminEscape(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// ==========================================
// 3. DATE FORMAT
// ==========================================

function adminFormatDate(value) {

    if (!value) {
        return "Not available";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return adminEscape(value);
    }

    return date.toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}


// ==========================================
// 4. STATUS BADGE
// ==========================================

function adminStatusBadge(status) {

    const currentStatus = status || "Pending";

    let className = "status-pending";

    if (currentStatus === "Assigned") {
        className = "status-assigned";
    } else if (currentStatus === "In Progress") {
        className = "status-in-progress";
    } else if (currentStatus === "Resolved") {
        className = "status-resolved";
    }

    return `
        <span class="status-badge ${className}">
            ${adminEscape(currentStatus)}
        </span>
    `;
}


// ==========================================
// 5. COMPLAINT ID
// ==========================================

function adminComplaintCode(complaint) {

    return complaint.complaintCode ||
        `CMP${String(complaint.id).padStart(6, "0")}`;
}


// ==========================================
// 6. ADMIN AUTHENTICATION
// ==========================================

async function verifyAdminAccess() {

    try {

        const user = await adminApiRequest("/auth/me");

        if (!user || user.role !== "ADMIN") {

            const adminLink = document.querySelector(
                '.sidebar nav a[href="#outageReportsPage"]'
            );

            if (adminLink) {
                adminLink.style.display = "none";
            }

            return false;
        }

        return true;

    } catch (error) {

        console.error("Admin verification error:", error);

        return false;
    }
}


// ==========================================
// 7. GLOBAL MESSAGE
// ==========================================

function adminShowMessage(message, type = "error") {

    let messageElement = adminElement("adminComplaintMessage");

    if (!messageElement) {

        messageElement = document.createElement("p");

        messageElement.id = "adminComplaintMessage";

        const section = adminElement("outageReportsPage");

        if (section) {
            section.prepend(messageElement);
        }
    }

    messageElement.textContent = message;

    messageElement.className = `form-message ${type}`;
}


// ==========================================
// 8. LOAD ALL COMPLAINTS
// ==========================================

async function loadAdminComplaints() {

    const tableBody = adminElement("adminComplaintsTableBody");

    if (!tableBody) {
        return;
    }

    tableBody.innerHTML = `
        <tr>
            <td colspan="6">Loading complaints...</td>
        </tr>
    `;

    try {

        const data = await adminApiRequest("/outages");

        adminComplaints = Array.isArray(data) ? data : [];

        updateAdminComplaintSummary();

        renderAdminComplaints();

    } catch (error) {

        console.error("Complaint loading error:", error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="6">
                    ${adminEscape(error.message)}
                </td>
            </tr>
        `;
    }
}


// ==========================================
// 9. RENDER COMPLAINT LIST
// ==========================================
 function renderAdminComplaints() {

    const tableBody = adminElement("adminComplaintsTableBody");

    if (!tableBody) {
        return;
    }

    const searchInput = adminElement("adminComplaintSearch");

    const searchText = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    const searchPhone = searchText.replace(/\D/g, "");

    const filteredComplaints = adminComplaints.filter(complaint => {

        // Status filter
        const matchesStatus =
            activeComplaintFilter === "All" ||
            complaint.status === activeComplaintFilter;

        if (!matchesStatus) {
            return false;
        }

        // Complaint ID
        const complaintId = String(
            adminComplaintCode(complaint)
        ).toLowerCase();

        // Customer name - check multiple possible fields
        const customerName = String(
            complaint.contactName ||
            complaint.user?.fullName ||
            complaint.fullName ||
            ""
        ).toLowerCase();

        // Customer mobile number
        const customerMobile = String(
            complaint.contactMobile ||
            complaint.user?.mobileNumber ||
            complaint.mobileNumber ||
            ""
        ).replace(/\D/g, "");

        const matchesSearch =
            !searchText ||
            complaintId.includes(searchText) ||
            customerName.includes(searchText) ||
            (searchPhone.length > 0 &&
             customerMobile.includes(searchPhone));

        return matchesSearch;
    });

    if (filteredComplaints.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="6">
                    No matching complaints found.
                </td>
            </tr>
        `;

        return;
    }

    tableBody.innerHTML = filteredComplaints.map(complaint => {

        return `
            <tr>
                <td>
                    <strong>
                        ${adminEscape(adminComplaintCode(complaint))}
                    </strong>
                </td>

                <td>
                    ${adminEscape(complaint.issueType || "Not specified")}
                </td>

                <td>
                    ${adminEscape(complaint.utilityType || "-")}
                </td>

                <td>
                    ${adminEscape(complaint.severity || "-")}
                </td>

                <td>
                    ${adminStatusBadge(complaint.status)}
                </td>

                <td>
                    <button
                        type="button"
                        class="view-button"
                        data-admin-view="${Number(complaint.id)}">
                        View Details
                    </button>
                </td>
            </tr>
        `;

    }).join("");
}


// ==========================================
// 10. ADMIN SUMMARY
// ==========================================

function updateAdminComplaintSummary() {

    const total = adminComplaints.length;

    const pending = adminComplaints.filter(
        complaint => complaint.status === "Pending"
    ).length;

    const assigned = adminComplaints.filter(
        complaint => complaint.status === "Assigned"
    ).length;

    const inProgress = adminComplaints.filter(
        complaint => complaint.status === "In Progress"
    ).length;

    const resolved = adminComplaints.filter(
        complaint => complaint.status === "Resolved"
    ).length;

    const counts = {
        adminTotalCount: total,
        adminPendingCount: pending,
        adminAssignedCount: assigned,
        adminProgressCount: inProgress,
        adminResolvedCount: resolved
    };

    Object.entries(counts).forEach(([id, value]) => {

        const element = adminElement(id);

        if (element) {
            element.textContent = value;
        }
    });
}


// ==========================================
// 11. COMPLAINT FILTER TABS
// ==========================================
function initializeComplaintFilters() {

    // Search listener
    const searchInput = adminElement("adminComplaintSearch");

    if (searchInput) {
        searchInput.addEventListener("input", () => {
            renderAdminComplaints();
        });
    }

    // Status tab listeners
    document.querySelectorAll(".complaint-tab").forEach(button => {

        button.addEventListener("click", () => {

            activeComplaintFilter = button.dataset.status || "All";

            document.querySelectorAll(".complaint-tab").forEach(tab => {
                tab.classList.toggle("active", tab === button);
            });

            showAdminComplaintList();

            renderAdminComplaints();
        });
    });
}


// ==========================================
// 12. SHOW COMPLAINT LIST
// ==========================================

function showAdminComplaintList() {

    const listView = adminElement("adminComplaintList");
    const detailsView = adminElement("adminComplaintDetails");

    if (listView) {
        listView.style.display = "block";
    }

    if (detailsView) {
        detailsView.style.display = "none";
    }

    selectedAdminComplaint = null;

    if (adminProofObjectUrl) {
        URL.revokeObjectURL(adminProofObjectUrl);
        adminProofObjectUrl = null;
    }
}


// ==========================================
// 13. CREATE RESOLUTION SECTION
// ==========================================

function createAdminResolutionSection() {

    let section = adminElement("adminResolutionSection");

    if (section) {
        return section;
    }

    const detailsView = adminElement("adminComplaintDetails");

    if (!detailsView) {
        return null;
    }

    section = document.createElement("div");

    section.id = "adminResolutionSection";

    section.style.cssText = `
        display: none;
        margin-top: 20px;
        padding: 20px;
        border: 1px solid #dce3ec;
        border-radius: 12px;
        background: #ffffff;
    `;

    section.innerHTML = `
        <h3 style="margin-bottom:15px;">
            Resolution Details
        </h3>

        <p style="margin-bottom:12px;">
            <strong>Resolution Description:</strong>
        </p>

        <p id="adminResolutionDescription"
           style="white-space:pre-wrap; margin-bottom:18px;">
        </p>

        <p style="margin-bottom:15px;">
            <strong>Resolved Date:</strong>
            <span id="adminResolutionDate"></span>
        </p>

        <div id="adminResolutionPhotoContainer">
        </div>
    `;

    const assignmentInfo = adminElement("adminAssignmentInfo");

    if (assignmentInfo && assignmentInfo.parentNode) {

        assignmentInfo.insertAdjacentElement("afterend", section);

    } else {

        detailsView.appendChild(section);
    }

    return section;
}


// ==========================================
// 14. LOAD RESOLUTION DESCRIPTION AND PHOTO
// ==========================================

async function loadAdminResolutionDetails(complaintId) {

    const section = createAdminResolutionSection();

    if (!section) {
        return;
    }

    section.style.display = "block";

    const descriptionElement =
        adminElement("adminResolutionDescription");

    const dateElement =
        adminElement("adminResolutionDate");

    const photoContainer =
        adminElement("adminResolutionPhotoContainer");

    descriptionElement.textContent = "Loading resolution details...";

    dateElement.textContent = "-";

    photoContainer.innerHTML = "";

    try {

        const resolution = await adminApiRequest(
            `/admin/resolutions/complaint/${complaintId}`
        );

        descriptionElement.textContent =
            resolution.resolutionDescription || "No description provided.";

        dateElement.textContent =
            adminFormatDate(resolution.resolvedAt);

        if (resolution.proofUrl) {

            photoContainer.innerHTML = `
                <p style="margin-bottom:10px;">
                    <strong>Proof Photo:</strong>
                </p>
                <p>Loading proof photo...</p>
            `;

            const response = await fetch(
                `${ADMIN_API}${resolution.proofUrl.replace(/^\/api/, "")}`,
                {
                    credentials: "include"
                }
            );

            if (!response.ok) {
                throw new Error("Unable to load proof photo.");
            }

            const imageBlob = await response.blob();

            if (adminProofObjectUrl) {
                URL.revokeObjectURL(adminProofObjectUrl);
            }

            adminProofObjectUrl = URL.createObjectURL(imageBlob);

            photoContainer.innerHTML = `
                <p style="margin-bottom:10px;">
                    <strong>Proof Photo:</strong>
                </p>

                <img
                    src="${adminProofObjectUrl}"
                    alt="Complaint resolution proof"
                    style="
                        display:block;
                        max-width:100%;
                        width:450px;
                        max-height:350px;
                        object-fit:contain;
                        border-radius:10px;
                        border:1px solid #dce3ec;
                        cursor:pointer;
                    "
                    id="adminResolutionProofImage"
                >

                <p style="margin-top:8px; color:#64748b;">
                    ${adminEscape(resolution.proofFileName || "Resolution proof")}
                </p>
            `;

            const proofImage =
                adminElement("adminResolutionProofImage");

            if (proofImage) {

                proofImage.addEventListener("click", () => {
                    window.open(adminProofObjectUrl, "_blank");
                });
            }

        } else {

            photoContainer.innerHTML =
                "<p>No proof photo available.</p>";
        }

    } catch (error) {

        console.error("Resolution loading error:", error);

        descriptionElement.textContent =
            error.message || "Unable to load resolution details.";

        photoContainer.innerHTML =
            "<p>Proof photo is not available.</p>";
    }
}


// ==========================================
// 15. SHOW COMPLAINT DETAILS
// ==========================================

async function openAdminComplaintDetails(complaintId) {

    const complaint = adminComplaints.find(
        item => Number(item.id) === Number(complaintId)
    );

    if (!complaint) {

        adminShowMessage("Complaint not found.");

        return;
    }

    if (adminProofObjectUrl) {
        URL.revokeObjectURL(adminProofObjectUrl);
        adminProofObjectUrl = null;
    }

    selectedAdminComplaint = complaint;

    const listView = adminElement("adminComplaintList");
    const detailsView = adminElement("adminComplaintDetails");

    if (listView) {
        listView.style.display = "none";
    }

    if (detailsView) {
        detailsView.style.display = "block";
    }

    // Customer details

    adminElement("adminCustomerName").textContent =
        complaint.contactName || "Not provided";

    adminElement("adminCustomerMobile").textContent =
        complaint.contactMobile || "Not provided";


    // Complaint information

    adminElement("adminComplaintCode").textContent =
        adminComplaintCode(complaint);

    adminElement("adminUtilityType").textContent =
        complaint.utilityType || "-";

    adminElement("adminIssueType").textContent =
        complaint.issueType || "-";

    adminElement("adminSeverity").textContent =
        complaint.severity || "-";

    adminElement("adminComplaintScope").textContent =
        complaint.complaintScope || "-";

    adminElement("adminComplaintStatus").innerHTML =
        adminStatusBadge(complaint.status);

    adminElement("adminDescription").textContent =
        complaint.description || "Not provided";


    // Location details

    adminElement("adminDistrict").textContent =
        complaint.district || "-";

    adminElement("adminPinCode").textContent =
        complaint.pinCode || "-";

    adminElement("adminDoorNumber").textContent =
        complaint.doorNumber || "-";

    adminElement("adminStreetName").textContent =
        complaint.streetName || "-";

    adminElement("adminLandmark").textContent =
        complaint.landmark || "-";

    adminElement("adminZoneOrDepot").textContent =
        complaint.zoneOrDepot || "-";


    // Assignment section

    const assignmentSection = adminElement("adminAssignmentSection");
    const assignmentInfo = adminElement("adminAssignmentInfo");

    const assignButton = adminElement("adminAssignBtn");

    const message = adminElement("adminComplaintMessage");

    if (message) {
        message.textContent = "";
    }

    // Hide old resolution information first

    const resolutionSection = createAdminResolutionSection();

    if (resolutionSection) {
        resolutionSection.style.display = "none";
    }

    if (complaint.status === "Pending") {

        assignmentSection.style.display = "block";
        assignmentInfo.style.display = "none";

        await loadAdminTeams(complaint.utilityType);

    } else {

        assignmentSection.style.display = "none";
        assignmentInfo.style.display = "block";

        await loadAdminAssignmentInfo(complaint.id);
    }

    // Resolved complaint: show description and proof photo

    if (complaint.status === "Resolved") {

        await loadAdminResolutionDetails(complaint.id);
    }

    if (assignButton) {
        assignButton.disabled = false;
        assignButton.textContent = "Assign Work";
    }

    detailsView.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// ==========================================
// 16. LOAD MAINTENANCE TEAMS
// ==========================================

async function loadAdminTeams(utilityType) {

    const select = adminElement("adminTeamSelect");

    if (!select) {
        return;
    }

    select.innerHTML = `
        <option value="">Loading teams...</option>
    `;

    try {

        const data = await adminApiRequest(
            "/admin/maintenance-teams"
        );

        adminTeams = Array.isArray(data) ? data : [];

        const availableTeams = adminTeams.filter(team => {

            return team.active !== false &&
                team.utilityType === utilityType;
        });

        select.innerHTML = `
            <option value="">Select Maintenance Team</option>
        `;

        if (availableTeams.length === 0) {

            select.innerHTML = `
                <option value="">No ${adminEscape(utilityType)} teams available</option>
            `;

            return;
        }

        availableTeams.forEach(team => {

            const option = document.createElement("option");

            option.value = team.id;

            option.textContent =
                `${team.teamName} (${team.teamCode})`;

            select.appendChild(option);
        });

    } catch (error) {

        console.error("Team loading error:", error);

        select.innerHTML = `
            <option value="">Unable to load teams</option>
        `;

        adminShowMessage(error.message);
    }
}


// ==========================================
// 17. LOAD ASSIGNMENT INFORMATION
// ==========================================

async function loadAdminAssignmentInfo(complaintId) {

    const infoElement = adminElement("adminAssignedTeam");

    if (!infoElement) {
        return;
    }

    infoElement.textContent = "Loading assignment information...";

    try {

        const assignment = await adminApiRequest(
            `/admin/assignments/complaint/${complaintId}`
        );

        const team = assignment.team || {};

        infoElement.innerHTML = `
            <strong>Team Name:</strong>
            ${adminEscape(team.teamName || "-")}
            <br><br>

            <strong>Team Code:</strong>
            ${adminEscape(team.teamCode || "-")}
            <br><br>

            <strong>Utility:</strong>
            ${adminEscape(team.utilityType || "-")}
            <br><br>

            <strong>Assigned Date:</strong>
            ${adminEscape(adminFormatDate(assignment.assignedAt))}
            <br><br>

            <strong>Assigned By:</strong>
            ${adminEscape(assignment.assignedByEmail || "-")}
        `;

    } catch (error) {

        console.error("Assignment information error:", error);

        infoElement.textContent =
            "Assignment information is not available.";
    }
}


// ==========================================
// 18. ASSIGN COMPLAINT
// ==========================================

async function assignAdminComplaint() {

    if (!selectedAdminComplaint) {

        adminShowMessage("Please select a complaint.");

        return;
    }

    if (selectedAdminComplaint.status !== "Pending") {

        adminShowMessage("Only Pending complaints can be assigned.");

        return;
    }

    const teamId = adminElement("adminTeamSelect").value;

    if (!teamId) {

        adminShowMessage("Please select a maintenance team.");

        return;
    }

    const button = adminElement("adminAssignBtn");

    button.disabled = true;
    button.textContent = "Assigning...";

    try {

        await adminApiRequest("/admin/assignments", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                complaintId: selectedAdminComplaint.id,
                teamId: Number(teamId)
            })
        });

        adminShowMessage(
            "Complaint assigned successfully.",
            "success"
        );

        const complaintId = selectedAdminComplaint.id;

        await loadAdminComplaints();

        const updatedComplaint = adminComplaints.find(
            item => Number(item.id) === Number(complaintId)
        );

        if (updatedComplaint) {
            await openAdminComplaintDetails(updatedComplaint.id);
        }

    } catch (error) {

        console.error("Assignment error:", error);

        adminShowMessage(error.message);

    } finally {

        button.disabled = false;
        button.textContent = "Assign Work";
    }
}


// ==========================================
// 19. ADMIN COMPLAINT EVENT LISTENERS
// ==========================================

function initializeAdminComplaintEvents() {

    const backButton = adminElement("backToComplaintsBtn");

    if (backButton) {

        backButton.addEventListener("click", () => {

            showAdminComplaintList();

            renderAdminComplaints();

            adminElement("outageReportsPage").scrollIntoView({
                behavior: "smooth"
            });
        });
    }

    const assignButton = adminElement("adminAssignBtn");

    if (assignButton) {

        assignButton.addEventListener("click", assignAdminComplaint);
    }

    document.addEventListener("click", event => {

        const button = event.target.closest("[data-admin-view]");

        if (!button) {
            return;
        }

        openAdminComplaintDetails(button.dataset.adminView);
    });
}


// ==========================================
// 20. INITIALIZE ADMIN COMPLAINT MANAGEMENT
// ==========================================

async function initializeAdminComplaintManagement() {

    const complaintPage = adminElement("outageReportsPage");

    if (!complaintPage) {
        return;
    }

    const isAdmin = await verifyAdminAccess();

    if (!isAdmin) {
        return;
    }

    initializeComplaintFilters();

    initializeAdminComplaintEvents();

    await loadAdminComplaints();
}


// ==========================================
// 21. REFRESH WHEN OPENING OUTAGE REPORTS
// ==========================================

document.querySelectorAll(".sidebar nav a").forEach(link => {

    link.addEventListener("click", () => {

        if (link.getAttribute("href") === "#outageReportsPage") {

            setTimeout(() => {
                loadAdminComplaints();
            }, 100);
        }
    });
});


// ==========================================
// 22. START ADMIN MODULE
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    initializeAdminComplaintManagement();

});
