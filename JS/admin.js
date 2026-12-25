
// ============================================
// A&R EVENTS - ADMIN CONFIGURATION
// ============================================

const API_BASE_URL = "http://localhost:5000/api";

// ============================================
// ADMINISTRATOR LOGIN
// ============================================

const adminLoginForm = document.getElementById("adminLoginForm");

if (adminLoginForm) {
    adminLoginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        const loginMessage = document.getElementById("loginMessage");
        const loginButton = document.getElementById("loginButton");

        loginMessage.textContent = "";
        loginButton.disabled = true;
        loginButton.textContent = "Signing in...";

        try {
            const response = await fetch(
                `${API_BASE_URL}/admin/auth/login`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ email, password })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to log in.");
            }

            localStorage.setItem("adminToken", data.token);
            localStorage.setItem(
                "adminDetails",
                JSON.stringify(data.admin)
            );

            window.location.href = "admin.html";

        } catch (error) {
            loginMessage.textContent = error.message;
            loginMessage.style.color = "#C0392B";

            loginButton.disabled = false;
            loginButton.textContent = "Sign In";
        }
    });
}

// ============================================
// DASHBOARD AUTHENTICATION
// ============================================

const logoutButton = document.getElementById("logoutBtn");

if (logoutButton) {

    async function protectAdminDashboard() {
        const token = localStorage.getItem("adminToken");

        if (!token) {
            window.location.href = "admin-login.html";
            return;
        }

        try {
            const response = await fetch(
                `${API_BASE_URL}/admin/test`,
                {
                    method: "GET",
                    headers: {
                        "Authorization": `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error("Invalid administrator session.");
            }

            const adminName = document.getElementById("adminName");
            const adminInitials = document.getElementById("adminInitials");

            if (adminName) {
                adminName.textContent = data.admin.name;
            }

            if (adminInitials) {
                adminInitials.textContent = data.admin.name
                    .split(" ")
                    .map(word => word[0])
                    .join("")
                    .substring(0, 2)
                    .toUpperCase();
            }

        } catch (error) {
            localStorage.removeItem("adminToken");
            localStorage.removeItem("adminDetails");

            window.location.href = "admin-login.html";
        }
    }

    protectAdminDashboard();

    logoutButton.addEventListener("click", () => {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminDetails");

        window.location.href = "admin-login.html";
    });
}

// ============================================
// SHARED VARIABLES
// ============================================

let allQuotations = [];
let currentQuotationId = null;
let allActivities = [];
let allCustomers = [];
let allFollowUpActivities = [];

const quotationTableBody =
    document.getElementById("quotationTableBody");

const quotationSearch =
    document.getElementById("quotationSearch");

const statusFilter =
    document.getElementById("statusFilter");

const quotationDialog =
    document.getElementById("quotationDetailsDialog");

const closeQuotationModal =
    document.getElementById("closeQuotationModal");

const updateStatusButton =
    document.getElementById("updateQuotationStatusBtn");

const newQuotationStatus =
    document.getElementById("newQuotationStatus");

const quotationAdminNote =
    document.getElementById("quotationAdminNote");

const statusUpdateMessage =
    document.getElementById("statusUpdateMessage");

const activityTableBody =
    document.getElementById("activityTableBody");

const customersTableBody =
    document.getElementById("customersTableBody");

const customerSearch =
    document.getElementById("customerSearch");

const followUpActivityTableBody =
    document.getElementById("followUpActivityTableBody");

// CUSTOMER PROFILE ELEMENTS

const customerProfileDialog =
    document.getElementById("customerProfileDialog");

const closeCustomerProfile =
    document.getElementById("closeCustomerProfile");

const profileCustomerName =
    document.getElementById("profileCustomerName");

const profileCustomerEmail =
    document.getElementById("profileCustomerEmail");

const profileCustomerPhone =
    document.getElementById("profileCustomerPhone");

const profileCustomerDate =
    document.getElementById("profileCustomerDate");

const profileTotalQuotations =
    document.getElementById("profileTotalQuotations");

const customerQuotationHistory =
    document.getElementById("customerQuotationHistory");

// CUSTOMER STATISTICS ELEMENTS

const totalCustomersStat =
    document.getElementById("totalCustomersStat");

const newCustomersStat =
    document.getElementById("newCustomersStat");

const customerTotalQuotationsStat =
    document.getElementById("customerTotalQuotationsStat");

const topCustomersTableBody =
    document.getElementById("topCustomersTableBody");

// ============================================
// CUSTOMER ANALYTICS CHARTS
// ============================================

let customerRegistrationChart = null;
let quotationSubmissionChart = null;

// ============================================
// QUOTATION ANALYTICS
// ============================================

let quotationStatusChart = null;
let monthlyQuotationChart = null;

const analyticsTotalQuotations =
    document.getElementById("analyticsTotalQuotations");

const analyticsAccepted =
    document.getElementById("analyticsAccepted");

const analyticsAcceptanceRate =
    document.getElementById("analyticsAcceptanceRate");

const analyticsEstimatedValue =
    document.getElementById("analyticsEstimatedValue");

// ============================================
// SAFE HTML DISPLAY
// ============================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// ============================================
// DISPLAY QUOTATION DETAILS
// ============================================

function setQuotationDetail(elementId, value) {
    const element = document.getElementById(elementId);

    if (element) {
        element.textContent =
            value !== null && value !== undefined && value !== ""
                ? value
                : "Not provided";
    }
}

// ============================================
// DASHBOARD STATISTICS
// ============================================

async function loadDashboardStatistics() {

    const totalElement =
        document.getElementById("totalQuotations");

    if (!totalElement) return;

    const token = localStorage.getItem("adminToken");

    try {
        const response = await fetch(
            `${API_BASE_URL}/admin/quotations`,
            {
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load statistics.");
        }

        const quotations = data.quotations || [];

        document.getElementById("totalQuotations").textContent =
            quotations.length;

        document.getElementById("pendingQuotations").textContent =
            quotations.filter(q => q.status === "Pending").length;

        document.getElementById("reviewQuotations").textContent =
            quotations.filter(q => q.status === "Under Review").length;

        document.getElementById("acceptedQuotations").textContent =
            quotations.filter(q => q.status === "Accepted").length;

    } catch (error) {
        console.error("Dashboard statistics error:", error);
    }
}

// ============================================
// DISPLAY QUOTATIONS
// ============================================

function displayQuotations(quotations) {

    if (!quotationTableBody) return;

    if (quotations.length === 0) {
        quotationTableBody.innerHTML = `
            <tr>
                <td colspan="7">No matching quotations found.</td>
            </tr>
        `;
        return;
    }

    quotationTableBody.innerHTML = quotations.map(quotation => {

        const eventDate = quotation.event_date
            ? new Date(quotation.event_date).toLocaleDateString("en-ZA")
            : "Not specified";

        return `
            <tr>
                <td>${escapeHTML(quotation.quotation_reference || "Pending")}</td>
                <td>${escapeHTML(quotation.full_name)}</td>
                <td>${escapeHTML(quotation.event_type)}</td>
                <td>${escapeHTML(eventDate)}</td>
                <td>${escapeHTML(quotation.guest_count)}</td>
                <td>${escapeHTML(quotation.status)}</td>
                <td>
                    <button
                        type="button"
                        class="view-quotation-btn"
                        data-id="${escapeHTML(quotation.quotation_id)}">
                        View Details
                    </button>
                </td>
            </tr>
        `;

    }).join("");
}

// ============================================
// SEARCH AND FILTER QUOTATIONS
// ============================================

function filterQuotations() {

    const searchTerm = quotationSearch
        ? quotationSearch.value.trim().toLowerCase()
        : "";

    const selectedStatus = statusFilter
        ? statusFilter.value
        : "";

    const filteredQuotations = allQuotations.filter(quotation => {

        const matchesSearch =
            String(quotation.full_name || "").toLowerCase().includes(searchTerm) ||
            String(quotation.email || "").toLowerCase().includes(searchTerm) ||
            String(quotation.quotation_reference || "").toLowerCase().includes(searchTerm);

        const matchesStatus =
            !selectedStatus || quotation.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    displayQuotations(filteredQuotations);
}

// ============================================
// LOAD QUOTATIONS
// ============================================

async function loadQuotations() {

    if (!quotationTableBody) return;

    const token = localStorage.getItem("adminToken");

    try {
        const response = await fetch(
            `${API_BASE_URL}/admin/quotations`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load quotations.");
        }

        allQuotations = data.quotations || [];

        filterQuotations();

    } catch (error) {
        console.error("Quotation loading error:", error);

        quotationTableBody.innerHTML = `
            <tr>
                <td colspan="7">Unable to load quotation requests.</td>
            </tr>
        `;
    }
}

// ============================================
// QUOTATION SEARCH LISTENERS
// ============================================

if (quotationSearch) {
    quotationSearch.addEventListener("input", filterQuotations);
}

if (statusFilter) {
    statusFilter.addEventListener("change", filterQuotations);
}

// ============================================
// OPEN QUOTATION DETAILS
// ============================================

if (quotationTableBody && quotationDialog) {

    quotationTableBody.addEventListener("click", (event) => {

        const button = event.target.closest(".view-quotation-btn");

        if (!button) return;

        const quotationId = Number(button.dataset.id);

        const quotation = allQuotations.find(
            q => Number(q.quotation_id) === quotationId
        );

        if (!quotation) {
            alert("Quotation details could not be found.");
            return;
        }

        currentQuotationId = quotationId;

        // Customer information

        setQuotationDetail("detailCustomerName", quotation.full_name);
        setQuotationDetail("detailCustomerEmail", quotation.email);
        setQuotationDetail("detailCustomerPhone", quotation.phone);
        setQuotationDetail("detailPreferredContact", quotation.preferred_contact);

        // Event information

        setQuotationDetail("detailEventType", quotation.event_type);

        const eventDate = quotation.event_date
            ? new Date(quotation.event_date).toLocaleDateString("en-ZA")
            : "Not provided";

        setQuotationDetail("detailEventDate", eventDate);
        setQuotationDetail("detailVenue", quotation.event_venue);
        setQuotationDetail("detailLocation", quotation.event_location);
        setQuotationDetail("detailGuests", quotation.guest_count);
        setQuotationDetail("detailEventTime", quotation.event_time);

        // Requested services

        setQuotationDetail("detailServices", quotation.selected_services);

        // Additional requirements

        setQuotationDetail("detailBudget", quotation.budget_range);
        setQuotationDetail("detailTheme", quotation.theme);
        setQuotationDetail("detailRequirements", quotation.additional_requirements);

        // Quotation information

        setQuotationDetail("detailReference", quotation.quotation_reference);
        setQuotationDetail("detailStatus", quotation.status);

        const amount = quotation.estimated_amount !== null &&
            quotation.estimated_amount !== undefined
            ? `R ${Number(quotation.estimated_amount).toLocaleString("en-ZA", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            })}`
            : "Not yet estimated";

        setQuotationDetail("detailAmount", amount);
        setQuotationDetail("detailAdminNotes", quotation.admin_notes);

        // Reset update controls

        if (newQuotationStatus) {
            newQuotationStatus.value = "";
        }

        if (quotationAdminNote) {
            quotationAdminNote.value = "";
        }

        if (statusUpdateMessage) {
            statusUpdateMessage.textContent = "";
        }

        if (updateStatusButton) {
            updateStatusButton.disabled = false;
            updateStatusButton.textContent = "Update Status";
        }

        quotationDialog.showModal();
    });
}

// ============================================
// CLOSE QUOTATION MODAL
// ============================================

if (closeQuotationModal && quotationDialog) {

    closeQuotationModal.addEventListener("click", () => {
        quotationDialog.close();
    });
}

if (quotationDialog) {

    quotationDialog.addEventListener("click", (event) => {

        if (event.target === quotationDialog) {
            quotationDialog.close();
        }
    });
}

// ============================================
// UPDATE QUOTATION STATUS
// ============================================

if (updateStatusButton) {

    updateStatusButton.addEventListener("click", async () => {

        const newStatus = newQuotationStatus?.value;
        const adminNote = quotationAdminNote?.value.trim() || "";
        const token = localStorage.getItem("adminToken");

        if (statusUpdateMessage) {
            statusUpdateMessage.textContent = "";
            statusUpdateMessage.style.color = "#C0392B";
        }

        if (!currentQuotationId) {
            if (statusUpdateMessage) {
                statusUpdateMessage.textContent = "Please select a quotation first.";
            }
            return;
        }

        if (!newStatus) {
            if (statusUpdateMessage) {
                statusUpdateMessage.textContent = "Please select a new status.";
            }

            newQuotationStatus.focus();
            return;
        }

        if (!token) {
            if (statusUpdateMessage) {
                statusUpdateMessage.textContent =
                    "Your session has expired. Please log in again.";
            }
            return;
        }

        updateStatusButton.disabled = true;
        updateStatusButton.textContent = "Updating...";

        try {
            const response = await fetch(
                `${API_BASE_URL}/admin/quotations/${currentQuotationId}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        status: newStatus,
                        changeNote: adminNote
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to update quotation.");
            }

            const updatedQuotation = allQuotations.find(
                q => Number(q.quotation_id) === currentQuotationId
            );

            if (updatedQuotation) {
                updatedQuotation.status = newStatus;

                if (adminNote) {
                    updatedQuotation.admin_notes = adminNote;
                }
            }

            setQuotationDetail("detailStatus", newStatus);

            setQuotationDetail(
                "detailAdminNotes",
                updatedQuotation?.admin_notes
            );

            // Refresh dashboard data

            filterQuotations();

            await loadDashboardStatistics();
            await loadActivityHistory();
            await loadQuotationAnalytics();

            statusUpdateMessage.textContent =
                data.message || "Quotation status updated successfully!";

            statusUpdateMessage.style.color = "#27864A";

            newQuotationStatus.value = "";
            quotationAdminNote.value = "";

        } catch (error) {
            console.error("Status update error:", error);

            statusUpdateMessage.textContent = error.message;
            statusUpdateMessage.style.color = "#C0392B";

        } finally {
            updateStatusButton.disabled = false;
            updateStatusButton.textContent = "Update Status";
        }
    });
}

