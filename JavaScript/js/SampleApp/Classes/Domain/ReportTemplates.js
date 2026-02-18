/*jshint esnext: true */

export const LOGIN_TEMPLATE = `
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; background-color: #f4f7f6; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
        <div style="background: white; padding: 40px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); text-align: center; max-width: 400px; width: 100%;">
            <h1 style="color: #2c3e50; margin-bottom: 30px;">Peer Report System</h1>
            
            <div id="manager-section" style="margin-bottom: 30px;">
                <button id="create-session-btn" style="background-color: #3498db; color: white; border: none; padding: 12px 24px; border-radius: 5px; font-size: 16px; cursor: pointer; width: 100%; transition: background-color 0.3s;">
                    Create New Session (Manager)
                </button>
                <p style="color: #7f8c8d; font-size: 0.9em; margin-top: 10px;">Start a new room and invite your team.</p>
            </div>

            <div style="border-top: 1px solid #eee; margin: 20px 0; position: relative;">
                <span style="background: white; padding: 0 10px; color: #95a5a6; position: absolute; top: -10px; left: 50%; transform: translateX(-50%);">OR</span>
            </div>

            <div id="employee-section">
                <input type="text" id="session-key-input" placeholder="Enter Session Key" style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 5px; margin-bottom: 10px; box-sizing: border-box;">
                <button id="join-session-btn" style="background-color: #2ecc71; color: white; border: none; padding: 12px 24px; border-radius: 5px; font-size: 16px; cursor: pointer; width: 100%; transition: background-color 0.3s;">
                    Join Session (Employee)
                </button>
            </div>
        </div>
    </div>
`;

export const MANAGER_TEMPLATE = `
    <div class="container">
        <header>
            <div class="header-inner">
                <div>
                    <h1>Manager Report Compiler</h1>
                    <p>Consolidate team status reports into a single formatted document</p>
                    <p id="room-id-display" style="font-size: 0.8em; color: #aab7c4; margin-top: 5px;">Waiting for connection...</p>
                </div>
                <div class="header-controls">
                    <button id="clear-all-btn" class="btn btn-danger btn-small">Clear All</button>
                </div>
            </div>
        </header>
        
        <div class="app-container">
            <div class="sidebar">
                <div class="section">
                    <h3 class="section-title">Upload Reports</h3>
                    <div id="drop-zone" class="upload-area">
                        <div class="upload-icon">📂</div>
                        <p>Drag & Drop JSON files here<br>or wait for peers to send</p>
                        <input type="file" id="file-input" multiple accept=".json" class="hidden">
                    </div>
                </div>
                
                <div class="section" style="flex: 1; display: flex; flex-direction: column;">
                    <h3 class="section-title">Loaded Reports (<span id="file-count">0</span>)</h3>
                    <div style="flex: 1; overflow-y: auto;">
                        <ul id="file-list" class="file-list"></ul>
                    </div>
                </div>
            </div>
            
            <div class="main-content">
                <div class="section">
                    <h3 class="section-title">Consolidated Report Preview</h3>
                    
                    <div id="report-controls" class="hidden">
                        <div class="form-group" style="margin-bottom: 20px; display: flex; flex-wrap: wrap; gap: 20px; align-items: center; background-color: #f8f9fa; padding: 15px; border-radius: 8px; border: 1px solid #eaeaea;">
                            <div style="flex: 1; min-width: 250px;">
                                <label style="font-weight: 600; display: block; margin-bottom: 5px;">Consolidated Report Title:</label>
                                <input type="text" id="consolidated-title" value="Team Weekly Status Report" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                            </div>
                            <div>
                                <label style="font-weight: 600; display: block; margin-bottom: 5px;">Date:</label>
                                <input type="date" id="report-date" style="padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                            </div>
                            <div style="flex: 1; min-width: 250px; border-left: 1px solid #ddd; padding-left: 20px;">
                                <label style="font-weight: 600; display: block; margin-bottom: 5px;">Set Global Client (All Tasks):</label>
                                <div style="display: flex; gap: 10px;">
                                    <input type="text" id="global-client-input" placeholder="Client Name" style="flex: 1; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                                    <button id="apply-global-client-btn" class="btn btn-primary btn-small">Apply All</button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div id="empty-state">
                        <h2>No reports loaded</h2>
                        <p>Waiting for reports from connected peers...</p>
                    </div>

                    <div id="report-preview" class="hidden">
                        <div id="report-cards-container"></div>
                    </div>
                    
                    <div id="export-section" class="export-actions hidden">
                        <button id="export-html-btn" class="btn btn-primary">Export as HTML Table</button>
                        <button id="export-json-btn" class="btn btn-success">Export as Consolidated JSON</button>
                        <button id="export-text-btn" class="btn btn-primary" style="background-color: #7f8c8d;">Export as Text</button>
                    </div>
                </div>
            </div>
        </div>
    </div>
`;

