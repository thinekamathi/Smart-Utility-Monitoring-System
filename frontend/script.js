
// ==========================================
// SMART UTILITY MONITORING SYSTEM
// COMPLETE FRONTEND JAVASCRIPT
// ==========================================

const API = "http://127.0.0.1:8080/api";

// ==========================================
// 1. DASHBOARD SUMMARY
// ==========================================

async function loadDashboard() {
    try {
        const response = await fetch(`${API}/dashboard/summary`, {
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Failed to load dashboard data");
        }

        const data = await response.json();

        const userRole = document.body.dataset.role;

        if (userRole === "USER") {

            document.getElementById("userTotalComplaints").textContent =
                data.totalOutages ?? 0;

            document.getElementById("userPendingComplaints").textContent =
                data.pendingOutages ?? 0;

            document.getElementById("userAssignedComplaints").textContent =
                data.assignedOutages ?? 0;

            document.getElementById("userInProgressComplaints").textContent =
                data.inProgressOutages ?? 0;

            document.getElementById("userResolvedComplaints").textContent =
                data.resolvedOutages ?? 0;

           } else if (userRole === "ADMIN") {
           document.getElementById("totalOutages").textContent = data.totalOutages ?? 0;
           document.getElementById("pendingOutages").textContent = data.pendingOutages ?? 0;
           document.getElementById("assignedOutages").textContent = data.assignedOutages ?? 0;
           document.getElementById("inProgressOutages").textContent = data.inProgressOutages ?? 0;
           document.getElementById("resolvedOutages").textContent = data.resolvedOutages ?? 0;
           }
    } catch (error) {
        console.error("Dashboard Error:", error);
    }
}



// ==========================================
// 2. AREA MANAGEMENT
// ==========================================

async function loadAreas() {
    try {
        const response = await fetch(`${API}/areas`, {
            method: "GET",
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error(`Unable to load areas. Status: ${response.status}`);
        }

        const areas = await response.json();

        const searchInput = document.getElementById("areaSearch");

        const searchValue = searchInput
            ? searchInput.value.toLowerCase()
            : "";

        const filteredAreas = areas.filter(area =>
            (area.areaName || "").toLowerCase().includes(searchValue) ||
            (area.district || "").toLowerCase().includes(searchValue) ||
            (area.address || "").toLowerCase().includes(searchValue)
        );

        const tableBody = document.getElementById("areaTableBody");

        if (!tableBody) {
            console.error("Area table body not found!");
            return;
        }

        tableBody.innerHTML = "";

        if (filteredAreas.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align:center;">
                        No areas found
                    </td>
                </tr>
            `;
            return;
        }

        filteredAreas.forEach(area => {
            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${area.id}</td>
                <td>${area.areaName || ""}</td>
                <td>${area.district || ""}</td>
                <td>${area.address || ""}</td>

                <td>
                    <span class="${area.waterAvailable ? "available" : "not-available"}">
                        ${area.waterAvailable ? "Available" : "Not Available"}
                    </span>
                </td>

                <td>
                    <span class="${area.electricityAvailable ? "available" : "not-available"}">
                        ${area.electricityAvailable ? "Available" : "Not Available"}
                    </span>
                </td>

                <td>
                    <button onclick="editArea(${area.id})">Edit</button>
                    <button onclick="deleteArea(${area.id})">Delete</button>
                </td>
            `;

            tableBody.appendChild(row);
        });

    } catch (error) {
        console.error("Area loading error:", error);
    }
}


// ==========================================
// 3. LOCATION AUTOCOMPLETE SEARCH
// ==========================================

let locationSearchTimer;
let selectedLocation = null;

const locationSearch = document.getElementById("locationSearch");
const locationSuggestions = document.getElementById("locationSuggestions");
const selectedAddress = document.getElementById("selectedAddress");
const latitudeInput = document.getElementById("latitude");
const longitudeInput = document.getElementById("longitude");

if (locationSearch && locationSuggestions) {

    locationSearch.addEventListener("input", () => {

        clearTimeout(locationSearchTimer);

        selectedLocation = null;

        selectedAddress.value = "";
        latitudeInput.value = "";
        longitudeInput.value = "";

        const query = locationSearch.value.trim();

        locationSuggestions.innerHTML = "";

        if (query.length < 3) {
            locationSuggestions.style.display = "none";
            return;
        }

        locationSuggestions.style.display = "block";

        locationSuggestions.innerHTML = `
            <div class="location-search-message">
                Searching locations...
            </div>
        `;

        locationSearchTimer = setTimeout(async () => {

            try {

                const response = await fetch(
                    `${API}/locations/search?q=${encodeURIComponent(query)}`,
                    { credentials: "include" }
                );

                if (!response.ok) {
                    throw new Error("Location search failed");
                }

                const locations = await response.json();

                if (locationSearch.value.trim() !== query) {
                    return;
                }

                locationSuggestions.innerHTML = "";

                if (locations.length === 0) {
                    locationSuggestions.innerHTML = `
                        <div class="location-search-message">
                            No locations found
                        </div>
                    `;
                    return;
                }

                locations.forEach(location => {

                    const item = document.createElement("div");

                    item.className = "location-suggestion-item";

                    const name = document.createElement("div");

                    name.className = "location-name";
                    name.textContent = location.name || "Location";

                    const address = document.createElement("div");

                    address.className = "location-address";
                    address.textContent = location.displayName || location.address || "";

                    item.appendChild(name);
                    item.appendChild(address);

                    item.addEventListener("click", () => {

                        selectedLocation = location;

                        locationSearch.value =
                            location.name || "";

                        selectedAddress.value =
                            location.displayName || location.address || "";

                        latitudeInput.value = location.latitude || "";
                        longitudeInput.value = location.longitude || "";

                        locationSuggestions.style.display = "none";
                    });

                    locationSuggestions.appendChild(item);
                });

            } catch (error) {

                console.error("Location search error:", error);

                locationSuggestions.innerHTML = `
                    <div class="location-search-message">
                        Unable to search locations
                    </div>
                `;
            }

        }, 400);
    });
}


// ==========================================
// 4. ADD AREA
// ==========================================

const addAreaBtn = document.getElementById("addAreaBtn");

if (addAreaBtn) {

    addAreaBtn.addEventListener("click", async () => {

        const areaName = document.getElementById("areaName").value.trim();
        const district = document.getElementById("district").value.trim();

        const waterAvailable =
            document.getElementById("waterAvailable").checked;

        const electricityAvailable =
            document.getElementById("electricityAvailable").checked;

        const address =
            document.getElementById("selectedAddress").value.trim();

        const latitude =
            document.getElementById("latitude").value;

        const longitude =
            document.getElementById("longitude").value;

        if (!areaName || !district) {
            alert("Please enter area name and district");
            return;
        }

        const areaData = {
            areaName,
            district,
            waterAvailable,
            electricityAvailable,
            address,
            latitude: latitude ? Number(latitude) : null,
            longitude: longitude ? Number(longitude) : null
        };

        try {

            const response = await fetch(`${API}/areas`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(areaData)
            });

            if (!response.ok) {
                const message = await response.text();
                throw new Error(message || "Unable to add area");
            }

            alert("Area added successfully");

            document.getElementById("areaName").value = "";
            document.getElementById("district").value = "";
            document.getElementById("selectedAddress").value = "";
            document.getElementById("locationSearch").value = "";
            document.getElementById("latitude").value = "";
            document.getElementById("longitude").value = "";
            document.getElementById("waterAvailable").checked = true;
            document.getElementById("electricityAvailable").checked = true;

            selectedLocation = null;

            await loadAreas();
            await loadOutageAreas();
            await loadMaintenanceAreas();
            await loadDashboard();

        } catch (error) {

            console.error("Add area error:", error);
            alert("Error adding area: " + error.message);
        }
    });
}


