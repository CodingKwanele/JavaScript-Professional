document.addEventListener('DOMContentLoaded', () => {
    const uploadButton = document.getElementById('uploadDailyFile');
    const fileInput = document.getElementById('dailyFileInput');
    const loadingIndicator = document.getElementById('loading');
    const messageDiv = document.getElementById('message');
    const tableContainer = document.getElementById('table-container');
    const searchInput = document.getElementById('searchInput');
    const cleanDataButton = document.getElementById('cleanDataButton');
    const pagination = document.getElementById('pagination');
    const rowsPerPageSelect = document.getElementById('rowsPerPageSelect');
    const downloadButton = document.getElementById('downloadButton');
    const analyzeButton = document.getElementById('analyzeButton');
    const dashboard = document.getElementById('dashboard');
    const chartContainer = document.getElementById('chartContainer');

    let tableData = [];
    let tableHeaders = [];
    let filteredData = [];
    let currentPage = 1;
    let rowsPerPage = 10;
    let filePath = '';

    const displayMessage = (message, isSuccess = true) => {
        messageDiv.innerHTML = `<p style="color: ${isSuccess ? 'green' : 'red'};">${message}</p>`;
    };

    const showLoading = (isLoading) => {
        loadingIndicator.style.display = isLoading ? 'block' : 'none';
    };

    const paginate = (data, page, rowsPerPage) => {
        const start = (page - 1) * rowsPerPage;
        const end = start + rowsPerPage;
        return data.slice(start, end);
    };

    const renderTable = (data, headers) => {
        const headerHtml = headers.map(header => `<th>${header}</th>`).join('');
        const tableHtml = data.map(row => `<tr>${headers.map(header => `<td>${row[header]}</td>`).join('')}</tr>`).join('');

        tableContainer.innerHTML = `<table class="table table-striped"><thead><tr>${headerHtml}</tr></thead><tbody>${tableHtml}</tbody></table>`;
    };

    const displayTable = (data) => {
        const paginatedData = paginate(data, currentPage, rowsPerPage);
        renderTable(paginatedData, tableHeaders);
    };

    const displayPagination = (totalPages) => {
        pagination.innerHTML = '';

        const prevButton = document.createElement('button');
        prevButton.innerText = 'Previous';
        prevButton.disabled = currentPage === 1;
        prevButton.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                displayTable(filteredData);
                displayPagination(totalPages);
            }
        });
        pagination.appendChild(prevButton);

        for (let i = 1; i <= totalPages; i++) {
            const pageLink = document.createElement('button');
            pageLink.innerText = i;
            pageLink.classList.toggle('active', currentPage === i);
            pageLink.addEventListener('click', () => {
                currentPage = i;
                displayTable(filteredData);
                displayPagination(totalPages);
            });
            pagination.appendChild(pageLink);
        }

        const nextButton = document.createElement('button');
        nextButton.innerText = 'Next';
        nextButton.disabled = currentPage === totalPages;
        nextButton.addEventListener('click', () => {
            if (currentPage < totalPages) {
                currentPage++;
                displayTable(filteredData);
                displayPagination(totalPages);
            }
        });
        pagination.appendChild(nextButton);
    };

    const uploadFile = async () => {
        const file = fileInput.files[0];
        if (!file) {
            displayMessage("Please select a file to upload.", false);
            return;
        }

        const formData = new FormData();
        formData.append('file', file);
        showLoading(true);

        try {
            const response = await fetch('/upload', {
                method: 'POST',
                body: formData,
            });
            const data = await response.json();
            showLoading(false);
            if (data.success) {
                displayMessage(data.message);
                tableHeaders = data.columns;
                tableData = data.data;
                filteredData = tableData;
                filePath = data.file_path;
                const totalPages = Math.ceil(filteredData.length / rowsPerPage);
                displayPagination(totalPages);
                displayTable(filteredData);
                searchInput.style.display = 'block';
            } else {
                displayMessage(data.message, false);
            }
        } catch (error) {
            showLoading(false);
            displayMessage('Error uploading file. Please try again.', false);
        }
    };

    const cleanData = async () => {
        showLoading(true);

        try {
            const response = await fetch('/clean-data', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ data: tableData, file_path: filePath })
            });
            const data = await response.json();
            showLoading(false);
            if (data.success) {
                displayMessage(data.message);
                tableHeaders = data.columns;
                tableData = data.data;
                filteredData = tableData;
                const totalPages = Math.ceil(filteredData.length / rowsPerPage);
                displayPagination(totalPages);
                displayTable(filteredData);
            } else {
                displayMessage(data.message, false);
            }
        } catch (error) {
            showLoading(false);
            displayMessage('Error cleaning data. Please try again.', false);
        }
    };

    const downloadData = async () => {
        showLoading(true);

        try {
            const response = await fetch('/download-displayed-data', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ data: filteredData })
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = url;
                a.download = 'displayed_data.csv';
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                displayMessage('Data downloaded successfully.');
            } else {
                const errorData = await response.json();
                displayMessage(errorData.message, false);
            }
        } catch (error) {
            displayMessage('Error downloading data. Please try again.', false);
        } finally {
            showLoading(false);
        }
    };

    const analyzeData = async () => {
        showLoading(true);

        try {
            const response = await fetch('/analyze-data', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ data: tableData })
            });
            const data = await response.json();
            showLoading(false);
            if (data.success) {
                displayMessage('Data analyzed successfully.');
                renderCharts(data.data);
                dashboard.style.display = 'block';
            } else {
                displayMessage(data.message, false);
            }
        } catch (error) {
            showLoading(false);
            displayMessage('Error analyzing data. Please try again.', false);
        }
    };

    const renderCharts = (chartData) => {
        chartContainer.innerHTML = '';

        // Monthly Creation Trend Chart
        const creationTrendCtx = document.createElement('canvas');
        chartContainer.appendChild(creationTrendCtx);
        new Chart(creationTrendCtx, {
            type: 'line',
            data: {
                labels: Object.keys(chartData.monthly_creation_trend),
                datasets: [{
                    label: 'Task Creation Trend',
                    data: Object.values(chartData.monthly_creation_trend),
                    borderColor: 'rgba(75, 192, 192, 1)',
                    fill: false
                }]
            },
            options: {
                responsive: true,
                title: {
                    display: true,
                    text: 'Monthly Task Creation Trend'
                }
            }
        });

        // Monthly Assignment Trend Chart
        const assignmentTrendCtx = document.createElement('canvas');
        chartContainer.appendChild(assignmentTrendCtx);
        new Chart(assignmentTrendCtx, {
            type: 'line',
            data: {
                labels: Object.keys(chartData.monthly_assignment_trend),
                datasets: [{
                    label: 'Task Assignment Trend',
                    data: Object.values(chartData.monthly_assignment_trend),
                    borderColor: 'rgba(153, 102, 255, 1)',
                    fill: false
                }]
            },
            options: {
                responsive: true,
                title: {
                    display: true,
                    text: 'Monthly Task Assignment Trend'
                }
            }
        });

        // Monthly Closure Trend Chart
        const closureTrendCtx = document.createElement('canvas');
        chartContainer.appendChild(closureTrendCtx);
        new Chart(closureTrendCtx, {
            type: 'line',
            data: {
                labels: Object.keys(chartData.monthly_closure_trend),
                datasets: [{
                    label: 'Task Closure Trend',
                    data: Object.values(chartData.monthly_closure_trend),
                    borderColor: 'rgba(255, 159, 64, 1)',
                    fill: false
                }]
            },
            options: {
                responsive: true,
                title: {
                    display: true,
                    text: 'Monthly Task Closure Trend'
                }
            }
        });

        // Task Closure by Priority Chart
        const closurePriorityCtx = document.createElement('canvas');
        chartContainer.appendChild(closurePriorityCtx);
        new Chart(closurePriorityCtx, {
            type: 'bar',
            data: {
                labels: Object.keys(chartData.closed_tasks_by_priority),
                datasets: [{
                    label: 'Closed Tasks (%)',
                    data: Object.values(chartData.closed_tasks_by_priority),
                    backgroundColor: 'rgba(255, 99, 132, 0.2)',
                    borderColor: 'rgba(255, 99, 132, 1)',
                    borderWidth: 1
                }, {
                    label: 'Total Tasks (%)',
                    data: Object.values(chartData.total_tasks_by_priority),
                    backgroundColor: 'rgba(54, 162, 235, 0.2)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                title: {
                    display: true,
                    text: 'Comparison of Task Closure by Priority'
                }
            }
        });

        // Backlog by Priority Chart
        const backlogPriorityCtx = document.createElement('canvas');
        chartContainer.appendChild(backlogPriorityCtx);
        new Chart(backlogPriorityCtx, {
            type: 'bar',
            data: {
                labels: Object.keys(chartData.backlog_by_priority),
                datasets: [{
                    label: 'Backlog by Priority (%)',
                    data: Object.values(chartData.backlog_by_priority),
                    backgroundColor: 'rgba(255, 206, 86, 0.2)',
                    borderColor: 'rgba(255, 206, 86, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                title: {
                    display: true,
                    text: 'Backlog by Priority'
                }
            }
        });

        // Backlog by Assignee Group Chart
        const backlogAssigneeGroupCtx = document.createElement('canvas');
        chartContainer.appendChild(backlogAssigneeGroupCtx);
        new Chart(backlogAssigneeGroupCtx, {
            type: 'bar',
            data: {
                labels: Object.keys(chartData.backlog_by_assignee_group),
                datasets: [{
                    label: 'Backlog by Assignee Group (%)',
                    data: Object.values(chartData.backlog_by_assignee_group),
                    backgroundColor: 'rgba(75, 192, 192, 0.2)',
                    borderColor: 'rgba(75, 192, 192, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                title: {
                    display: true,
                    text: 'Backlog by Assignee Group'
                }
            }
        });

        // Backlog by Status Chart
        const backlogStatusCtx = document.createElement('canvas');
        chartContainer.appendChild(backlogStatusCtx);
        new Chart(backlogStatusCtx, {
            type: 'bar',
            data: {
                labels: Object.keys(chartData.backlog_by_status),
                datasets: [{
                    label: 'Backlog by Status (%)',
                    data: Object.values(chartData.backlog_by_status),
                    backgroundColor: 'rgba(153, 102, 255, 0.2)',
                    borderColor: 'rgba(153, 102, 255, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                title: {
                    display: true,
                    text: 'Backlog by Status'
                }
            }
        });

        // Average Task Duration by Assignee Group Chart
        const avgDurationAssigneeGroupCtx = document.createElement('canvas');
        chartContainer.appendChild(avgDurationAssigneeGroupCtx);
        new Chart(avgDurationAssigneeGroupCtx, {
            type: 'bar',
            data: {
                labels: Object.keys(chartData.avg_duration_by_assignee_group),
                datasets: [{
                    label: 'Average Duration (days)',
                    data: Object.values(chartData.avg_duration_by_assignee_group),
                    backgroundColor: 'rgba(255, 159, 64, 0.2)',
                    borderColor: 'rgba(255, 159, 64, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                title: {
                    display: true,
                    text: 'Average Task Duration by Assignee Group'
                }
            }
        });
    };

    const filterTable = () => {
        const query = searchInput.value.toLowerCase();
        filteredData = tableData.filter(row =>
            Object.values(row).some(cell => cell.toString().toLowerCase().includes(query))
        );
        currentPage = 1;
        const totalPages = Math.ceil(filteredData.length / rowsPerPage);
        displayPagination(totalPages);
        displayTable(filteredData);
    };

    uploadButton.addEventListener('click', uploadFile);
    cleanDataButton.addEventListener('click', cleanData);
    searchInput.addEventListener('input', filterTable);
    downloadButton.addEventListener('click', downloadData);
    analyzeButton.addEventListener('click', analyzeData);
    rowsPerPageSelect.addEventListener('change', () => {
        rowsPerPage = parseInt(rowsPerPageSelect.value);
        currentPage = 1;
        const totalPages = Math.ceil(filteredData.length / rowsPerPage);
        displayPagination(totalPages);
        displayTable(filteredData);
    });

    const storedTableData = JSON.parse(sessionStorage.getItem('tableData')) || [];
    const storedTableHeaders = JSON.parse(sessionStorage.getItem('tableHeaders')) || [];
    if (storedTableData.length && storedTableHeaders.length) {
        tableData = storedTableData;
        tableHeaders = storedTableHeaders;
        filteredData = tableData;
        const totalPages = Math.ceil(filteredData.length / rowsPerPage);
        displayPagination(totalPages);
        displayTable(filteredData);
    }
});
