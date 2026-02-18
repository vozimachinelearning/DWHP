/*jshint esnext: true */

import { downloadFile, getPersistentItem, removePersistentItem, setPersistentItem } from 'SampleApp/Classes/Controller/ReportUtils.js';

export class ReportManager {
    constructor(webRTC) {
        this.webRTC = webRTC;
        this.autosaveKey = 'reportToolManagerWorkspaceV1';
        this.state = {
            reports: [], // Array of { id, filename, data }
            nextId: 1
        };
        
        // Bind methods
        this.handleIncomingReport = this.handleIncomingReport.bind(this);
    }

    async init() {
        this.cacheElements();
        await this.loadAutosave();

        if (!this.elements.reportDate.value) {
            this.elements.reportDate.value = new Date().toISOString().split('T')[0];
        }
        
        this.setupEventListeners();
        this.updateUI();
        
        // Setup WebRTC listener
        console.log('[P2P-TEST] Manager setup WebRTC listener');
        this.webRTC.api.onReceive.add(this.handleIncomingReport, this);
        
        // Show Room ID
        if (location.hash) {
            console.log(`[P2P-TEST] Manager found Room ID: ${location.hash}`);
            document.getElementById('room-id-display').textContent = `Room ID: ${location.hash} (Share this with peers)`;
        }
    }

    cacheElements() {
        this.elements = {
            dropZone: document.getElementById('drop-zone'),
            fileInput: document.getElementById('file-input'),
            fileList: document.getElementById('file-list'),
            fileCount: document.getElementById('file-count'),
            emptyState: document.getElementById('empty-state'),
            reportPreview: document.getElementById('report-preview'),
            reportCardsContainer: document.getElementById('report-cards-container'),
            exportSection: document.getElementById('export-section'),
            reportControls: document.getElementById('report-controls'),
            consolidatedTitle: document.getElementById('consolidated-title'),
            reportDate: document.getElementById('report-date'),
            clearAllBtn: document.getElementById('clear-all-btn'),
            globalClientInput: document.getElementById('global-client-input'),
            applyGlobalClientBtn: document.getElementById('apply-global-client-btn')
        };
    }