// ==========================================
// 5. EDIT AREA
// ==========================================

async function editArea(id) {

    try {

        const response = await fetch(`${API}/areas/${id}`, {
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Unable to load area details");
        }

        const area = await response.json();

        const newName = prompt("Enter area name:", area.areaName);

        if (newName === null) return;

        const newDistrict = prompt("Enter district:", area.district);

        if (newDistrict === null) return;

        const updatedArea = {
            ...area,
            areaName: newName.trim(),
            district: newDistrict.trim()
        };

        const updateResponse = await fetch(`${API}/areas/${id}`, {
            method: "PUT",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(updatedArea)
        });

        if (!updateResponse.ok) {
            throw new Error("Unable to update area");
        }

        alert("Area updated successfully");

        await loadAreas();
        await loadOutageAreas();
        await loadMaintenanceAreas();

    } catch (error) {

        console.error("Edit area error:", error);
        alert(error.message);
    }
}


// ==========================================
// 6. DELETE AREA
// ==========================================

async function deleteArea(id) {

    if (!confirm("Are you sure you want to delete this area?")) {
        return;
    }

    try {

        const response = await fetch(`${API}/areas/${id}`, {
            method: "DELETE",
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Unable to delete area");
        }

        alert("Area deleted successfully");

        await loadAreas();
        await loadOutageAreas();
        await loadMaintenanceAreas();
        await loadDashboard();

    } catch (error) {

        console.error("Delete area error:", error);
        alert(error.message);
    }
}


// ==========================================
// 7. LOAD AREAS INTO DROPDOWNS
// ==========================================

async function loadOutageAreas() {

    try {

        const response = await fetch(`${API}/areas`, {
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Unable to load complaint areas");
        }

        const areas = await response.json();

        const select = document.getElementById("outageArea");

        if (!select) return;

        select.innerHTML = `<option value="">Select Area</option>`;

        areas.forEach(area => {

            const option = document.createElement("option");

            option.value = area.id;
            option.textContent = `${area.areaName} - ${area.district}`;

            select.appendChild(option);
        });

    } catch (error) {

        console.error("Complaint area loading error:", error);
    }
}


async function loadMaintenanceAreas() {

    try {

        const response = await fetch(`${API}/areas`, {
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Unable to load maintenance areas");
        }

        const areas = await response.json();

        const select = document.getElementById("maintenanceArea");

        if (!select) return;

        select.innerHTML = `<option value="">Select Area</option>`;

        areas.forEach(area => {

            const option = document.createElement("option");

            option.value = area.id;
            option.textContent = `${area.areaName} - ${area.district}`;

            select.appendChild(option);
        });

    } catch (error) {

        console.error("Maintenance area loading error:", error);
    }
}


// ==========================================
// 8. PROFESSIONAL COMPLAINT FORM
// ==========================================


 // ==========================================
 // 8. PROFESSIONAL COMPLAINT FORM
 // ==========================================

const complaintForm = document.getElementById("outageForm");

const utilityTypeSelect = document.getElementById("utilityType");
const issueTypeSelect = document.getElementById("issueType");
const issueQuestions = document.getElementById("issueQuestions");


// ==========================================
// LOAD USER DETAILS
// ==========================================

async function loadComplaintUserDetails() {

    try {

        const response = await fetch(`${API}/auth/me`, {
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Unable to load account details");
        }

        const user = await response.json();

        const nameInput = document.getElementById("contactName");
        const mobileInput = document.getElementById("contactMobile");

        if (nameInput && !nameInput.value) {
            nameInput.value = user.fullName || "";
        }

        if (mobileInput && !mobileInput.value) {
            mobileInput.value = user.mobileNumber || "";
        }

    } catch (error) {

        console.error("User details error:", error);
    }
}


// ==========================================
// ISSUE TYPES
// ==========================================

const complaintIssueTypes = {

    Water: [
        "No Water Supply",
        "Low Water Pressure",
        "Pipeline Leakage",
        "Pipe Burst",
        "Dirty / Contaminated Water",
        "Sewage Mixing with Drinking Water",
        "Water Overflow",
        "Other"
    ],

    Electricity: [
        "Complete Power Outage",
        "Frequent Power Cuts",
        "Low Voltage",
        "Voltage Fluctuation",
        "Damaged Electric Pole",
        "Transformer Failure",
        "Exposed / Sparking Wires",
        "Streetlight Failure",
        "Other"
    ]
};


// ==========================================
// DYNAMIC QUESTIONS
// ==========================================

const issueQuestionFields = {

    "No Water Supply": [
        "When did the water supply stop?",
        "Is the issue affecting the entire street or an individual house?"
    ],

    "Low Water Pressure": [
        "When does the low pressure occur?",
        "Is the issue affecting one house or multiple houses?"
    ],

    "Pipeline Leakage": [
        "Where is the leakage located?",
        "Is the leakage continuous or occasional?"
    ],

    "Pipe Burst": [
        "Is water flowing onto the road?",
        "Has the road been damaged?"
    ],

    "Dirty / Contaminated Water": [
        "What is the colour of the water?",
        "Does the water have an unusual smell?",
        "Are visible particles present?"
    ],

    "Sewage Mixing with Drinking Water": [
        "Does the water have a sewage smell?",
        "Have you noticed unusual colour in the water?"
    ],

    "Water Overflow": [
        "Where is the overflow occurring?",
        "How long has it been happening?"
    ],

    "Complete Power Outage": [
        "Is the outage affecting one house or the entire street?",
        "When did the power supply stop?"
    ],

    "Frequent Power Cuts": [
        "How frequently does the power supply fail?",
        "At what time does this usually happen?"
    ],

    "Low Voltage": [
        "Which electrical appliances are affected?",
        "When do you experience low voltage?"
    ],

    "Voltage Fluctuation": [
        "How often does the voltage fluctuate?",
        "Are any electrical appliances affected?"
    ],

    "Damaged Electric Pole": [
        "Where is the damaged pole located?",
        "Is the pole leaning, broken, or damaged?"
    ],

    "Transformer Failure": [
        "When did the transformer stop working?",
        "Are nearby houses also affected?"
    ],

    "Exposed / Sparking Wires": [
        "Where are the exposed or sparking wires located?",
        "Are sparks or smoke visible?"
    ],

    "Streetlight Failure": [
        "Which streetlight is not working?",
        "Is one light or multiple lights affected?"
    ],

    "Other": [
        "Please explain the problem."
    ]
};


// ==========================================
// UTILITY TYPE CHANGE
// ==========================================

if (utilityTypeSelect && issueTypeSelect) {

    utilityTypeSelect.addEventListener("change", function () {

        issueTypeSelect.innerHTML =
            '<option value="">Select Complaint Type</option>';

        issueTypeSelect.disabled = true;

        if (issueQuestions) {
            issueQuestions.innerHTML = "";
        }

        const warning = document.getElementById(
            "electricitySafetyWarning"
        );

        if (warning) {
            warning.style.display = "none";
        }

        const label = document.getElementById("consumerNumberLabel");
        const input = document.getElementById("consumerNumber");

        if (label && input) {

            if (this.value === "Water") {
                label.textContent =
                    "Water Consumer / CMC Number (Optional)";

                input.placeholder =
                    "Enter Water Consumer Number";

            } else if (this.value === "Electricity") {
                label.textContent =
                    "EB Consumer / Service Connection Number (Optional)";

                input.placeholder =
                    "Enter EB Consumer Number";

            } else {
                label.textContent = "Consumer Number (Optional)";
                input.placeholder = "Enter consumer number if available";
            }
        }

        const issues = complaintIssueTypes[this.value];

        if (!issues) return;

        issues.forEach(issue => {

            const option = document.createElement("option");

            option.value = issue;
            option.textContent = issue;

            issueTypeSelect.appendChild(option);
        });

        issueTypeSelect.disabled = false;
    });
}


// ==========================================
// ISSUE TYPE CHANGE
// ==========================================

if (issueTypeSelect && issueQuestions) {

    issueTypeSelect.addEventListener("change", function () {

        issueQuestions.innerHTML = "";

        const warning = document.getElementById(
            "electricitySafetyWarning"
        );

        if (warning) {
            warning.style.display =
                this.value === "Exposed / Sparking Wires"
                    ? "block"
                    : "none";
        }

        const questions = issueQuestionFields[this.value];

        if (!questions) return;

        const heading = document.createElement("h4");

        heading.textContent = "Additional Information";

        issueQuestions.appendChild(heading);

        questions.forEach((question, index) => {

            const group = document.createElement("div");

            group.className = "form-group";

            const label = document.createElement("label");

            label.textContent = question;

            const textarea = document.createElement("textarea");

            textarea.name = `issueQuestion${index + 1}`;
            textarea.rows = 2;
            textarea.placeholder = "Enter your answer";

            group.appendChild(label);
            group.appendChild(textarea);

            issueQuestions.appendChild(group);
        });
    });
}


// ==========================================
// SUBMIT COMPLAINT
// ==========================================

if (complaintForm) {

    complaintForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const submitButton = document.getElementById(
            "submitComplaintBtn"
        );

        const message = document.getElementById(
            "complaintFormMessage"
        );

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Submitting...";
        }

        if (message) {
            message.textContent = "";
            message.style.color = "#dc2626";
        }

        try {

            const getValue = id => {

                const element = document.getElementById(id);

                return element ? element.value.trim() : "";
            };


            // Read all form values

            const contactName = getValue("contactName");

            const contactMobile = getValue("contactMobile");

            const utilityType = getValue("utilityType");

            const issueType = getValue("issueType");

            const complaintScope = getValue("complaintScope");

            const consumerNumber = getValue("consumerNumber");

            // IMPORTANT: Correct District ID
            const district = getValue("complaintDistrict");

            const pinCode = getValue("pinCode");

            const doorNumber = getValue("doorNumber");

            const streetName = getValue("streetName");

            const landmark = getValue("landmark");

            const zoneOrDepot = getValue("zoneOrDepot");

            const problemSince = getValue("problemSince");

            const severity = getValue("severity");

            const affectedHouseholds = getValue("affectedHouseholds");

            const description = getValue("description");


            // Validate mobile and PIN

            const cleanMobile = contactMobile.replace(/\s/g, "");

            const cleanPinCode = pinCode.replace(/\s/g, "");

            if (!contactName) {
                throw new Error("Please enter your full name.");
            }

            if (!/^[6-9][0-9]{9}$/.test(cleanMobile)) {
                throw new Error("Please enter a valid 10-digit mobile number.");
            }

            if (!utilityType) {
                throw new Error("Please select Water or Electricity.");
            }

            if (!issueType) {
                throw new Error("Please select the complaint type.");
            }

            if (!complaintScope) {
                throw new Error("Please select who is affected.");
            }

            if (!district) {
                throw new Error("Please select your district.");
            }

            if (!/^[1-9][0-9]{5}$/.test(cleanPinCode)) {
                throw new Error("Please enter a valid 6-digit PIN code.");
            }

            if (!streetName) {
                throw new Error("Please enter your street name.");
            }

            if (!problemSince) {
                throw new Error("Please select when the problem started.");
            }

            if (!severity) {
                throw new Error("Please select the severity.");
            }

            if (!description) {
                throw new Error("Please describe the problem.");
            }


            // Validate evidence file

            const evidenceInput = document.getElementById("evidence");

            if (evidenceInput && evidenceInput.files.length > 0) {

                const file = evidenceInput.files[0];

                if (file.size > 10 * 1024 * 1024) {
                    throw new Error("File size must not exceed 10 MB.");
                }

                const allowedTypes = [
                    "image/jpeg",
                    "image/png",
                    "image/webp",
                    "video/mp4",
                    "video/webm"
                ];

                if (!allowedTypes.includes(file.type)) {
                    throw new Error("Please upload a valid image or video file.");
                }
            }


            // Collect dynamic answers

            const dynamicAnswers = [];

            if (issueQuestions) {

                issueQuestions.querySelectorAll("textarea").forEach(field => {

                    const label = field.parentElement.querySelector("label");

                    if (field.value.trim()) {

                        dynamicAnswers.push(
                            `${label ? label.textContent : field.name}: ${field.value.trim()}`
                        );
                    }
                });
            }


            // Prepare multipart form data

            const formData = new FormData();

            formData.append("contactName", contactName);

            formData.append("contactMobile", cleanMobile);

            formData.append("utilityType", utilityType);

            formData.append("issueType", issueType);

            formData.append("complaintScope", complaintScope);

            formData.append("consumerNumber", consumerNumber);

            formData.append("district", district);

            formData.append("pinCode", cleanPinCode);

            formData.append("doorNumber", doorNumber);

            formData.append("streetName", streetName);

            formData.append("landmark", landmark);

            formData.append("zoneOrDepot", zoneOrDepot);

            formData.append("problemSince", problemSince);

            formData.append("severity", severity);

            if (affectedHouseholds) {
                formData.append("affectedHouseholds", affectedHouseholds);
            }

            formData.append("description", description);

            formData.append("issueDetails", dynamicAnswers.join("\n"));

            if (evidenceInput && evidenceInput.files.length > 0) {
                formData.append("evidence", evidenceInput.files[0]);
            }


            // Send complaint to backend

            const response = await fetch(`${API}/outages`, {

                method: "POST",

                credentials: "include",

                body: formData
            });

            const result = await response.json().catch(() => ({}));

            if (!response.ok) {

                throw new Error(
                    result.message ||
                    result.error ||
                    "Unable to submit complaint. Please try again."
                );
            }


            // Success

            alert(
                "Complaint submitted successfully!\n\n" +
                "Complaint ID: " +
                (result.complaintCode || result.id || "Generated") +
                "\nStatus: Pending"
            );

            complaintForm.reset();

            issueTypeSelect.innerHTML =
                '<option value="">Select Complaint Type</option>';

            issueTypeSelect.disabled = true;

            if (issueQuestions) {
                issueQuestions.innerHTML = "";
            }

            const warning = document.getElementById(
                "electricitySafetyWarning"
            );

            if (warning) {
                warning.style.display = "none";
            }

            await loadComplaintUserDetails();

            await loadOutages();

            await loadDashboard();

            await loadCharts();

        } catch (error) {

            console.error("Complaint submission error:", error);

            if (message) {
                message.textContent = error.message;
            } else {
                alert(error.message);
            }

        } finally {

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Submit Complaint";
            }
        }
    });
}


// ==========================================
// INITIALIZE COMPLAINT FORM
// ==========================================

loadComplaintUserDetails();


// ==========================================
// 10. OUTAGE REPORTS
// ==========================================

async function loadOutages() {

    try {

        const response = await fetch(`${API}/outages`, {
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Unable to load outage reports");
        }

        const outages = await response.json();

        const tableBody = document.getElementById("outageTableBody");
        const recentBody = document.getElementById("recentOutageTableBody");

        if (tableBody) {
            tableBody.innerHTML = "";
        }

        if (recentBody) {
            recentBody.innerHTML = "";
        }

        const filter = document.getElementById("outageFilter");
        const filterValue = filter ? filter.value : "All";

        const filteredOutages = outages.filter(outage =>
            filterValue === "All" || outage.status === filterValue
        );

        filteredOutages.forEach(outage => {

            const areaName = outage.area?.areaName || "Unknown";

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${outage.complaintCode || outage.id}</td>
                <td>${areaName}</td>
                <td>${outage.utilityType || ""}</td>
                <td>${outage.description || ""}</td>
                <td>${outage.status || "Pending"}</td>
                <td>
                    <button onclick="updateOutageStatus(${outage.id})">
                        Update Status
                    </button>
                </td>
            `;

            if (tableBody) {
                tableBody.appendChild(row);
            }
        });

        outages.slice(0, 5).forEach(outage => {

            if (!recentBody) return;

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${outage.complaintCode || outage.id}</td>
                <td>${outage.area?.areaName || "Unknown"}</td>
                <td>${outage.utilityType || ""}</td>
                <td>${outage.description || ""}</td>
                <td>${outage.status || "Pending"}</td>
            `;

            recentBody.appendChild(row);
        });

    } catch (error) {

        console.error("Outage loading error:", error);
    }
}


// Update outage status

async function updateOutageStatus(id) {

    const status = prompt(
        "Enter status: Pending, Assigned, In Progress, Resolved"
    );

    if (!status) return;

    const allowedStatuses = [
        "Pending",
        "Assigned",
        "In Progress",
        "Resolved"
    ];

    if (!allowedStatuses.includes(status)) {
        alert("Invalid status");
        return;
    }

    try {

        const response = await fetch(`${API}/outages/${id}/status`, {
            method: "PUT",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ status })
        });

        if (!response.ok) {
            throw new Error("Unable to update outage status");
        }

        alert("Outage status updated successfully");

        await loadOutages();
        await loadDashboard();

    } catch (error) {

        console.error("Status update error:", error);
        alert(error.message);
    }
}