// ============================================
// ACTIVITY HISTORY
// ============================================


// ============================================
// LOAD QUOTATION ACTIVITY HISTORY
// ============================================

async function loadActivityHistory() {

    if (!activityTableBody) return;

    const token = localStorage.getItem("adminToken");

    try {
        const response = await fetch(
            `${API_BASE_URL}/admin/quotations/activity`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Unable to load activity history."
            );
        }

        allActivities = data.activities || [];

        displayActivityHistory();

    } catch (error) {
        console.error("Activity history error:", error);

        activityTableBody.innerHTML = `
            <tr>
                <td colspan="7">
                    Unable to load activity history.
                </td>
            </tr>
        `;
    }
}

// ============================================
// LOAD FOLLOW-UP ACTIVITY HISTORY
// ============================================

async function loadFollowUpActivityHistory() {

    if (!followUpActivityTableBody) return;

    const token = localStorage.getItem("adminToken");

    try {
        const response = await fetch(
            `${API_BASE_URL}/admin/follow-up-activity`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Unable to load follow-up activity history."
            );
        }

        allFollowUpActivities = data.activities || [];

        displayFollowUpActivityHistory();

    } catch (error) {
        console.error("Follow-up activity history error:", error);

        followUpActivityTableBody.innerHTML = `
            <tr>
                <td colspan="7">
                    Unable to load follow-up activity history.
                </td>
            </tr>
        `;
    }
}