    setupEventListeners() {
        // File Upload Interactions
        this.elements.dropZone.addEventListener('click', () => this.elements.fileInput.click());
        
        this.elements.dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.elements.dropZone.classList.add('dragover');
        });
        
        this.elements.dropZone.addEventListener('dragleave', () => {
            this.elements.dropZone.classList.remove('dragover');
        });
        
        this.elements.dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            this.elements.dropZone.classList.remove('dragover');
            this.handleFiles(e.dataTransfer.files);
        });
        
        this.elements.fileInput.addEventListener('change', (e) => {
            this.handleFiles(e.target.files);
            this.elements.fileInput.value = ''; // Reset input
        });

        // Export Buttons
        document.getElementById('export-html-btn').addEventListener('click', () => this.exportHTML());
        document.getElementById('export-json-btn').addEventListener('click', () => this.exportJSON());
        document.getElementById('export-text-btn').addEventListener('click', () => this.exportText());
        
        // Clear All
        this.elements.clearAllBtn.addEventListener('click', () => {
            if(this.state.reports.length > 0 && confirm('Are you sure you want to clear all reports? This cannot be undone.')) {
                this.state.reports = [];
                removePersistentItem(this.autosaveKey);
                this.updateUI();
            }
        });

        // Global Client
        this.elements.applyGlobalClientBtn.addEventListener('click', () => this.applyGlobalClient());
        this.elements.consolidatedTitle.addEventListener('input', () => this.schedulePersist());
        this.elements.reportDate.addEventListener('change', () => this.schedulePersist());
        this.elements.globalClientInput.addEventListener('input', () => this.schedulePersist());

        // Event Delegation for Dynamic Elements
        
        // File List Delegation
        this.elements.fileList.addEventListener('click', (e) => {
            if (e.target.closest('.remove-file')) {
                const id = parseInt(e.target.closest('.remove-file').dataset.id);
                this.removeReport(id);
            }
        });

        // Report Cards Delegation
        this.elements.reportCardsContainer.addEventListener('click', (e) => {
            // Toggle Card
            if (e.target.closest('.card-header') && !e.target.closest('.card-actions')) {
                const card = e.target.closest('.report-card');
                const id = parseInt(card.dataset.id);
                this.toggleCard(id);
            }
            
            // Delete Report Button
            if (e.target.closest('.delete-report-btn')) {
                const id = parseInt(e.target.closest('.delete-report-btn').dataset.id);
                this.removeReport(id);
            }
            
            // Apply Author Client
            if (e.target.closest('.apply-author-client-btn')) {
                const id = parseInt(e.target.closest('.apply-author-client-btn').dataset.id);
                this.applyAuthorClient(id);
            }
        });

        // Report Cards Input Delegation
        this.elements.reportCardsContainer.addEventListener('input', (e) => {
            if (e.target.classList.contains('client-input')) {
                const reportId = parseInt(e.target.dataset.reportId);
                const taskIndex = parseInt(e.target.dataset.taskIndex);
                this.updateTaskClient(reportId, taskIndex, e.target.value);
            }
        });
    }

    handleIncomingReport(dataPack) {
        if (dataPack.elID === 'report-submission') {
            try {
                const data = JSON.parse(dataPack.message);
                console.log('Manager received report:', data);
                // Ensure data structure is compatible
                if (!data.tasks && data.content) {
                    // Convert simple text report to tasks format if needed, but assuming JSON report structure
                }
                const filename = `${data.reportAuthor || 'Unknown'} - ${data.reportDate || 'No Date'}.json`;
                this.addReport(filename, data);
            } catch (e) {
                console.error('Failed to parse incoming report', e);
            }
        }
    }

    // Global Operations
    applyGlobalClient() {
        const clientName = this.elements.globalClientInput.value.trim();
        if(!clientName) {
            alert('Please enter a client name.');
            return;
        }
        
        if(confirm(`Set client to "${clientName}" for ALL tasks in ALL reports?`)) {
            this.state.reports.forEach(report => {
                report.data.tasks.forEach(task => {
                    task.client = clientName;
                });
            });
            this.updateUI();
        }
    }

    applyAuthorClient(reportId) {
        const inputId = `author-client-${reportId}`;
        const clientName = document.getElementById(inputId).value.trim();
        
        if(!clientName) {
            alert('Please enter a client name.');
            return;
        }
        
        const report = this.state.reports.find(r => r.id === reportId);
        if(report) {
            report.data.tasks.forEach(task => {
                task.client = clientName;
            });
            this.updateUI(); // Re-render to show updated values
        }
    }

    // File Handling
    handleFiles(fileList) {
        Array.from(fileList).forEach(file => {
            if (file.type === "application/json" || file.name.endsWith('.json')) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    try {
                        const data = JSON.parse(e.target.result);
                        this.addReport(file.name, data);
                    } catch (err) {
                        alert(`Error parsing ${file.name}: Invalid JSON`);
                    }
                };
                reader.readAsText(file);
            } else {
                alert(`Skipped ${file.name}: Not a JSON file`);
            }
        });
    }

    addReport(filename, data) {
        // Basic validation
        if (!data.tasks || !Array.isArray(data.tasks)) {
            alert(`Error in ${filename}: Missing 'tasks' array`);
            return;
        }

        // Transform tasks to include client field (default to category or empty)
        const tasksWithClient = data.tasks.map(task => ({
            ...task,
            client: task.client || '' // Initialize empty client or preserve existing
        }));
        
        // Update data tasks
        data.tasks = tasksWithClient;

        const report = {
            id: this.state.nextId++,
            filename: filename,
            data: data,
            isOpen: false
        };

        this.state.reports.push(report);
        this.updateUI();
        this.schedulePersist();
    }

    removeReport(id) {
        if(confirm('Remove this report?')) {
            this.state.reports = this.state.reports.filter(r => r.id !== id);
            this.updateUI();
            this.schedulePersist();
        }
    }

    toggleCard(id) {
        const report = this.state.reports.find(r => r.id === id);
        if (report) {
            report.isOpen = !report.isOpen;
            this.updateUI();
        }
    }

    updateTaskClient(reportId, taskIndex, value) {
        const report = this.state.reports.find(r => r.id === reportId);
        if (report && report.data.tasks[taskIndex]) {
            report.data.tasks[taskIndex].client = value;
            this.schedulePersist();
        }
    }

    // UI Updates
    updateUI() {
        // Update counts
        this.elements.fileCount.textContent = this.state.reports.length;

        // Toggle visibility
        if (this.state.reports.length === 0) {
            this.elements.emptyState.classList.remove('hidden');
            this.elements.reportPreview.classList.add('hidden');
            this.elements.exportSection.classList.add('hidden');
            this.elements.reportControls.classList.add('hidden');
        } else {
            this.elements.emptyState.classList.add('hidden');
            this.elements.reportPreview.classList.remove('hidden');
            this.elements.exportSection.classList.remove('hidden');
            this.elements.reportControls.classList.remove('hidden');
        }

        this.renderFileList();
        this.renderReportCards();
    }

    renderFileList() {
        this.elements.fileList.innerHTML = '';
        this.state.reports.forEach(report => {
            const li = document.createElement('li');
            li.className = 'file-item';
            li.innerHTML = `
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span style="font-weight: 500;">${report.data.reportAuthor || 'Unknown'}</span>
                    <span style="color: #999; font-size: 0.85em;">(${report.data.tasks.length} tasks)</span>
                </div>
                <button class="remove-file btn-icon" data-id="${report.id}" title="Remove">✕</button>
            `;
            this.elements.fileList.appendChild(li);
        });
    }

    renderReportCards() {
        this.elements.reportCardsContainer.innerHTML = '';
        
        this.state.reports.forEach(report => {
            const card = document.createElement('div');
            card.className = `report-card ${report.isOpen ? 'open' : ''}`;
            card.dataset.id = report.id;
            
            // Calculate time metrics
            let totalMinutes = 0;
            report.data.tasks.forEach(task => {
                const mins = this.parseTimeframe(task.timeframe);
                totalMinutes += mins;
            });
            
            const hours = Math.floor(totalMinutes / 60);
            const mins = totalMinutes % 60;
            const timeString = `${hours}h ${mins > 0 ? mins + 'm' : ''}`;
            
            let timeClass = 'normal';
            if (hours < 6) timeClass = 'free';
            if (hours > 8) timeClass = 'overtime';

            const taskRows = report.data.tasks.map((task, index) => `
                <tr>
                    <td>
                        <div style="font-weight: 600;">${task.name}</div>
                        <div style="color: #666; font-size: 0.9em; margin-top: 2px;">${task.description}</div>
                    </td>
                    <td style="white-space: nowrap;">${task.timeframe}</td>
                    <td>${task.category}</td>
                    <td>${task.product || '-'}</td>
                    <td>
                        <input type="text" class="client-input" 
                            data-report-id="${report.id}" 
                            data-task-index="${index}"
                            value="${task.client || ''}" 
                            placeholder="Client Name">
                    </td>
                </tr>
            `).join('');

            card.innerHTML = `
                <div class="card-header">
                    <div class="card-title-group">
                        <span class="card-toggle">▼</span>
                        <div>
                            <div class="employee-name">${report.data.reportAuthor || 'Unknown'}</div>
                            <div class="report-date">${report.data.reportDate || 'No Date'}</div>
                        </div>
                    </div>
                    <div class="time-metrics">
                         <span class="time-badge ${timeClass}">${timeString}</span>
                    </div>
                    <div class="card-actions">
                         <button class="delete-report-btn btn btn-danger btn-small" data-id="${report.id}">Delete</button>
                    </div>
                </div>
                <div class="card-body">
                    <div style="margin-bottom: 15px; display: flex; gap: 10px; align-items: center; background: #f0f0f0; padding: 10px; border-radius: 4px;">
                        <span style="font-weight: 600;">Set Client for this Report:</span>
                        <input type="text" id="author-client-${report.id}" placeholder="Client Name" style="flex: 1; padding: 5px;">
                        <button class="apply-author-client-btn btn btn-primary btn-small" data-id="${report.id}">Apply</button>
                    </div>

                    <table class="report-table">
                        <thead>
                            <tr>
                                <th style="width: 35%;">Task</th>
                                <th style="width: 15%;">Time</th>
                                <th style="width: 15%;">Category</th>
                                <th style="width: 15%;">Product</th>
                                <th style="width: 20%;">Client</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${taskRows}
                        </tbody>
                    </table>
                    ${report.data.additionalNotes ? `
                        <div style="margin-top: 20px; padding: 15px; background-color: #fff; border: 1px solid #eee; border-radius: 4px;">
                            <h4 style="margin-top: 0; color: #2c3e50;">Additional Notes</h4>
                            <p style="margin-bottom: 0;">${report.data.additionalNotes}</p>
                        </div>
                    ` : ''}
                </div>
            `;
            
            this.elements.reportCardsContainer.appendChild(card);
        });
    }

    parseTimeframe(timeframe) {
        if (!timeframe) return 0;
        
        let minutes = 0;
        if (timeframe.includes('minute')) {
            minutes = parseInt(timeframe) || 0;
        } else if (timeframe.includes('hour')) {
            minutes = (parseFloat(timeframe) || 0) * 60;
        } else if (timeframe.includes('day')) {
            minutes = (parseFloat(timeframe) || 0) * 8 * 60; // Assuming 8h work day
        } else if (timeframe.includes('week')) {
            minutes = (parseFloat(timeframe) || 0) * 40 * 60; // Assuming 40h work week
        }
        
        return minutes;
    }

    // Persistence
    schedulePersist() {
        if (this.persistTimer) window.clearTimeout(this.persistTimer);
        this.persistTimer = window.setTimeout(() => {
            this.saveAutosave();
        }, 1000);
    }

    async saveAutosave() {
        const data = {
            reports: this.state.reports,
            nextId: this.state.nextId,
            consolidatedTitle: this.elements.consolidatedTitle.value,
            reportDate: this.elements.reportDate.value,
            globalClient: this.elements.globalClientInput.value
        };
        await setPersistentItem(this.autosaveKey, JSON.stringify(data));
    }

    async loadAutosave() {
        const raw = await getPersistentItem(this.autosaveKey);
        if (raw) {
            try {
                const data = JSON.parse(raw);
                this.state.reports = data.reports || [];
                this.state.nextId = data.nextId || 1;
                
                if (data.consolidatedTitle) this.elements.consolidatedTitle.value = data.consolidatedTitle;
                if (data.reportDate) this.elements.reportDate.value = data.reportDate;
                if (data.globalClient) this.elements.globalClientInput.value = data.globalClient;
            } catch (e) {
                console.error('Failed to load autosave', e);
            }
        }
    }

    // Exports
    exportHTML() {
        if (this.state.reports.length === 0) return alert('No reports to export');

        const title = this.elements.consolidatedTitle.value;
        const date = this.elements.reportDate.value;
        
        // Group tasks by Author
        let html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>${title}</title>
            <style>
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; color: #333; }
                h1 { color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; }
                .meta { color: #7f8c8d; margin-bottom: 30px; }
                .report-section { margin-bottom: 40px; background: #fff; border-radius: 5px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); overflow: hidden; }
                .report-header { background: #f8f9fa; padding: 15px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center; }
                .author-name { font-weight: bold; font-size: 1.2em; color: #2c3e50; }
                table { width: 100%; border-collapse: collapse; }
                th, td { padding: 12px 15px; text-align: left; border-bottom: 1px solid #eee; }
                th { background-color: #f1f2f6; font-weight: 600; color: #555; }
                .client-tag { display: inline-block; background: #e8f4fd; color: #3498db; padding: 2px 8px; border-radius: 12px; font-size: 0.85em; font-weight: 600; }
                .notes { padding: 15px; background: #fff8e1; border-top: 1px solid #ffe0b2; color: #795548; }
            </style>
        </head>
        <body>
            <h1>${title}</h1>
            <div class="meta">Generated on ${date} | Total Reports: ${this.state.reports.length}</div>
        `;

        this.state.reports.forEach(report => {
            html += `
            <div class="report-section">
                <div class="report-header">
                    <span class="author-name">${report.data.reportAuthor}</span>
                    <span>${report.data.reportDate}</span>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>Client</th>
                            <th>Product</th>
                            <th>Category</th>
                            <th>Task</th>
                            <th>Time</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            report.data.tasks.forEach(task => {
                html += `
                        <tr>
                            <td>${task.client ? `<span class="client-tag">${task.client}</span>` : '-'}</td>
                            <td>${task.product || '-'}</td>
                            <td>${task.category}</td>
                            <td>
                                <strong>${task.name}</strong><br>
                                <span style="color: #666; font-size: 0.9em;">${task.description}</span>
                            </td>
                            <td>${task.timeframe}</td>
                        </tr>
                `;
            });

            html += `
                    </tbody>
                </table>
                ${report.data.additionalNotes ? `<div class="notes"><strong>Notes:</strong> ${report.data.additionalNotes}</div>` : ''}
            </div>
            `;
        });

        html += `</body></html>`;
        
        downloadFile(`${title.replace(/\s+/g, '_')}.html`, html, 'text/html');
    }

    exportJSON() {
        if (this.state.reports.length === 0) return alert('No reports to export');
        
        const exportData = {
            title: this.elements.consolidatedTitle.value,
            date: this.elements.reportDate.value,
            generatedAt: new Date().toISOString(),
            reports: this.state.reports.map(r => r.data)
        };
        
        downloadFile(`${this.elements.consolidatedTitle.value.replace(/\s+/g, '_')}.json`, JSON.stringify(exportData, null, 2), 'application/json');
    }

    exportText() {
        if (this.state.reports.length === 0) return alert('No reports to export');
        
        let text = `${this.elements.consolidatedTitle.value}\nDate: ${this.elements.reportDate.value}\n\n`;
        text += `================================================\n\n`;

        this.state.reports.forEach(report => {
            text += `REPORT: ${report.data.reportAuthor} (${report.data.reportDate})\n`;
            text += `------------------------------------------------\n`;
            
            report.data.tasks.forEach(task => {
                text += `• ${task.name} (${task.timeframe})\n`;
                if(task.client) text += `  Client: ${task.client}\n`;
                if(task.product) text += `  Product: ${task.product}\n`;
                text += `  Details: ${task.description}\n\n`;
            });
            
            if(report.data.additionalNotes) {
                text += `NOTES: ${report.data.additionalNotes}\n`;
            }
            text += `\n`;
        });
        
        downloadFile(`${this.elements.consolidatedTitle.value.replace(/\s+/g, '_')}.txt`, text, 'text/plain');
    }
}