// ==========================================
// 11. MAINTENANCE MANAGEMENT
// ==========================================

async function loadMaintenance() {

    try {

        const response = await fetch(`${API}/maintenance`, {
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Unable to load maintenance records");
        }

        const maintenanceList = await response.json();

        const tableBody =
            document.getElementById("maintenanceTableBody");

        if (!tableBody) return;

        tableBody.innerHTML = "";

        if (maintenanceList.length === 0) {

            tableBody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align:center;">
                        No maintenance records found
                    </td>
                </tr>
            `;

            return;
        }

        maintenanceList.forEach(item => {

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${item.id}</td>
                <td>${item.area?.areaName || "Unknown"}</td>
                <td>${item.utilityType || ""}</td>
                <td>${item.description || ""}</td>
                <td>${item.startTime || ""}</td>
                <td>${item.endTime || ""}</td>
                <td>${item.status || ""}</td>
                <td>
                    <button onclick="deleteMaintenance(${item.id})">
                        Delete
                    </button>
                </td>
            `;

            tableBody.appendChild(row);
        });

    } catch (error) {

        console.error("Maintenance loading error:", error);
    }
}


// Add maintenance

const addMaintenanceBtn =
    document.getElementById("addMaintenanceBtn");

if (addMaintenanceBtn) {

    addMaintenanceBtn.addEventListener("click", async () => {

        const areaId =
            document.getElementById("maintenanceArea").value;

        const utilityType =
            document.getElementById("maintenanceUtility").value;

        const description =
            document.getElementById("maintenanceDescription").value.trim();

        const startTime =
            document.getElementById("maintenanceStart").value;

        const endTime =
            document.getElementById("maintenanceEnd").value;

        if (!areaId || !utilityType || !description || !startTime || !endTime) {
            alert("Please complete all maintenance fields");
            return;
        }

        const maintenanceData = {
            area: { id: Number(areaId) },
            utilityType,
            description,
            startTime,
            endTime,
            status: "Scheduled"
        };

        try {

            const response = await fetch(`${API}/maintenance`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(maintenanceData)
            });

            if (!response.ok) {
                throw new Error("Unable to schedule maintenance");
            }

            alert("Maintenance scheduled successfully");

            document.getElementById("maintenanceDescription").value = "";
            document.getElementById("maintenanceStart").value = "";
            document.getElementById("maintenanceEnd").value = "";

            await loadMaintenance();
            await loadDashboard();

        } catch (error) {

            console.error("Add maintenance error:", error);
            alert(error.message);
        }
    });
}


