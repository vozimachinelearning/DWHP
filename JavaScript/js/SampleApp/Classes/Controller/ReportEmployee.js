/*jshint esnext: true */

import { downloadFile, formatDate, getPersistentItem, setPersistentItem } from 'SampleApp/Classes/Controller/ReportUtils.js';

export class ReportEmployee {
    constructor(webRTC) {
        this.webRTC = webRTC;
        this.metaKey = 'reportCreatorMetaV1';
        this.tasksKey = 'reportCreatorTasks';
        this.stateKey = 'reportCreatorState';
        this.historyKey = 'reportCreatorHistory';

        // Default standard tasks
        this.defaultTasks = [
            { id: 1, name: "Code Review", description: "Review pull requests and provide feedback", timeframe: "1 hour", category: "Development" },
            { id: 2, name: "Unit Testing", description: "Write and execute unit tests for new features", timeframe: "2 hours", category: "Testing" },
            { id: 3, name: "Documentation", description: "Update project documentation and API references", timeframe: "1 hour", category: "Documentation" },
            { id: 4, name: "Team Meeting", description: "Daily standup meeting with the development team", timeframe: "30 minutes", category: "Meetings" },
            { id: 5, name: "Bug Fixing", description: "Investigate and fix reported bugs", timeframe: "4 hours", category: "Development" },
            { id: 6, name: "Deployment", description: "Deploy application to staging environment", timeframe: "1 hour", category: "DevOps" },
            { id: 7, name: "Performance Testing", description: "Run performance tests and analyze results", timeframe: "2 hours", category: "Testing" },
            { id: 8, name: "Client Demo", description: "Demonstrate new features to the client", timeframe: "1 hour", category: "Meetings" }
        ];

        this.state = {
            tasks: [],
            reportTasks: [],
            history: [],
            nextTaskId: 9,
            editingTaskId: null,
            dataLoaded: false,
            isWeeklySummary: false
        };
    }

    async init() {
        this.cacheElements();
        
        // Set today's date as default
        const today = new Date().toISOString().split('T')[0];
        this.elements.reportDate.value = today;
        this.elements.previewDate.textContent = formatDate(today);

        await this.loadMetaFromStorage(today);
        await this.loadTasksFromStorage();
        
        this.setupEventListeners();
        
        // Render initial state
        this.renderTaskSelect();
        this.renderStandardTasks();
        this.renderReportTasks();
        this.updateReportPreview();
        this.renderHistory();

        // Check connection
        if (this.webRTC.connection.getAllParticipants().length > 0) {
            console.log('[P2P-TEST] Employee already connected to Manager on init');
            document.getElementById('connection-status').textContent = "Connected to Manager";
            document.getElementById('connection-status').style.color = "#2ecc71";
        } else {
             console.log('[P2P-TEST] Employee waiting for connection...');
        }
    }

    cacheElements() {
        this.elements = {
            taskSelect: document.getElementById('task-select'),
            standardTasksList: document.getElementById('standard-tasks'),
            reportTasksList: document.getElementById('report-tasks'),
            emptyReportMessage: document.getElementById('empty-report-message'),
            reportPreview: document.getElementById('report-preview'),
            previewTitle: document.getElementById('preview-title'),
            previewMeta: document.getElementById('preview-meta'),
            previewDate: document.getElementById('preview-date'),
            previewTasks: document.getElementById('preview-tasks'),
            previewNotes: document.getElementById('preview-notes'),
            previewNotesContent: document.getElementById('preview-notes-content'),
            reportTitle: document.getElementById('report-title'),
            reportAuthor: document.getElementById('report-author'),
            reportDate: document.getElementById('report-date'),
            additionalNotes: document.getElementById('additional-notes'),
            taskName: document.getElementById('task-name'),
            taskDescription: document.getElementById('task-description'),
            taskTimeframe: document.getElementById('task-timeframe'),
            taskCategory: document.getElementById('task-category'),
            taskProduct: document.getElementById('task-product'),
            statusMessage: document.getElementById('status-message'),
            historyList: document.getElementById('history-list'),
            historySearch: document.getElementById('history-search'),
            clearHistoryBtn: document.getElementById('clear-history-btn'),
            generateWeeklyBtn: document.getElementById('generate-weekly-btn'),
            autoSaveJson: document.getElementById('auto-save-json'),
            tabs: document.querySelectorAll('.tab'),
            tabContents: document.querySelectorAll('.tab-content')
        };
    }