// ============================================
// DISPLAY ACTIVITY HISTORY
// ============================================

function displayActivityHistory() {

    if (!activityTableBody) return;

    if (allActivities.length === 0) {
        activityTableBody.innerHTML = `
            <tr>
                <td colspan="7">No activity recorded yet.</td>
            </tr>
        `;
        return;
    }

    activityTableBody.innerHTML = allActivities.map(activity => {

        const previousStatus =
            activity.previous_status || "Initial Submission";

        const date = activity.changed_at
            ? new Date(activity.changed_at).toLocaleString("en-ZA")
            : "Not available";

        return `
            <tr>
                <td>${escapeHTML(activity.quotation_reference || "N/A")}</td>
                <td>${escapeHTML(activity.customer_name || "N/A")}</td>
                <td>${escapeHTML(previousStatus)}</td>
                <td>${escapeHTML(activity.new_status)}</td>
                <td>${escapeHTML(activity.change_note || "No note")}</td>
                <td>${escapeHTML(activity.admin_name || "N/A")}</td>
                <td>${escapeHTML(date)}</td>
            </tr>
        `;

    }).join("");
}

function formatFollowUpActivityValue(value) {

    if (!value) return "N/A";

    try {
        const parsed = JSON.parse(value);

        if (typeof parsed === "object" && parsed !== null) {

            return Object.entries(parsed)
                .map(([key, val]) => {

                    const label = key
                        .replace(/_/g, " ")
                        .replace(/\b\w/g, char => char.toUpperCase());

                    let formattedValue = val;

                    if (key === "follow_up_date" && val) {
                        formattedValue = new Date(val).toLocaleString("en-ZA");
                    }

                    return `${label}: ${formattedValue ?? "N/A"}`;

                })
                .join(" | ");
        }

    } catch (error) {
        // Value is ordinary text, not JSON.
    }

    if (value.includes("T") || value.includes(":")) {
        const date = new Date(value);

        if (!isNaN(date.getTime())) {
            return date.toLocaleString("en-ZA");
        }
    }

    return String(value);
}

function displayFollowUpActivityHistory() {

    if (!followUpActivityTableBody) return;

    if (allFollowUpActivities.length === 0) {
        followUpActivityTableBody.innerHTML = `
            <tr>
                <td colspan="7">No follow-up activity recorded yet.</td>
            </tr>
        `;
        return;
    }
    console.log("Follow-up activity data:", allFollowUpActivities);

    followUpActivityTableBody.innerHTML =
        allFollowUpActivities.map(activity => {
            const date = activity.created_at
                ? new Date(activity.created_at).toLocaleString("en-ZA")
                : "Not available";

            let actionLabel = activity.action_type || "Activity";

            if (activity.action_type === "Deleted") {
                actionLabel = "Follow-up Deleted";
            } else if (activity.action_type === "Created") {
                actionLabel = "Follow-up Created";
            } else if (activity.action_type === "Status Updated") {
                actionLabel = "Status Updated";
            } else if (activity.action_type === "Rescheduled") {
                actionLabel = "Follow-up Rescheduled";
            } else if (activity.action_type === "Note Updated") {
                actionLabel = "Note Updated";
            }

            return `
                <tr>
                    <td>${escapeHTML(activity.quotation_reference || "Unavailable")}</td>
                    <td>${escapeHTML(activity.customer_name || "Unavailable")}</td>
                    <td>${escapeHTML(actionLabel)}</td>
                    <td>${escapeHTML(formatFollowUpActivityValue(activity.old_value))}</td>
                    <td>${escapeHTML(formatFollowUpActivityValue(activity.new_value))}</td>
                    <td>${escapeHTML(activity.admin_name || "N/A")}</td>
                    <td>${escapeHTML(date)}</td>
                </tr>
            `;

        }).join("");
}

// ============================================
// CUSTOMER MANAGEMENT
// ============================================

// LOAD CUSTOMERS

async function loadCustomers() {

    if (!customersTableBody) return;

    const token = localStorage.getItem("adminToken");

    if (!token) {
        customersTableBody.innerHTML = `
            <tr>
                <td colspan="6">Please log in to view customers.</td>
            </tr>
        `;
        return;
    }

    try {

        const response = await fetch(
            `${API_BASE_URL}/admin/quotations/customers`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load customers.");
        }

        allCustomers = data.customers || [];

        displayCustomers(allCustomers);

    } catch (error) {

        console.error("Customer loading error:", error);

        customersTableBody.innerHTML = `
            <tr>
                <td colspan="6">Unable to load customers. Please try again.</td>
            </tr>
        `;
    }
}

// DISPLAY CUSTOMERS