// Delete maintenance

async function deleteMaintenance(id) {

    if (!confirm("Are you sure you want to delete this maintenance record?")) {
        return;
    }

    try {

        const response = await fetch(`${API}/maintenance/${id}`, {
            method: "DELETE",
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Unable to delete maintenance");
        }

        alert("Maintenance deleted successfully");

        await loadMaintenance();
        await loadDashboard();

    } catch (error) {

        console.error("Delete maintenance error:", error);
        alert(error.message);
    }
}


// ==========================================
// 12. MAP INTEGRATION
// ==========================================

let map;
let mapMarkers = [];

async function loadAreasOnMap() {

    try {

        const response = await fetch(`${API}/areas`, {
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Unable to load map areas");
        }

        const areas = await response.json();

        const mapElement = document.getElementById("map");

        if (!mapElement) return;

        if (!map) {

            map = L.map("map").setView([13.0827, 80.2707], 11);

            L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                attribution: "&copy; OpenStreetMap contributors"
            }).addTo(map);
        }

        mapMarkers.forEach(marker => map.removeLayer(marker));

        mapMarkers = [];

        areas.forEach(area => {

            if (area.latitude == null || area.longitude == null) {
                return;
            }

            const marker = L.marker([
                Number(area.latitude),
                Number(area.longitude)
            ]).addTo(map);

            marker.bindPopup(`
                <strong>${area.areaName || ""}</strong><br>
                ${area.district || ""}<br>
                ${area.address || ""}
            `);

            mapMarkers.push(marker);
        });

        setTimeout(() => map.invalidateSize(), 200);

    } catch (error) {

        console.error("Map loading error:", error);
    }
}