export const EMPLOYEE_TEMPLATE = `
    <div class="container">
        <header>
            <div class="header-inner">
                <div>
                    <h1>Normalized Report Creator</h1>
                    <p>Create standardized reports and send to Manager</p>
                    <p id="connection-status" style="font-size: 0.8em; color: #f39c12; margin-top: 5px;">Connecting to Manager...</p>
                </div>
            </div>
        </header>
        
        <div class="app-container">
            <div class="sidebar">
                <div class="tab-container">
                    <div class="tab active" data-tab="tasks">Standard Tasks</div>
                    <div class="tab" data-tab="manage">Manage Tasks</div>
                    <div class="tab" data-tab="history">History</div>
                </div>
                
                <div id="tasks-tab" class="tab-content active">
                    <div class="section">
                        <h3 class="section-title">Standard Tasks</h3>
                        <p>Select a task to add to your report:</p>
                        
                        <div class="task-selector">
                            <select id="task-select">
                                <option value="">-- Select a task --</option>
                            </select>
                            <button id="add-task-btn" class="btn btn-primary btn-small">Add</button>
                        </div>
                        
                        <ul class="task-list" id="standard-tasks"></ul>
                    </div>
                    
                    <div class="section">
                        <h3 class="section-title">Current Report Tasks</h3>
                        <p>Tasks added to your current report:</p>
                        
                        <ul class="task-list" id="report-tasks"></ul>
                        
                        <div id="empty-report-message">
                            <p>No tasks added to report yet. Select tasks from the list above.</p>
                        </div>
                    </div>
                </div>
                
                <div id="manage-tab" class="tab-content">
                    <div class="section">
                        <h3 class="section-title">Add/Edit Standard Tasks</h3>
                        
                        <div class="form-group">
                            <label for="task-name">Task Name</label>
                            <input type="text" id="task-name" placeholder="Enter task name">
                        </div>
                        
                        <div class="form-group">
                            <label for="task-description">Task Description</label>
                            <textarea id="task-description" placeholder="Enter task description (will be used as bullet point)"></textarea>
                        </div>
                        
                        <div class="form-group">
                            <label for="task-timeframe">Timeframe</label>
                            <select id="task-timeframe">
                                <option value="15 minutes">15 minutes</option>
                                <option value="30 minutes">30 minutes</option>
                                <option value="1 hour">1 hour</option>
                                <option value="2 hours">2 hours</option>
                                <option value="4 hours">4 hours</option>
                                <option value="1 day">1 day</option>
                                <option value="2 days">2 days</option>
                                <option value="1 week">1 week</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label for="task-category">Category</label>
                            <input type="text" id="task-category" placeholder="e.g., Development, Testing, Documentation">
                        </div>

                        <div class="form-group">
                            <label for="task-product">Product</label>
                            <input type="text" id="task-product" placeholder="e.g., Core Platform, Mobile App, Website">
                        </div>
                        
                        <div class="form-group">
                            <button id="save-task-btn" class="btn btn-success">Save Task</button>
                            <button id="cancel-edit-btn" class="btn btn-warning hidden">Cancel Edit</button>
                            <button id="reset-tasks-btn" class="btn btn-danger">Reset to Default</button>
                        </div>
                        
                        <div id="status-message" class="status-message hidden"></div>
                    </div>
                </div>

                <div id="history-tab" class="tab-content">
                    <div class="section">
                        <h3 class="section-title">Previous Reports</h3>
                        
                        <div class="form-group" style="display: flex; gap: 10px; align-items: center;">
                            <input type="text" id="history-search" placeholder="Search history by title, author or date..." style="flex-grow: 1;">
                            <button id="generate-weekly-btn" class="btn btn-primary btn-small">Generate Weekly Summary</button>
                        </div>
                        
                        <ul class="task-list" id="history-list">
                            <li class="task-item">No history found.</li>
                        </ul>
                        
                        <button id="clear-history-btn" class="btn btn-danger btn-small" style="margin-top: 10px;">Clear History</button>
                    </div>
                </div>
            </div>
            
            <div class="main-content">
                <div class="section">
                    <h3 class="section-title">Report Builder</h3>
                    
                    <div class="form-group">
                        <label for="report-title">Report Title</label>
                        <input type="text" id="report-title" placeholder="Enter report title" value="Weekly Status Report">
                    </div>
                    
                    <div class="form-group">
                        <label for="report-author">Author</label>
                        <input type="text" id="report-author" placeholder="Enter author name" value="John Doe">
                    </div>
                    
                    <div class="form-group">
                        <label for="report-date">Date</label>
                        <input type="date" id="report-date">
                    </div>
                    
                    <div class="form-group">
                        <label for="additional-notes">Additional Notes</label>
                        <textarea id="additional-notes" placeholder="Add any additional notes or comments for the report"></textarea>
                    </div>
                </div>
                
                <div class="section">
                    <h3 class="section-title">Report Preview</h3>
                    
                    <div class="report-content" id="report-preview">
                        <h2 id="preview-title">Weekly Status Report</h2>
                        <p id="preview-meta">Author: John Doe | Date: <span id="preview-date"></span></p>
                        <hr>
                        <div id="preview-tasks">
                            <p>No tasks added yet. Add tasks from the sidebar.</p>
                        </div>
                        <div id="preview-notes" class="hidden">
                            <h3>Additional Notes</h3>
                            <div id="preview-notes-content"></div>
                        </div>
                    </div>
                    
                    <div class="export-options">
                        <div style="width: 100%; margin-bottom: 10px;">
                            <label style="display: inline-flex; align-items: center; cursor: pointer;">
                                <input type="checkbox" id="auto-save-json" style="width: auto; margin-right: 8px;">
                                Auto-save JSON to file when saving history
                            </label>
                        </div>
                        <button id="send-to-manager" class="btn btn-success export-btn" style="background-color: #27ae60; font-size: 1.1em;">📤 Send to Manager</button>
                        <button id="save-history" class="btn btn-primary export-btn" style="background-color: #8e44ad;">Save to History</button>
                        <button id="export-html" class="btn btn-primary export-btn">Export as HTML</button>
                        <button id="export-json" class="btn btn-primary export-btn">Export as JSON</button>
                    </div>
                </div>
            </div>
        </div>
    </div>
`;