function displayCustomers(customers) {

    if (!customersTableBody) return;

    if (!customers || customers.length === 0) {

        customersTableBody.innerHTML = `
            <tr>
                <td colspan="6">No customers found.</td>
            </tr>
        `;

        return;
    }

    customersTableBody.innerHTML = customers.map(customer => {

        const registrationDate = customer.created_at
            ? new Date(customer.created_at).toLocaleDateString("en-ZA")
            : "Not available";

        return `
            <tr>
                <td>${escapeHTML(customer.full_name)}</td>
                <td>${escapeHTML(customer.email)}</td>
                <td>${escapeHTML(customer.phone)}</td>
                <td>${Number(customer.total_quotations) || 0}</td>
                <td>${escapeHTML(registrationDate)}</td>

                <td>
                    <button
                        type="button"
                        class="view-customer-btn"
                        data-customer-id="${Number(customer.customer_id)}">
                        View Profile
                    </button>
                </td>
            </tr>
        `;

    }).join("");
}

// ============================================
// LOAD CUSTOMER STATISTICS
// ============================================

async function loadCustomerStats() {

    const token = localStorage.getItem("adminToken");

    if (!token) return;

    try {

        const response = await fetch(
            `${API_BASE_URL}/admin/quotations/customer-stats`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Unable to load customer statistics."
            );
        }

        const stats = data.customer_stats;

        // UPDATE STATISTICS CARDS

        if (totalCustomersStat) {
            totalCustomersStat.textContent = stats.total_customers;
        }

        if (newCustomersStat) {
            newCustomersStat.textContent =
                stats.new_customers_this_month;
        }

        if (customerTotalQuotationsStat) {
            customerTotalQuotationsStat.textContent =
                stats.total_quotations;
        }

        // DISPLAY TOP CUSTOMERS

        if (topCustomersTableBody) {

            const topCustomers = data.top_customers || [];

            if (topCustomers.length === 0) {

                topCustomersTableBody.innerHTML = `
                    <tr>
                        <td colspan="3">
                            No customer quotations available.
                        </td>
                    </tr>
                `;

            } else {

                topCustomersTableBody.innerHTML =
                    topCustomers.map(customer => `

                        <tr>
                            <td>${escapeHTML(customer.full_name)}</td>

                            <td>
                                ${Number(customer.total_quotations) || 0}
                            </td>

                            <td>
                                <button
                                    type="button"
                                    class="view-customer-btn"
                                    data-customer-id="${Number(customer.customer_id)}">
                                    View Profile
                                </button>
                            </td>
                        </tr>

                    `).join("");

            }
        }

    } catch (error) {

        console.error("Customer statistics error:", error);

    }
}

// ============================================
// CUSTOMER ANALYTICS
// ============================================

async function loadCustomerTrends() {

    const token = localStorage.getItem("adminToken");

    if (!token) return;

    const registrationCanvas =
        document.getElementById("customerRegistrationChart");

    const quotationCanvas =
        document.getElementById("quotationSubmissionChart");

    if (!registrationCanvas || !quotationCanvas) return;

    try {

        const response = await fetch(
            `${API_BASE_URL}/admin/quotations/customer-trends`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Unable to load customer trends."
            );
        }

        // GENERATE THE LAST SIX MONTHS

        const months = [];

        const today = new Date();

        for (let i = 5; i >= 0; i--) {

            const date = new Date(
                today.getFullYear(),
                today.getMonth() - i,
                1
            );

            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, "0");

            months.push({
                key: `${year}-${month}`,
                label: date.toLocaleDateString("en-ZA", {
                    month: "short",
                    year: "numeric"
                })
            });

        }

        // CONVERT API DATA INTO LOOKUP MAPS

        const registrations = new Map(
            (data.customer_registrations || []).map(item => [
                item.month,
                Number(item.total)
            ])
        );

        const submissions = new Map(
            (data.quotation_submissions || []).map(item => [
                item.month,
                Number(item.total)
            ])
        );

        // PREPARE CHART DATA

        const labels = months.map(month => month.label);

        const registrationValues = months.map(
            month => registrations.get(month.key) || 0
        );

        const quotationValues = months.map(
            month => submissions.get(month.key) || 0
        );

        // SHARED CHART OPTIONS

        const chartOptions = {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                }
            },

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            }
        };

        // DESTROY EXISTING CHARTS BEFORE RECREATING

        if (customerRegistrationChart) {
            customerRegistrationChart.destroy();
        }

        if (quotationSubmissionChart) {
            quotationSubmissionChart.destroy();
        }

        // CUSTOMER REGISTRATION CHART

        customerRegistrationChart = new Chart(
            registrationCanvas,
            {
                type: "bar",

                data: {
                    labels: labels,

                    datasets: [{
                        label: "New Customers",
                        data: registrationValues,
                        backgroundColor: "#802D48",
                        borderRadius: 6,
                        maxBarThickness: 45
                    }]
                },

                options: chartOptions
            }
        );

        // QUOTATION SUBMISSION CHART

        quotationSubmissionChart = new Chart(
            quotationCanvas,
            {
                type: "line",

                data: {
                    labels: labels,

                    datasets: [{
                        label: "Quotations",
                        data: quotationValues,
                        borderColor: "#EF7C43",
                        backgroundColor: "rgba(239, 124, 67, 0.15)",
                        borderWidth: 3,
                        fill: true,
                        tension: 0.35,
                        pointRadius: 5,
                        pointHoverRadius: 7
                    }]
                },

                options: chartOptions
            }
        );

    } catch (error) {

        console.error("Customer analytics error:", error);

    }
}

// ============================================
// LOAD QUOTATION ANALYTICS
// ============================================