// ==========================================
// 13. CHARTS
// ==========================================

let utilityChartInstance = null;
let statusChartInstance = null;

async function loadCharts() {

    try {

        const response = await fetch(`${API}/outages`, {
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Unable to load chart data");
        }

        const outages = await response.json();

        const utilityCounts = {
            Water: 0,
            Electricity: 0
        };

        const statusCounts = {
            Pending: 0,
            Assigned: 0,
            "In Progress": 0,
            Resolved: 0
        };

        outages.forEach(outage => {

            if (utilityCounts[outage.utilityType] !== undefined) {
                utilityCounts[outage.utilityType]++;
            }

            if (statusCounts[outage.status] !== undefined) {
                statusCounts[outage.status]++;
            }
        });

        const utilityCanvas =
            document.getElementById("utilityChart");

        if (utilityCanvas) {

            if (utilityChartInstance) {
                utilityChartInstance.destroy();
            }

            utilityChartInstance = new Chart(utilityCanvas, {
                type: "doughnut",

                data: {
                    labels: ["Water", "Electricity"],

                    datasets: [{
                        data: [
                            utilityCounts.Water,
                            utilityCounts.Electricity
                        ]
                    }]
                },

                options: {
                    responsive: true,
                    maintainAspectRatio: true
                }
            });
        }

        const statusCanvas =
            document.getElementById("statusChart");

        if (statusCanvas) {

            if (statusChartInstance) {
                statusChartInstance.destroy();
            }

            statusChartInstance = new Chart(statusCanvas, {
                type: "bar",

                data: {
                    labels: [
                        "Pending",
                        "Assigned",
                        "In Progress",
                        "Resolved"
                    ],

                    datasets: [{
                        label: "Complaints",

                        data: [
                            statusCounts.Pending,
                            statusCounts.Assigned,
                            statusCounts["In Progress"],
                            statusCounts.Resolved
                        ]
                    }]
                },

                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                precision: 0
                            }
                        }
                    }
                }
            });
        }

    } catch (error) {

        console.error("Chart loading error:", error);
    }
}


