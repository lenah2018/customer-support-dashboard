
document.addEventListener("DOMContentLoaded", function () {

    // ==============================
    // LOAD SAVED TICKETS
    // ==============================

    let tickets = [];

    try {
        tickets = JSON.parse(localStorage.getItem("supportTickets")) || [];
    } catch (error) {
        tickets = [];
    }

    // ==============================
    // SAVE TICKETS
    // ==============================

    function saveTickets() {
        localStorage.setItem("supportTickets", JSON.stringify(tickets));
    }

    // ==============================
    // HTML SECURITY HELPER
    // ==============================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (character) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            }[character];
        });
    }

    // ==============================
    // CREATE FILTERS AND BUTTONS
    // ==============================

    const ticketSection = document.querySelector(".tickets-section");
    const searchInput = document.getElementById("search-ticket");
    const statusFilter = document.getElementById("filter-status");

    let priorityFilter = document.getElementById("priority-filter");
    let sortFilter = document.getElementById("sort-filter");

    if (ticketSection && !priorityFilter) {
        priorityFilter = document.createElement("select");
        priorityFilter.id = "priority-filter";
        priorityFilter.innerHTML = `
            <option value="All">All Priorities</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
        `;

        if (statusFilter) {
            statusFilter.insertAdjacentElement("afterend", priorityFilter);
        } else {
            ticketSection.appendChild(priorityFilter);
        }
    }

    if (ticketSection && !sortFilter) {
        sortFilter = document.createElement("select");
        sortFilter.id = "sort-filter";
        sortFilter.innerHTML = `
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="priority">Highest Priority First</option>
        `;

        const filterPosition = priorityFilter || statusFilter;

        if (filterPosition) {
            filterPosition.insertAdjacentElement("afterend", sortFilter);
        } else {
            ticketSection.appendChild(sortFilter);
        }
    }

    let exportButton = document.getElementById("export-tickets");

    if (ticketSection && !exportButton) {
        exportButton = document.createElement("button");
        exportButton.id = "export-tickets";
        exportButton.textContent = "Export Tickets CSV";

        const table = ticketSection.querySelector("table");

        if (table) {
            table.insertAdjacentElement("beforebegin", exportButton);
        } else {
            ticketSection.appendChild(exportButton);
        }
    }

    // ==============================
    // DASHBOARD AND PERFORMANCE STATS
    // ==============================

    function updateStatistics() {

        const total = tickets.length;

        const openCount = tickets.filter(
            ticket => ticket.status === "Open"
        ).length;

        const progressCount = tickets.filter(
            ticket => ticket.status === "In Progress"
        ).length;

        const resolvedCount = tickets.filter(
            ticket => ticket.status === "Resolved"
        ).length;

        // Main dashboard statistics

        document.getElementById("total-tickets").textContent = total;
        document.getElementById("open-tickets").textContent = openCount;
        document.getElementById("progress-tickets").textContent = progressCount;
        document.getElementById("resolved-tickets").textContent = resolvedCount;

        // Performance overview counts

        document.getElementById("performance-open-count").textContent = openCount;

        document.getElementById("performance-progress-count").textContent = progressCount;

        document.getElementById("performance-resolved-count").textContent = resolvedCount;

        // Calculate percentages

        function getPercentage(count) {
            return total === 0 ? 0 : (count / total) * 100;
        }

        // Update performance progress bars

        document.getElementById("progress-open").style.width =
            getPercentage(openCount) + "%";

        document.getElementById("progress-working").style.width =
            getPercentage(progressCount) + "%";

        document.getElementById("progress-resolved").style.width =
            getPercentage(resolvedCount) + "%";
    }

    // ==============================
    // DISPLAY TICKETS
    // ==============================

    function displayTickets() {

        const ticketList = document.getElementById("ticket-list");

        if (!ticketList) return;

        const searchTerm = searchInput
            ? searchInput.value.toLowerCase().trim()
            : "";

        const selectedStatus = statusFilter
            ? statusFilter.value
            : "All";

        const selectedPriority = priorityFilter
            ? priorityFilter.value
            : "All";

        const selectedSort = sortFilter
            ? sortFilter.value
            : "newest";

        let filteredTickets = tickets.filter(function (ticket) {

            const matchesSearch =
                String(ticket.customerName || "").toLowerCase().includes(searchTerm) ||
                String(ticket.subject || "").toLowerCase().includes(searchTerm) ||
                String(ticket.id || "").toLowerCase().includes(searchTerm);

            const matchesStatus =
                selectedStatus === "All" ||
                ticket.status === selectedStatus;

            const matchesPriority =
                selectedPriority === "All" ||
                ticket.priority === selectedPriority;

            return matchesSearch && matchesStatus && matchesPriority;
        });

        // Sorting

        if (selectedSort === "newest") {
            filteredTickets.sort((a, b) => Number(b.id) - Number(a.id));
        }

        if (selectedSort === "oldest") {
            filteredTickets.sort((a, b) => Number(a.id) - Number(b.id));
        }

        if (selectedSort === "priority") {
            const priorityOrder = {
                High: 3,
                Medium: 2,
                Low: 1
            };

            filteredTickets.sort(function (a, b) {
                return priorityOrder[b.priority] - priorityOrder[a.priority];
            });
        }

        // Empty table message

        if (filteredTickets.length === 0) {
            ticketList.innerHTML = `
                <tr>
                    <td colspan="8">No tickets found.</td>
                </tr>
            `;

            updateStatistics();
            return;
        }

        // Build ticket rows

        ticketList.innerHTML = filteredTickets.map(function (ticket) {

            let priorityClass = "priority-low";

            if (ticket.priority === "High") {
                priorityClass = "priority-high";
            } else if (ticket.priority === "Medium") {
                priorityClass = "priority-medium";
            }

            return `
                <tr>
                    <td>${escapeHTML(ticket.id)}</td>
                    <td>${escapeHTML(ticket.customerName)}</td>
                    <td>${escapeHTML(ticket.subject)}</td>
                    <td>
                        <span class="${priorityClass}">
                            ${escapeHTML(ticket.priority)}
                        </span>
                    </td>
                    <td>
                        <select class="status-select" data-id="${escapeHTML(ticket.id)}">
                            <option value="Open" ${ticket.status === "Open" ? "selected" : ""}>Open</option>
                            <option value="In Progress" ${ticket.status === "In Progress" ? "selected" : ""}>In Progress</option>
                            <option value="Resolved" ${ticket.status === "Resolved" ? "selected" : ""}>Resolved</option>
                        </select>
                    </td>
                    <td>${escapeHTML(ticket.date)}</td>
                    <td>
                        <button class="details-btn" data-id="${escapeHTML(ticket.id)}">View Details</button>
                        <button class="edit-btn" data-id="${escapeHTML(ticket.id)}">Edit</button>
                        <button class="delete-btn" data-id="${escapeHTML(ticket.id)}">Delete</button>
                    </td>
                </tr>
                <tr id="details-${escapeHTML(ticket.id)}" hidden>
                    <td colspan="8">
                        <div class="ticket-details">
                            <p><strong>Email:</strong> ${escapeHTML(ticket.customerEmail)}</p>
                            <p><strong>Category:</strong> ${escapeHTML(ticket.category)}</p>
                            <p><strong>Message:</strong> ${escapeHTML(ticket.message)}</p>
                            <p><strong>Date:</strong> ${escapeHTML(ticket.date)}</p>
                        </div>
                    </td>
                </tr>
            `;
        }).join("");

        updateStatistics();
    }

    // ==============================
    // CREATE NEW TICKET
    // ==============================

    const ticketForm = document.getElementById("ticket-form");

    if (ticketForm) {
        ticketForm.addEventListener("submit", function (event) {

            event.preventDefault();

            const customerName = document.getElementById("customer-name").value.trim();
            const customerEmail = document.getElementById("customer-email").value.trim();
            const subject = document.getElementById("ticket-subject").value.trim();
            const category = document.getElementById("ticket-category").value;
            const priority = document.getElementById("ticket-priority").value;
            const message = document.getElementById("ticket-message").value.trim();

            if (!customerName || !customerEmail || !subject || !message) {
                alert("Please fill in all required fields.");
                return;
            }

            const newTicket = {
                id: String(Date.now()),
                customerName: customerName,
                customerEmail: customerEmail,
                subject: subject,
                category: category,
                priority: priority,
                message: message,
                status: "Open",
                date: new Date().toLocaleDateString()
            };

            tickets.push(newTicket);

            saveTickets();
            displayTickets();

            ticketForm.reset();

            alert("Ticket created successfully!");
        });
    }

    // ==============================
    // SEARCH AND FILTER EVENTS
    // ==============================

    if (searchInput) {
        searchInput.addEventListener("input", displayTickets);
    }

    if (statusFilter) {
        statusFilter.addEventListener("change", displayTickets);
    }

    if (priorityFilter) {
        priorityFilter.addEventListener("change", displayTickets);
    }

    if (sortFilter) {
        sortFilter.addEventListener("change", displayTickets);
    }

    // ==============================
    // TICKET ACTIONS
    // ==============================

    const ticketList = document.getElementById("ticket-list");

    if (ticketList) {
        ticketList.addEventListener("click", function (event) {

            const ticketId = event.target.dataset.id;

            if (!ticketId) return;

            const ticket = tickets.find(
                item => String(item.id) === String(ticketId)
            );

            if (!ticket) return;

            // VIEW DETAILS

            if (event.target.classList.contains("details-btn")) {

                const detailsRow = document.getElementById(
                    "details-" + ticketId
                );

                if (detailsRow) {
                    detailsRow.hidden = !detailsRow.hidden;
                }
            }

            // EDIT TICKET

            if (event.target.classList.contains("edit-btn")) {

                const newSubject = prompt(
                    "Edit ticket subject:",
                    ticket.subject
                );

                if (newSubject === null) return;

                const newMessage = prompt(
                    "Edit ticket message:",
                    ticket.message
                );

                if (newMessage === null) return;

                if (!newSubject.trim() || !newMessage.trim()) {
                    alert("Subject and message cannot be empty.");
                    return;
                }

                ticket.subject = newSubject.trim();
                ticket.message = newMessage.trim();

                saveTickets();
                displayTickets();

                alert("Ticket updated successfully!");
            }

            // DELETE TICKET

            if (event.target.classList.contains("delete-btn")) {

                const confirmation = confirm(
                    "Are you sure you want to delete this ticket?"
                );

                if (!confirmation) return;

                tickets = tickets.filter(
                    item => String(item.id) !== String(ticketId)
                );

                saveTickets();
                displayTickets();

                alert("Ticket deleted successfully.");
            }
        });

        // CHANGE TICKET STATUS

        ticketList.addEventListener("change", function (event) {

            if (!event.target.classList.contains("status-select")) {
                return;
            }

            const ticketId = event.target.dataset.id;

            const ticket = tickets.find(
                item => String(item.id) === String(ticketId)
            );

            if (!ticket) return;

            ticket.status = event.target.value;

            saveTickets();
            displayTickets();
        });
    }

    // ==============================
    // EXPORT TICKETS TO CSV
    // ==============================

    function csvValue(value) {
        let safeValue = String(value ?? "");

        if (/^[=+\-@\t\r]/.test(safeValue)) {
            safeValue = "'" + safeValue;
        }

        return '"' + safeValue.replace(/"/g, '""') + '"';
    }

    if (exportButton) {
        exportButton.addEventListener("click", function () {

            if (tickets.length === 0) {
                alert("There are no tickets to export.");
                return;
            }

            const headings = [
                "Ticket ID",
                "Customer Name",
                "Customer Email",
                "Subject",
                "Category",
                "Priority",
                "Status",
                "Message",
                "Date"
            ];

            const rows = tickets.map(function (ticket) {
                return [
                    ticket.id,
                    ticket.customerName,
                    ticket.customerEmail,
                    ticket.subject,
                    ticket.category,
                    ticket.priority,
                    ticket.status,
                    ticket.message,
                    ticket.date
                ];
            });

            const csvContent = [
                headings,
                ...rows
            ].map(row => row.map(csvValue).join(",")).join("\n");

            const blob = new Blob(
                ["\uFEFF" + csvContent],
                { type: "text/csv;charset=utf-8;" }
            );

            const url = URL.createObjectURL(blob);
            const downloadLink = document.createElement("a");

            downloadLink.href = url;
            downloadLink.download = "supportdesk-tickets.csv";

            document.body.appendChild(downloadLink);
            downloadLink.click();
            document.body.removeChild(downloadLink);

            URL.revokeObjectURL(url);
        });
    }

    // ==============================
    // INITIAL DISPLAY
    // ==============================

    displayTickets();

});