async function loadQuotationAnalytics() {

    const token = localStorage.getItem("adminToken");

    if (!token) return;

    const statusCanvas =
        document.getElementById("quotationStatusChart");

    const monthlyCanvas =
        document.getElementById("monthlyQuotationChart");

    try {

        const response = await fetch(
            `${API_BASE_URL}/admin/quotations/analytics`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok || data.status !== "success") {
            throw new Error(
                data.message || "Unable to load quotation analytics."
            );
        }

        const stats = data.analytics || {};

        // ========================================
        // UPDATE ANALYTICS STATISTICS
        // ========================================

        if (analyticsTotalQuotations) {
            analyticsTotalQuotations.textContent =
                Number(stats.totalQuotations || 0).toLocaleString("en-ZA");
        }

        if (analyticsAccepted) {
            analyticsAccepted.textContent =
                Number(stats.accepted || 0).toLocaleString("en-ZA");
        }

        if (analyticsAcceptanceRate) {
            analyticsAcceptanceRate.textContent =
                `${Number(stats.acceptanceRate || 0).toFixed(1)}%`;
        }

        if (analyticsEstimatedValue) {
            analyticsEstimatedValue.textContent =
                `R ${Number(stats.estimatedValue || 0).toLocaleString("en-ZA", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                })}`;
        }

        // ========================================
        // QUOTATION STATUS DOUGHNUT CHART
        // ========================================

        if (statusCanvas) {

            if (quotationStatusChart) {
                quotationStatusChart.destroy();
            }

            quotationStatusChart = new Chart(
                statusCanvas,
                {
                    type: "doughnut",

                    data: {
                        labels: [
                            "Pending",
                            "Under Review",
                            "Quoted",
                            "Accepted",
                            "Declined",
                            "Cancelled"
                        ],

                        datasets: [{
                            label: "Quotations",

                            data: [
                                Number(stats.pending || 0),
                                Number(stats.underReview || 0),
                                Number(stats.quoted || 0),
                                Number(stats.accepted || 0),
                                Number(stats.declined || 0),
                                Number(stats.cancelled || 0)
                            ],

                            backgroundColor: [
                                "#D7A642",
                                "#EF7C43",
                                "#802D48",
                                "#69B563",
                                "#C0392B",
                                "#737373"
                            ],

                            borderWidth: 2,
                            borderColor: "#FFFFFF"
                        }]
                    },

                    options: {
                        responsive: true,
                        maintainAspectRatio: false,

                        plugins: {
                            legend: {
                                position: "bottom"
                            }
                        }
                    }
                }
            );
        }

        // ========================================
        // PREPARE LAST SIX MONTHS
        // ========================================

        const months = [];

        const today = new Date();

        for (let i = 5; i >= 0; i--) {

            const date = new Date(
                today.getFullYear(),
                today.getMonth() - i,
                1
            );

            const key =
                `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

            months.push({
                key: key,

                label: date.toLocaleDateString("en-ZA", {
                    month: "short",
                    year: "numeric"
                })
            });
        }

        // ========================================
        // MONTHLY SUBMISSIONS DATA
        // ========================================

        const monthlyMap = new Map(
            (data.monthlySubmissions || []).map(item => [
                item.month,
                Number(item.total)
            ])
        );

        const monthlyValues = months.map(
            month => monthlyMap.get(month.key) || 0
        );

        // ========================================
        // MONTHLY QUOTATION SUBMISSIONS CHART
        // ========================================

        if (monthlyCanvas) {

            if (monthlyQuotationChart) {
                monthlyQuotationChart.destroy();
            }

            monthlyQuotationChart = new Chart(
                monthlyCanvas,
                {
                    type: "line",

                    data: {
                        labels: months.map(month => month.label),

                        datasets: [{
                            label: "Quotations Submitted",
                            data: monthlyValues,
                            borderColor: "#802D48",
                            backgroundColor: "rgba(128, 45, 72, 0.12)",
                            borderWidth: 3,
                            fill: true,
                            tension: 0.35,
                            pointRadius: 4,
                            pointHoverRadius: 6
                        }]
                    },

                    options: {
                        responsive: true,
                        maintainAspectRatio: false,

                        plugins: {
                            legend: {
                                display: false
                            }
                        },

                        scales: {
                            y: {
                                beginAtZero: true,

                                ticks: {
                                    precision: 0
                                }
                            }
                        }
                    }
                }
            );
        }

    } catch (error) {

        console.error("Quotation analytics error:", error);

    }
}

// ============================================
// LOAD QUOTATION PERFORMANCE
// ============================================

async function loadQuotationPerformance() {

    const token = localStorage.getItem("adminToken");

    if (!token) return;

    try {

        const response = await fetch(
            `${API_BASE_URL}/admin/quotations/performance`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok || data.status !== "success") {
            throw new Error(
                data.message || "Unable to load quotation performance."
            );
        }

        const performance = data.performance || {};

        // ========================================
        // FORMAT TIME
        // ========================================

        function formatDuration(minutes) {

            if (minutes === null || minutes === undefined) {
                return "N/A";
            }

            minutes = Number(minutes);

            if (!Number.isFinite(minutes) || minutes < 0) {
                return "N/A";
            }

            const days = Math.floor(minutes / 1440);
            const hours = Math.floor((minutes % 1440) / 60);
            const remainingMinutes = minutes % 60;

            if (days > 0) {
                return `${days}d ${hours}h`;
            }

            if (hours > 0) {
                return `${hours}h ${remainingMinutes}m`;
            }

            return `${remainingMinutes}m`;
        }

        // ========================================
        // UPDATE PERFORMANCE CARDS
        // ========================================

        const averageReviewTime =
            document.getElementById("averageReviewTime");

        const averageQuotationTime =
            document.getElementById("averageQuotationTime");

        const awaitingResponse =
            document.getElementById("awaitingResponse");

        const performanceAccepted =
            document.getElementById("performanceAccepted");

        if (averageReviewTime) {
            averageReviewTime.textContent =
                formatDuration(performance.averageReviewMinutes);
        }

        if (averageQuotationTime) {
            averageQuotationTime.textContent =
                formatDuration(performance.averageQuotationMinutes);
        }

        if (awaitingResponse) {
            awaitingResponse.textContent =
                Number(performance.awaitingResponse || 0)
                    .toLocaleString("en-ZA");
        }

        if (performanceAccepted) {
            performanceAccepted.textContent =
                Number(performance.accepted || 0)
                    .toLocaleString("en-ZA");
        }

    } catch (error) {

        console.error("Quotation performance error:", error);

    }
}

// ============================================
// LOAD CUSTOMER PROFILE
// ============================================

async function loadCustomerProfile(customerId) {

    const token = localStorage.getItem("adminToken");

    if (!token) {
        alert("Please log in as an administrator.");
        return;
    }

    if (!customerProfileDialog) return;

    customerProfileDialog.showModal();

    profileCustomerName.textContent = "Loading...";
    profileCustomerEmail.textContent = "Loading...";
    profileCustomerPhone.textContent = "Loading...";
    profileCustomerDate.textContent = "Loading...";
    profileTotalQuotations.textContent = "Loading...";

    customerQuotationHistory.innerHTML = `
        <tr>
            <td colspan="6">Loading quotation history...</td>
        </tr>
    `;

    try {

        const response = await fetch(
            `${API_BASE_URL}/admin/quotations/customers/${customerId}`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Unable to load customer profile."
            );
        }

        const customer = data.customer;

        profileCustomerName.textContent =
            customer.full_name || "Not available";

        profileCustomerEmail.textContent =
            customer.email || "Not available";

        profileCustomerPhone.textContent =
            customer.phone || "Not available";

        profileCustomerDate.textContent = customer.created_at
            ? new Date(customer.created_at).toLocaleDateString("en-ZA")
            : "Not available";

        profileTotalQuotations.textContent =
            data.total_quotations ?? 0;

        const quotations = (data.quotations || []).filter(
            quotation => quotation.quotation_id !== null
        );

        if (quotations.length === 0) {

            customerQuotationHistory.innerHTML = `
                <tr>
                    <td colspan="6">
                        This customer has no quotations.
                    </td>
                </tr>
            `;

            return;
        }

        customerQuotationHistory.innerHTML =
            quotations.map(quotation => {

                const eventDate = quotation.event_date
                    ? new Date(quotation.event_date)
                        .toLocaleDateString("en-ZA")
                    : "Not available";

                const estimatedAmount =
                    quotation.estimated_amount !== null &&
                        quotation.estimated_amount !== undefined
                        ? `R ${Number(
                            quotation.estimated_amount
                        ).toLocaleString("en-ZA", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                        })}`
                        : "Not provided";

                return `
                    <tr>
                        <td>
                            ${escapeHTML(
                    quotation.quotation_reference || "N/A"
                )}
                        </td>

                        <td>
                            ${escapeHTML(quotation.event_type || "N/A")}
                        </td>

                        <td>${escapeHTML(eventDate)}</td>

                        <td>
                            ${escapeHTML(
                    quotation.event_venue ||
                    quotation.event_location ||
                    "N/A"
                )}
                        </td>

                        <td>
                            ${escapeHTML(quotation.status || "Pending")}
                        </td>

                        <td>${escapeHTML(estimatedAmount)}</td>
                    </tr>
                `;

            }).join("");

    } catch (error) {

        console.error("Customer profile error:", error);

        customerQuotationHistory.innerHTML = `
            <tr>
                <td colspan="6">
                    Unable to load customer information.
                </td>
            </tr>
        `;

        alert(error.message);

    }
}

// ============================================
// VIEW PROFILE BUTTONS
// ============================================

function handleCustomerProfileClick(event) {

    const viewButton = event.target.closest(".view-customer-btn");

    if (!viewButton) return;

    const customerId = Number(viewButton.dataset.customerId);

    if (!Number.isInteger(customerId) || customerId < 1) {
        return;
    }

    loadCustomerProfile(customerId);
}

// CUSTOMER TABLE CLICK LISTENER

if (customersTableBody) {

    customersTableBody.addEventListener(
        "click",
        handleCustomerProfileClick
    );

}

// TOP CUSTOMERS TABLE CLICK LISTENER

if (topCustomersTableBody) {

    topCustomersTableBody.addEventListener(
        "click",
        handleCustomerProfileClick
    );

}

// ============================================
// CLOSE CUSTOMER PROFILE
// ============================================

if (closeCustomerProfile && customerProfileDialog) {

    closeCustomerProfile.addEventListener("click", () => {
        customerProfileDialog.close();
    });

}

// ============================================
// CUSTOMER SEARCH
// ============================================

if (customerSearch) {

    customerSearch.addEventListener("input", () => {

        const searchValue =
            customerSearch.value.toLowerCase().trim();

        const filteredCustomers = allCustomers.filter(customer => {

            return (
                (customer.full_name || "")
                    .toLowerCase().includes(searchValue) ||

                (customer.email || "")
                    .toLowerCase().includes(searchValue) ||

                (customer.phone || "")
                    .toLowerCase().includes(searchValue)
            );

        });

        displayCustomers(filteredCustomers);

    });

}

// ============================================
// A&R EVENTS - FOLLOW-UP MANAGEMENT
// ============================================

let allFollowUps = [];

const followUpTableBody = document.getElementById("followUpTableBody");
const followUpSearch = document.getElementById("followUpSearch");
const followUpStatusFilter = document.getElementById("followUpStatusFilter");

// ============================================
// LOAD QUOTATIONS FOR FOLLOW-UP DROPDOWN
// ============================================

async function loadFollowUpQuotations() {
    const quotationSelect = document.getElementById(
        "followUpQuotationId"
    );

    if (!quotationSelect) return;

    const token = localStorage.getItem("adminToken");

    if (!token) {
        quotationSelect.innerHTML = `
            <option value="">Administrator login required</option>
        `;
        return;
    }

    try {
        quotationSelect.innerHTML = `
            <option value="">Loading quotations...</option>
        `;

        const response = await fetch(
            `${API_BASE_URL}/admin/quotations`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok || data.status !== "success") {
            throw new Error(
                data.message || "Unable to load quotations."
            );
        }

        const quotations = Array.isArray(data.quotations)
            ? data.quotations
            : [];

        if (quotations.length === 0) {
            quotationSelect.innerHTML = `
                <option value="">No quotations available</option>
            `;
            return;
        }

        quotationSelect.innerHTML = `
            <option value="">Select a quotation</option>
            ${quotations.map(quotation => `
                <option value="${Number(quotation.quotation_id)}">
                    ${escapeHTML(quotation.quotation_reference)}
                    — ${escapeHTML(quotation.full_name)}
                    — ${escapeHTML(quotation.event_type)}
                </option>
            `).join("")}
        `;

    } catch (error) {
        console.error("Quotation dropdown error:", error);

        quotationSelect.innerHTML = `
            <option value="">Failed to load quotations</option>
        `;
    }
}

// ============================================
// LOAD FOLLOW-UPS
// ============================================

async function loadFollowUps() {
    if (!followUpTableBody) return;
    await loadFollowUpQuotations();

    const token = localStorage.getItem("adminToken");

    if (!token) {
        followUpTableBody.innerHTML = `
            <tr>
                <td colspan="8">Administrator login required.</td>
            </tr>
        `;
        return;
    }

    try {
        followUpTableBody.innerHTML = `
            <tr>
                <td colspan="8">Loading follow-ups...</td>
            </tr>
        `;

        const response = await fetch(
            `${API_BASE_URL}/admin/follow-ups`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok || data.status !== "success") {
            throw new Error(data.message || "Could not load follow-ups.");
        }

        allFollowUps = Array.isArray(data.followUps)
            ? data.followUps
            : [];

        updateFollowUpStatistics();
        displayFollowUps();
        updateFollowUpNotifications();

    } catch (error) {
        console.error("Follow-up loading error:", error);

        followUpTableBody.innerHTML = `
            <tr>
                <td colspan="8">
                    Failed to load follow-ups. ${escapeHTML(error.message)}
                </td>
            </tr>
        `;
    }
}

// ============================================
// UPDATE FOLLOW-UP STATISTICS
// ============================================

function updateFollowUpStatistics() {

    const totalElement = document.getElementById("totalFollowUps");
    const overdueElement = document.getElementById("overdueFollowUps");
    const dueTodayElement = document.getElementById("dueTodayFollowUps");
    const upcomingElement = document.getElementById("upcomingFollowUps");
    const pendingElement = document.getElementById("pendingFollowUps");

    const today = new Date();

    today.setHours(0, 0, 0, 0);

    const total = allFollowUps.length;

    const overdue = allFollowUps.filter(followUp =>
        Number(followUp.is_overdue) === 1
    ).length;

    const dueToday = allFollowUps.filter(followUp => {

        if (followUp.response_status === "Completed") return false;

        const date = new Date(followUp.follow_up_date);

        if (Number.isNaN(date.getTime())) return false;

        date.setHours(0, 0, 0, 0);

        return date.getTime() === today.getTime();

    }).length;

    const upcoming = allFollowUps.filter(followUp => {

        if (followUp.response_status === "Completed") return false;

        const date = new Date(followUp.follow_up_date);

        if (Number.isNaN(date.getTime())) return false;

        date.setHours(0, 0, 0, 0);

        return date.getTime() > today.getTime();

    }).length;

    const pending = allFollowUps.filter(followUp =>
        followUp.response_status === "Pending"
    ).length;

    if (totalElement) totalElement.textContent = total;
    if (overdueElement) overdueElement.textContent = overdue;
    if (dueTodayElement) dueTodayElement.textContent = dueToday;
    if (upcomingElement) upcomingElement.textContent = upcoming;
    if (pendingElement) pendingElement.textContent = pending;

}

// ============================================
// FOLLOW-UP NOTIFICATION PANEL
// ============================================

function updateFollowUpNotifications() {

    const notificationContainer = document.getElementById(
        "followUpNotifications"
    );

    const alertCountElement = document.getElementById(
        "followUpAlertCount"
    );

    if (!notificationContainer || !alertCountElement) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const alerts = [];

    allFollowUps.forEach(followUp => {

        if (followUp.response_status === "Completed") return;

        const followUpDate = new Date(followUp.follow_up_date);

        if (Number.isNaN(followUpDate.getTime())) return;

        const followUpDay = new Date(followUpDate);
        followUpDay.setHours(0, 0, 0, 0);

        let type = "";
        let message = "";

        if (Number(followUp.is_overdue) === 1) {

            type = "overdue";
            message = "This follow-up is overdue.";

        } else if (followUpDay.getTime() === today.getTime()) {

            type = "due-today";
            message = "This follow-up is due today.";

        } else if (followUpDay.getTime() > today.getTime()) {

            type = "upcoming";
            message = "Upcoming customer follow-up.";

        } else {

            return;

        }

        alerts.push({
            type,
            message,
            customer: followUp.customer_name || "Unknown customer",
            quotation: followUp.quotation_reference || "No reference",
            date: followUp.follow_up_date,
            id: followUp.follow_up_id
        });

    });

    // Sort overdue first, then due today, then upcoming
    const priority = {
        overdue: 1,
        "due-today": 2,
        upcoming: 3
    };

    alerts.sort((a, b) => priority[a.type] - priority[b.type]);

    alertCountElement.textContent =
        `${alerts.length} ${alerts.length === 1 ? "Alert" : "Alerts"}`;

    if (alerts.length === 0) {

        notificationContainer.innerHTML = `
            <p class="notification-empty">
                No follow-up alerts available.
            </p>
        `;

        return;
    }

    notificationContainer.innerHTML = alerts.map(alert => {

        return `
            <div class="follow-up-notification ${alert.type}">

                <div class="notification-icon">
                    ${alert.type === "overdue"
                ? "!"
                : alert.type === "due-today"
                    ? "!"
                    : "i"
            }
                </div>

                <div class="notification-content">

                    <h4>${escapeHTML(alert.customer)}</h4>

                    <p>${escapeHTML(alert.message)}</p>

                    <small>
                        ${escapeHTML(alert.quotation)}
                        &bull;
                        ${escapeHTML(formatFollowUpDate(alert.date))}
                    </small>

                </div>

            </div>
        `;

    }).join("");

}

// ============================================
// FORMAT FOLLOW-UP DATE
// ============================================

function formatFollowUpDate(dateValue) {
    if (!dateValue) return "Not scheduled";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "Invalid date";
    }

    return date.toLocaleString("en-ZA", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

// ============================================
// FOLLOW-UP STATUS CLASS
// ============================================

function getFollowUpStatusClass(status) {
    const statusClasses = {
        "Pending": "pending",
        "Contacted": "contacted",
        "Responded": "responded",
        "No Response": "no-response",
        "Completed": "completed"
    };

    return statusClasses[status] || "pending";
}

// ============================================
// DISPLAY FOLLOW-UPS
// ============================================

function displayFollowUps() {
    if (!followUpTableBody) return;

    const searchTerm = followUpSearch
        ? followUpSearch.value.trim().toLowerCase()
        : "";

    const selectedStatus = followUpStatusFilter
        ? followUpStatusFilter.value
        : "";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const filteredFollowUps = allFollowUps.filter(item => {
        const searchableText = [
            item.quotation_reference,
            item.customer_name,
            item.email,
            item.event_type,
            item.follow_up_note
        ].join(" ").toLowerCase();

        return searchableText.includes(searchTerm) &&
            (!selectedStatus || item.response_status === selectedStatus);
    });

    if (filteredFollowUps.length === 0) {
        followUpTableBody.innerHTML = `
            <tr>
                <td colspan="8">No follow-ups found.</td>
            </tr>
        `;
        return;
    }

    followUpTableBody.innerHTML = filteredFollowUps.map(item => {
        const status = item.response_status || "Pending";
        const date = new Date(item.follow_up_date);

        let dateBadge = "";
        let rowClass = "";

        if (status !== "Completed" && !Number.isNaN(date.getTime())) {
            const followUpDay = new Date(date);
            followUpDay.setHours(0, 0, 0, 0);

            if (Number(item.is_overdue) === 1) {
                dateBadge = `<span class="follow-up-status overdue">Overdue</span>`;
                rowClass = "overdue-row";
            } else if (followUpDay.getTime() === today.getTime()) {
                dateBadge = `<span class="follow-up-status due-today">Due Today</span>`;
                rowClass = "due-today-row";
            } else if (followUpDay.getTime() > today.getTime()) {
                dateBadge = `<span class="follow-up-status upcoming">Upcoming</span>`;
            }
        }

        return `
            <tr class="${rowClass}">
                <td>
                    ${escapeHTML(item.quotation_reference || item.quotation_id)}
                </td>

                <td>
                    ${escapeHTML(item.customer_name || "Unknown")}
                </td>

                <td>
                    ${escapeHTML(item.event_type || "Not specified")}
                </td>

                <td>
                    ${escapeHTML(formatFollowUpDate(item.follow_up_date))}
                    ${dateBadge}
                </td>

                <td>
                    <textarea
                        class="follow-up-note-input"
                        data-id="${escapeHTML(item.follow_up_id)}"
                        rows="2"
                        placeholder="Enter follow-up note..."
                    >${escapeHTML(item.follow_up_note || "")}</textarea>
                </td>

                <td>
                    <span class="follow-up-status ${getFollowUpStatusClass(status)}">
                        ${escapeHTML(status)}
                    </span>

                    <select
                        class="follow-up-status-select"
                        data-id="${escapeHTML(item.follow_up_id)}"
                    >
                        <option value="Pending" ${status === "Pending" ? "selected" : ""}>Pending</option>
                        <option value="Contacted" ${status === "Contacted" ? "selected" : ""}>Contacted</option>
                        <option value="Responded" ${status === "Responded" ? "selected" : ""}>Responded</option>
                        <option value="No Response" ${status === "No Response" ? "selected" : ""}>No Response</option>
                        <option value="Completed" ${status === "Completed" ? "selected" : ""}>Completed</option>
                    </select>
                </td>

                <td>
                    ${escapeHTML(item.admin_name || "Administrator")}
                </td>

                <td>
                    <div class="follow-up-actions">
                        <button
                            type="button"
                            class="follow-up-view-btn"
                            data-action="update-status"
                            data-id="${escapeHTML(item.follow_up_id)}"
                        >
                            Update
                        </button>

                        <button
                            type="button"
                            class="follow-up-reschedule-btn"
                            data-action="reschedule"
                            data-id="${escapeHTML(item.follow_up_id)}"
                        >
                            Reschedule
                        </button>

                        <button
                            type="button"
                            class="follow-up-delete-btn"
                            data-action="delete"
                            data-id="${escapeHTML(item.follow_up_id)}"
                        >
                            Delete
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

// ============================================
// UPDATE FOLLOW-UP STATUS
// ============================================

async function updateFollowUpStatus(followUpId, responseStatus, followUpNote) {
    const token = localStorage.getItem("adminToken");

    try {
        const response = await fetch(
            `${API_BASE_URL}/admin/follow-ups/${followUpId}/status`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    responseStatus,
                    followUpNote
                })
            }
        );

        const data = await response.json();

        if (!response.ok || data.status !== "success") {
            throw new Error(data.message || "Could not update follow-up.");
        }

        alert(data.message || "Follow-up updated successfully.");

        await loadFollowUps();

    } catch (error) {
        console.error("Follow-up update error:", error);
        alert(error.message);
    }
}

