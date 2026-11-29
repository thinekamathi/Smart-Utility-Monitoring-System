
const TRACKING_API = "http://127.0.0.1:8080/api";

let trackingComplaints = [];
let selectedTrackingUtility = "";

async function trackingRequest(url) {
    const response = await fetch(`${TRACKING_API}${url}`, {
        method: "GET",
        credentials: "include"
    });

    if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
    }

    return response.json();
}

function trackingText(value) {
    return value === null || value === undefined || value === ""
        ? "-"
        : String(value);
}

function trackingSetText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = trackingText(value);
    }
}

function trackingStatus(status) {
    return String(status || "").trim().toLowerCase();
}

function updateTrackingSummary() {
    const water = trackingComplaints.filter(
        complaint => complaint.utilityType === "Water"
    );

    const electricity = trackingComplaints.filter(
        complaint => complaint.utilityType === "Electricity"
    );

    const updateCounts = (items, prefix) => {
        const resolved = items.filter(
            item => trackingStatus(item.status) === "resolved"
        ).length;

        const pending = items.filter(
            item => trackingStatus(item.status) === "pending"
        ).length;

        trackingSetText(`${prefix}TotalCount`, items.length);
        trackingSetText(`${prefix}ResolvedCount`, resolved);
        trackingSetText(`${prefix}PendingCount`, pending);
    };

    updateCounts(water, "water");
    updateCounts(electricity, "electricity");
}

async function loadTrackingComplaints() {
    const message = document.getElementById("trackingMessage");

    try {
        if (message) {
            message.textContent = "Loading complaints...";
        }

        const data = await trackingRequest("/outages");

        trackingComplaints = Array.isArray(data)
            ? data
            : Array.isArray(data.content)
                ? data.content
                : [];

        updateTrackingSummary();

        if (message) {
            message.textContent = "";
        }

        if (selectedTrackingUtility) {
            renderTrackingComplaints(selectedTrackingUtility);
        }

    } catch (error) {
        console.error("Tracking load error:", error);

        if (message) {
            message.textContent =
                "Unable to load complaints. Please login again or try later.";
        }
    }
}

window.showTrackingComplaints = function (utilityType) {
    selectedTrackingUtility = utilityType;

    const list = document.getElementById("trackingComplaintList");
    const details = document.getElementById("trackingComplaintDetails");
    const title = document.getElementById("trackingListTitle");

    if (list) list.style.display = "block";
    if (details) details.style.display = "none";

    if (title) {
        title.textContent = `${utilityType} Complaints`;
    }

    renderTrackingComplaints(utilityType);
};

function renderTrackingComplaints(utilityType) {
    const tableBody = document.getElementById(
        "trackingComplaintsTableBody"
    );

    if (!tableBody) return;

    tableBody.replaceChildren();

    const filtered = trackingComplaints.filter(
        complaint => complaint.utilityType === utilityType
    );

    if (filtered.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.textContent = "No complaints found.";

        row.appendChild(cell);
        tableBody.appendChild(row);
        return;
    }

    filtered.forEach(complaint => {
        const row = document.createElement("tr");

        const values = [
            complaint.complaintCode || `CMP${complaint.id}`,
            complaint.issueType,
            complaint.severity,
            complaint.reportedAt
                ? new Date(complaint.reportedAt).toLocaleDateString()
                : "-",
            complaint.status
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = trackingText(value);
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");
        const viewButton = document.createElement("button");

        viewButton.type = "button";
        viewButton.textContent = "View Details";

        viewButton.addEventListener("click", () => {
            openTrackingComplaint(complaint);
        });

        actionCell.appendChild(viewButton);
        row.appendChild(actionCell);

        tableBody.appendChild(row);
    });
}

async function openTrackingComplaint(complaint) {
    const list = document.getElementById("trackingComplaintList");
    const details = document.getElementById("trackingComplaintDetails");
    const message = document.getElementById("trackingMessage");

    if (list) list.style.display = "none";
    if (details) details.style.display = "block";

    if (message) {
        message.textContent = "Loading complaint details...";
    }

    // Display complaint information already available in the list response.
    displayTrackingDetails(complaint);

    try {
        // This user-authorized endpoint will provide team and resolution details.
        const detail = await trackingRequest(
            `/tracking/complaints/${complaint.id}`
        );

        displayTrackingDetails({
            ...complaint,
            ...detail
        });

        if (message) message.textContent = "";

    } catch (error) {
        console.error("Tracking details error:", error);

        if (message) {
            message.textContent =
                "Basic complaint details are shown. Team and resolution details need the tracking API.";
        }
    }
}

function displayTrackingDetails(complaint) {
    trackingSetText("trackingCustomerName", complaint.contactName);
    trackingSetText("trackingCustomerMobile", complaint.contactMobile);

    trackingSetText(
        "trackingComplaintCode",
        complaint.complaintCode || `CMP${complaint.id}`
    );

    trackingSetText("trackingUtilityType", complaint.utilityType);
    trackingSetText("trackingIssueType", complaint.issueType);
    trackingSetText("trackingSeverity", complaint.severity);
    trackingSetText("trackingComplaintScope", complaint.complaintScope);
    trackingSetText(
    "trackingAffectedHouseholds",
    complaint.affectedHouseholds
    );
    trackingSetText("trackingComplaintStatus", complaint.status);
    trackingSetText("trackingDescription", complaint.description);

    trackingSetText("trackingDistrict", complaint.district);
    trackingSetText("trackingPinCode", complaint.pinCode);
    trackingSetText("trackingDoorNumber", complaint.doorNumber);
    trackingSetText("trackingStreetName", complaint.streetName);
    trackingSetText("trackingLandmark", complaint.landmark);
    trackingSetText("trackingZoneOrDepot", complaint.zoneOrDepot);

    const team = complaint.team || complaint.assignment?.team || null;
    const teamSection = document.getElementById("trackingTeamSection");

    if (team) {
        if (teamSection) teamSection.style.display = "block";

        trackingSetText("trackingTeamName", team.teamName);
        trackingSetText("trackingTeamCode", team.teamCode);
        trackingSetText("trackingTeamUtility", team.utilityType);
        trackingSetText(
            "trackingTeamPhone",
            team.phoneNumber || team.mobileNumber
        );
    } else {
        if (teamSection) teamSection.style.display = "none";
    }

    const resolution = complaint.resolution || null;
    const resolutionSection = document.getElementById(
        "trackingResolutionSection"
    );

    if (
        trackingStatus(complaint.status) === "resolved" &&
        resolution
    ) {
        if (resolutionSection) {
            resolutionSection.style.display = "block";
        }

        trackingSetText(
            "trackingResolutionDescription",
            resolution.resolutionDescription
        );

        const proof = document.getElementById(
            "trackingResolutionProof"
        );

        if (proof && resolution.proofUrl) {
            proof.src = resolution.proofUrl.startsWith("http")
                ? resolution.proofUrl
                : `${TRACKING_API}${resolution.proofUrl}`;

            proof.style.display = "block";
        } else if (proof) {
            proof.removeAttribute("src");
            proof.style.display = "none";
        }

    } else {
        if (resolutionSection) {
            resolutionSection.style.display = "none";
        }
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const backButton = document.getElementById(
        "backToTrackingListBtn"
    );

    if (backButton) {
        backButton.addEventListener("click", () => {
            const list = document.getElementById(
                "trackingComplaintList"
            );

            const details = document.getElementById(
                "trackingComplaintDetails"
            );

            if (details) details.style.display = "none";
            if (list) list.style.display = "block";
        });
    }

    loadTrackingComplaints();
});