    setupEventListeners() {
        // Tab switching
        this.elements.tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const tabId = tab.getAttribute('data-tab');
                this.switchTab(tabId);
            });
        });
        
        // Task management
        document.getElementById('add-task-btn').addEventListener('click', () => this.addTaskToReport());
        document.getElementById('save-task-btn').addEventListener('click', () => this.saveStandardTask());
        document.getElementById('cancel-edit-btn').addEventListener('click', () => this.cancelEditTask());
        document.getElementById('reset-tasks-btn').addEventListener('click', () => {
            if(confirm('Reset all standard tasks to default?')) {
                this.state.tasks = JSON.parse(JSON.stringify(this.defaultTasks));
                this.state.nextTaskId = 9;
                this.saveTasksToStorage();
                this.renderTaskSelect();
                this.renderStandardTasks();
            }
        });

        // Report inputs
        this.elements.reportTitle.addEventListener('input', () => {
            this.elements.previewTitle.textContent = this.elements.reportTitle.value || 'Weekly Status Report';
            this.scheduleMetaPersist();
        });
        
        this.elements.reportAuthor.addEventListener('input', () => {
            this.updatePreviewMeta();
            this.scheduleMetaPersist();
        });
        
        this.elements.reportDate.addEventListener('input', () => {
            this.elements.previewDate.textContent = formatDate(this.elements.reportDate.value);
            this.updatePreviewMeta();
            this.scheduleMetaPersist();
        });
        
        this.elements.additionalNotes.addEventListener('input', () => {
            this.updateReportPreview();
            this.scheduleMetaPersist();
        });

        this.elements.autoSaveJson.addEventListener('change', () => this.scheduleMetaPersist());

        // History
        this.elements.historySearch.addEventListener('input', (e) => this.filterHistory(e.target.value));
        this.elements.clearHistoryBtn.addEventListener('click', () => this.clearHistory());
        this.elements.generateWeeklyBtn.addEventListener('click', () => this.generateWeeklySummary());

        // Exports
        document.getElementById('send-to-manager').addEventListener('click', () => this.sendToManager());
        document.getElementById('save-history').addEventListener('click', () => this.saveToHistory());
        document.getElementById('export-html').addEventListener('click', () => this.exportHTML());
        document.getElementById('export-json').addEventListener('click', () => this.exportJSON());

        // List delegations
        this.elements.reportTasksList.addEventListener('click', (e) => {
            if(e.target.closest('.remove-task-btn')) {
                const index = parseInt(e.target.closest('.remove-task-btn').dataset.index);
                this.removeTaskFromReport(index);
            }
        });

        this.elements.standardTasksList.addEventListener('click', (e) => {
            if(e.target.closest('.edit-std-task-btn')) {
                const id = parseInt(e.target.closest('.edit-std-task-btn').dataset.id);
                this.editStandardTask(id);
            } else if(e.target.closest('.delete-std-task-btn')) {
                const id = parseInt(e.target.closest('.delete-std-task-btn').dataset.id);
                this.deleteStandardTask(id);
            } else if(e.target.closest('.add-std-task-btn')) {
                const id = parseInt(e.target.closest('.add-std-task-btn').dataset.id);
                this.addTaskById(id);
            }
        });
    }

    // Logic methods...
    switchTab(tabId) {
        this.elements.tabs.forEach(t => t.classList.remove('active'));
        this.elements.tabContents.forEach(c => c.classList.remove('active'));
        
        document.querySelector(`.tab[data-tab="${tabId}"]`).classList.add('active');
        document.getElementById(`${tabId}-tab`).classList.add('active');
    }

    updatePreviewMeta() {
        const author = this.elements.reportAuthor.value || 'John Doe';
        const dateStr = this.elements.previewDate.textContent;
        this.elements.previewMeta.textContent = `Author: ${author} | Date: ${dateStr}`;
    }

    addTaskToReport() {
        const select = this.elements.taskSelect;
        const taskId = parseInt(select.value);
        if (!taskId) return;
        this.addTaskById(taskId);
    }

    addTaskById(taskId) {
        const task = this.state.tasks.find(t => t.id === taskId);
        if (task) {
            this.state.reportTasks.push({...task}); // Clone
            this.renderReportTasks();
            this.updateReportPreview();
            this.saveTasksToStorage();
        }
    }

    removeTaskFromReport(index) {
        this.state.reportTasks.splice(index, 1);
        this.renderReportTasks();
        this.updateReportPreview();
        this.saveTasksToStorage();
    }

    // Rendering
    renderTaskSelect() {
        const select = this.elements.taskSelect;
        select.innerHTML = '<option value="">-- Select a task --</option>';
        this.state.tasks.forEach(task => {
            const option = document.createElement('option');
            option.value = task.id;
            option.textContent = task.name;
            select.appendChild(option);
        });
    }

    renderStandardTasks() {
        const list = this.elements.standardTasksList;
        list.innerHTML = '';
        this.state.tasks.forEach(task => {
            const li = document.createElement('li');
            li.className = 'task-item';
            li.innerHTML = `
                <div class="task-info">
                    <div class="task-name">${task.name} <span style="font-weight:normal; font-size:0.85em; background:#eee; padding:2px 5px; border-radius:3px; margin-left:5px;">${task.category}</span></div>
                    <div class="task-description">${task.description}</div>
                    <div class="task-timeframe">Timeframe: ${task.timeframe} ${task.product ? `| Product: ${task.product}` : ''}</div>
                </div>
                <div class="task-actions">
                    <button class="add-std-task-btn btn btn-success btn-small" data-id="${task.id}">Add</button>
                    <button class="edit-std-task-btn btn btn-warning btn-small" data-id="${task.id}">Edit</button>
                    <button class="delete-std-task-btn btn btn-danger btn-small" data-id="${task.id}">Delete</button>
                </div>
            `;
            list.appendChild(li);
        });
    }

    renderReportTasks() {
        const list = this.elements.reportTasksList;
        list.innerHTML = '';
        
        if (this.state.reportTasks.length === 0) {
            this.elements.emptyReportMessage.classList.remove('hidden');
        } else {
            this.elements.emptyReportMessage.classList.add('hidden');
            this.state.reportTasks.forEach((task, index) => {
                const li = document.createElement('li');
                li.className = 'task-item';
                li.innerHTML = `
                    <div class="task-info">
                        <div class="task-name">${task.name}</div>
                        <div class="task-description">${task.description}</div>
                        <div class="task-timeframe">${task.timeframe}</div>
                    </div>
                    <button class="remove-task-btn btn btn-danger btn-small" data-index="${index}">Remove</button>
                `;
                list.appendChild(li);
            });
        }
    }

    updateReportPreview() {
        const container = this.elements.previewTasks;
        container.innerHTML = '';
        
        if (this.state.reportTasks.length === 0) {
            container.innerHTML = '<p>No tasks added yet.</p>';
        } else {
            this.state.reportTasks.forEach(task => {
                const div = document.createElement('div');
                div.className = 'bullet-point';
                div.innerHTML = `<strong>${task.name}</strong> (${task.timeframe}): ${task.description}`;
                container.appendChild(div);
            });
        }

        const notes = this.elements.additionalNotes.value;
        if (notes) {
            this.elements.previewNotes.classList.remove('hidden');
            this.elements.previewNotesContent.textContent = notes;
        } else {
            this.elements.previewNotes.classList.add('hidden');
        }
    }

    // Storage logic
    async loadTasksFromStorage() {
        const savedTasks = await getPersistentItem(this.tasksKey);
        const savedState = await getPersistentItem(this.stateKey);
        const savedHistory = await getPersistentItem(this.historyKey);
        
        if (savedTasks) {
            this.state.tasks = JSON.parse(savedTasks);
            this.state.dataLoaded = true;
        } else {
            this.state.tasks = JSON.parse(JSON.stringify(this.defaultTasks));
            this.state.dataLoaded = false;
        }
        
        if (savedState) {
            const parsedState = JSON.parse(savedState);
            this.state.nextTaskId = parsedState.nextTaskId || this.state.nextTaskId;
            this.state.reportTasks = parsedState.reportTasks || [];
            this.state.isWeeklySummary = parsedState.isWeeklySummary || false;
        }

        if (savedHistory && savedHistory !== "undefined") {
            try {
                this.state.history = JSON.parse(savedHistory);
            } catch (e) {
                this.state.history = [];
            }
        }
    }

    async persistTasksToStorage() {
        await setPersistentItem(this.tasksKey, JSON.stringify(this.state.tasks));
        await setPersistentItem(this.stateKey, JSON.stringify({
            nextTaskId: this.state.nextTaskId,
            reportTasks: this.state.reportTasks,
            isWeeklySummary: this.state.isWeeklySummary
        }));
        await setPersistentItem(this.historyKey, JSON.stringify(this.state.history));
    }

    scheduleTasksPersist() {
        if (this.tasksPersistTimer) window.clearTimeout(this.tasksPersistTimer);
        this.tasksPersistTimer = window.setTimeout(() => {
            this.persistTasksToStorage();
        }, 500);
    }
    
    saveTasksToStorage() {
        this.scheduleTasksPersist();
    }

    async loadMetaFromStorage(fallbackDate) {
        const raw = await getPersistentItem(this.metaKey);
        if (!raw) {
            this.elements.reportDate.value = fallbackDate;
            return;
        }
        try {
            const parsed = JSON.parse(raw);
            if (parsed.reportTitle) this.elements.reportTitle.value = parsed.reportTitle;
            if (parsed.reportAuthor) this.elements.reportAuthor.value = parsed.reportAuthor;
            if (parsed.reportDate) this.elements.reportDate.value = parsed.reportDate;
            if (parsed.additionalNotes) this.elements.additionalNotes.value = parsed.additionalNotes;
            if (parsed.autoSaveJson) this.elements.autoSaveJson.checked = parsed.autoSaveJson;
        } catch (e) {
            this.elements.reportDate.value = fallbackDate;
        }
    }

    scheduleMetaPersist() {
        if (this.metaPersistTimer) window.clearTimeout(this.metaPersistTimer);
        this.metaPersistTimer = window.setTimeout(() => {
            const payload = {
                reportTitle: this.elements.reportTitle.value,
                reportAuthor: this.elements.reportAuthor.value,
                reportDate: this.elements.reportDate.value,
                additionalNotes: this.elements.additionalNotes.value,
                autoSaveJson: !!this.elements.autoSaveJson.checked
            };
            setPersistentItem(this.metaKey, JSON.stringify(payload));
        }, 500);
    }

    // Actions
    sendToManager() {
        if (this.state.reportTasks.length === 0) return alert('Report is empty!');

        const reportData = {
            reportTitle: this.elements.reportTitle.value,
            reportAuthor: this.elements.reportAuthor.value,
            reportDate: this.elements.reportDate.value,
            additionalNotes: this.elements.additionalNotes.value,
            tasks: this.state.reportTasks,
            sentAt: new Date().toISOString()
        };

        const message = JSON.stringify(reportData);
        this.webRTC.api.sendEvent(message, 'report-submission');
        alert('Report sent to Manager!');
        
        // Also save to history
        this.saveToHistory(false);
    }

    saveToHistory(showAlert = true) {
        if (this.state.reportTasks.length === 0) return showAlert && alert('Report is empty!');

        const report = {
            id: Date.now(),
            title: this.elements.reportTitle.value,
            author: this.elements.reportAuthor.value,
            date: this.elements.reportDate.value,
            tasks: [...this.state.reportTasks],
            notes: this.elements.additionalNotes.value
        };

        this.state.history.unshift(report);
        this.renderHistory();
        this.saveTasksToStorage();
        
        if (this.elements.autoSaveJson.checked) {
            this.exportJSON();
        }

        if (showAlert) alert('Report saved to history!');
    }

    renderHistory() {
        const list = this.elements.historyList;
        list.innerHTML = '';
        if (this.state.history.length === 0) {
            list.innerHTML = '<li class="task-item">No history found.</li>';
            return;
        }
        
        this.state.history.forEach(item => {
            const li = document.createElement('li');
            li.className = 'task-item';
            li.innerHTML = `
                <div class="task-info">
                    <div class="task-name">${item.title}</div>
                    <div class="task-timeframe">${item.date} | ${item.tasks.length} tasks</div>
                </div>
            `;
            list.appendChild(li);
        });
    }
    
    exportJSON() {
        const reportData = {
            reportTitle: this.elements.reportTitle.value,
            reportAuthor: this.elements.reportAuthor.value,
            reportDate: this.elements.reportDate.value,
            additionalNotes: this.elements.additionalNotes.value,
            tasks: this.state.reportTasks
        };
        downloadFile(`${this.elements.reportTitle.value.replace(/\s+/g, '_')}.json`, JSON.stringify(reportData, null, 2), 'application/json');
    }
    
    exportHTML() {
        // Simple HTML export
        let html = `<h1>${this.elements.reportTitle.value}</h1>`;
        // ... implementation similar to manager ...
        downloadFile('report.html', html, 'text/html');
    }
    
    // ... Implement other helpers as needed (edit, delete standard tasks, etc)
    saveStandardTask() {
        const name = this.elements.taskName.value;
        if(!name) return;
        
        const newTask = {
            id: this.state.editingTaskId || this.state.nextTaskId++,
            name: name,
            description: this.elements.taskDescription.value,
            timeframe: this.elements.taskTimeframe.value,
            category: this.elements.taskCategory.value,
            product: this.elements.taskProduct.value
        };
        
        if(this.state.editingTaskId) {
            const index = this.state.tasks.findIndex(t => t.id === this.state.editingTaskId);
            if(index !== -1) this.state.tasks[index] = newTask;
            this.state.editingTaskId = null;
            document.getElementById('cancel-edit-btn').classList.add('hidden');
            this.elements.tabs[0].click(); // Switch back
        } else {
            this.state.tasks.push(newTask);
        }
        
        this.saveTasksToStorage();
        this.renderTaskSelect();
        this.renderStandardTasks();
        
        // Reset form
        this.elements.taskName.value = '';
        this.elements.taskDescription.value = '';
        this.elements.taskCategory.value = '';
        this.elements.taskProduct.value = '';
    }
}