// ============================================
// RESCHEDULE FOLLOW-UP
// ============================================

async function rescheduleFollowUp(followUpId) {
    const token = localStorage.getItem("adminToken");

    const existingFollowUp = allFollowUps.find(
        item => String(item.follow_up_id) === String(followUpId)
    );

    const currentDate = existingFollowUp?.follow_up_date
        ? new Date(existingFollowUp.follow_up_date)
        : new Date();

    const defaultDate = Number.isNaN(currentDate.getTime())
        ? ""
        : new Date(
            currentDate.getTime() -
            currentDate.getTimezoneOffset() * 60000
        ).toISOString().slice(0, 16);

    const newDate = prompt(
        "Enter the new follow-up date and time (YYYY-MM-DDTHH:mm):",
        defaultDate
    );

    if (!newDate) return;

    const parsedDate = new Date(newDate);

    if (Number.isNaN(parsedDate.getTime())) {
        alert("Please enter a valid date and time.");
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/admin/follow-ups/${followUpId}/reschedule`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    followUpDate: newDate.replace("T", " ") + ":00"
                })
            }
        );

        const data = await response.json();

        if (!response.ok || data.status !== "success") {
            throw new Error(data.message || "Could not reschedule follow-up.");
        }

        alert("Follow-up rescheduled successfully.");

        await loadFollowUps();

    } catch (error) {
        console.error("Reschedule error:", error);
        alert(error.message);
    }
}

// ============================================
// DELETE FOLLOW-UP
// ============================================

async function deleteFollowUp(followUpId) {
    const token = localStorage.getItem("adminToken");

    const confirmed = confirm(
        "Are you sure you want to delete this follow-up?"
    );

    if (!confirmed) return;

    try {
        const response = await fetch(
            `${API_BASE_URL}/admin/follow-ups/${followUpId}`,
            {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok || data.status !== "success") {
            throw new Error(data.message || "Could not delete follow-up.");
        }

        alert("Follow-up deleted successfully.");

        await loadFollowUps();

    } catch (error) {
        console.error("Delete follow-up error:", error);
        alert(error.message);
    }
}

// ============================================
// FOLLOW-UP TABLE ACTIONS
// ============================================

if (followUpTableBody) {
    followUpTableBody.addEventListener("click", event => {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const followUpId = button.dataset.id;
        const action = button.dataset.action;

        if (action === "update-status") {
            const statusSelect = followUpTableBody.querySelector(
                `.follow-up-status-select[data-id="${followUpId}"]`
            );

            const noteInput = followUpTableBody.querySelector(
                `.follow-up-note-input[data-id="${followUpId}"]`
            );

            if (!statusSelect || !noteInput) return;

            updateFollowUpStatus(
                followUpId,
                statusSelect.value,
                noteInput.value
            );
        }

        if (action === "reschedule") {
            rescheduleFollowUp(followUpId);
        }

        if (action === "delete") {
            deleteFollowUp(followUpId);
        }
    });
}

// ============================================
// CREATE / SCHEDULE FOLLOW-UP
// ============================================

const followUpForm = document.getElementById("followUpForm");

if (followUpForm) {

    followUpForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const token = localStorage.getItem("adminToken");

        const quotationId = document.getElementById(
            "followUpQuotationId"
        ).value;

        const followUpDate = document.getElementById(
            "followUpDate"
        ).value;

        const followUpNote = document.getElementById(
            "followUpNote"
        ).value.trim();

        const message = document.getElementById(
            "followUpFormMessage"
        );

        const submitButton = document.getElementById(
            "createFollowUpBtn"
        );

        if (!token) {
            message.textContent = "Please log in again.";
            return;
        }

        if (!quotationId || !followUpDate) {
            message.textContent = "Please complete all required fields.";
            return;
        }

        const selectedDate = new Date(followUpDate);

        if (Number.isNaN(selectedDate.getTime())) {
            message.textContent = "Please enter a valid follow-up date.";
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "Scheduling...";

        message.textContent = "";

        try {

            const response = await fetch(
                `${API_BASE_URL}/admin/follow-ups`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },

                    body: JSON.stringify({
                        quotationId: Number(quotationId),
                        followUpDate: followUpDate.replace("T", " ") + ":00",
                        followUpNote: followUpNote
                    })
                }
            );

            const data = await response.json();

            if (!response.ok || data.status !== "success") {
                throw new Error(
                    data.message || "Failed to schedule follow-up."
                );
            }

            message.textContent = "Follow-up scheduled successfully!";

            followUpForm.reset();

            await loadFollowUps();

        } catch (error) {

            console.error("Create follow-up error:", error);

            message.textContent = error.message;

        } finally {

            submitButton.disabled = false;
            submitButton.textContent = "Schedule Follow-Up";

        }

    });

}

// ============================================
// SEARCH AND FILTER
// ============================================

if (followUpSearch) {
    followUpSearch.addEventListener("input", displayFollowUps);
}

if (followUpStatusFilter) {
    followUpStatusFilter.addEventListener("change", displayFollowUps);
}

// ============================================
// INITIAL DASHBOARD LOAD
// ============================================

if (logoutButton) {
    loadDashboardStatistics();
    loadQuotations();
    loadActivityHistory();
    loadCustomers();
    loadCustomerStats();
    loadCustomerTrends();
    loadQuotationAnalytics();
    loadQuotationPerformance();
    loadFollowUps();
    loadFollowUpActivityHistory();
}