// ==========================================
// 14. SIDEBAR PAGE NAVIGATION
// ==========================================

document.querySelectorAll(".sidebar nav a").forEach(link => {

    link.addEventListener("click", event => {

        event.preventDefault();

        const targetId = link.getAttribute("href").substring(1);

        document.querySelectorAll(".page").forEach(page => {
            page.classList.remove("active");
        });

        document.querySelectorAll(".sidebar nav a").forEach(navLink => {
            navLink.classList.remove("active");
        });

        const targetPage = document.getElementById(targetId);

        if (targetPage) {
            targetPage.classList.add("active");
        }

        link.classList.add("active");

        if (targetId === "mapPage") {
            loadAreasOnMap();
        }

        if (targetId === "dashboardPage") {
            loadDashboard();
            loadCharts();
        }

        if (targetId === "outageReportsPage") {
            loadOutages();
        }

        if (targetId === "maintenancePage") {
            loadMaintenance();
        }

        if (targetId === "reportOutagePage") {
            loadComplaintUserDetails();
            loadOutageAreas();
        }

        if (targetId === "areasPage") {
            loadAreas();
        }
    });
});


// ==========================================
// 15. AREA SEARCH
// ==========================================

const areaSearchInput = document.getElementById("areaSearch");

if (areaSearchInput) {

    areaSearchInput.addEventListener("input", () => {
        loadAreas();
    });
}


// ==========================================
// 16. OUTAGE FILTER
// ==========================================

const outageFilter = document.getElementById("outageFilter");

if (outageFilter) {

    outageFilter.addEventListener("change", () => {
        loadOutages();
    });
}


// ==========================================
// 17. INITIAL PAGE LOAD
// ==========================================


// ==========================================
// 17. INITIAL PAGE LOAD + AUTO REFRESH
// ==========================================


document.addEventListener("DOMContentLoaded", async () => {

    // Wait until login role is verified
    const authResponse = await fetch(`${API}/auth/me`, {
        credentials: "include"
    });

    if (!authResponse.ok) {
        return;
    }

    const user = await authResponse.json();
    const userRole = String(user.role || "").toUpperCase();

    document.body.dataset.role = userRole;

    await loadDashboard();
    await loadAreas();
    await loadOutageAreas();
    await loadMaintenanceAreas();
    await loadComplaintUserDetails();
    await loadOutages();
    await loadMaintenance();
    await loadCharts();

    // Auto refresh Admin Dashboard every 5 seconds
    setInterval(async () => {

        if (
            document.body.dataset.role === "ADMIN" &&
            document.getElementById("dashboardPage")
                ?.classList.contains("active")
        ) {
            await loadDashboard();
            await loadCharts();
        }

    }, 5000);

});
