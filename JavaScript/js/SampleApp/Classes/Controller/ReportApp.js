/*jshint esnext: true */

import {WebRTC} from 'WebRTC/Classes/Controller/WebRTC.js';
import {MANAGER_TEMPLATE, EMPLOYEE_TEMPLATE, LOGIN_TEMPLATE} from 'SampleApp/Classes/Domain/ReportTemplates.js';
import {ReportManager} from 'SampleApp/Classes/Controller/ReportManager.js';
import {ReportEmployee} from 'SampleApp/Classes/Controller/ReportEmployee.js';
import $ from 'jquery';

export class ReportApp {
    constructor(){
        // Initialize only WebRTC
        this.WebRTC = new WebRTC();
        
        // Ensure body is clean for our app
        document.body.innerHTML = '';
        document.body.id = 'body';
    }

    createElements(){
        // Render Login/Landing Template
        const appContainer = document.createElement('div');
        appContainer.id = 'report-app-root';
        appContainer.innerHTML = LOGIN_TEMPLATE;
        document.body.appendChild(appContainer);

        this.setupLoginEvents();
        
        // Handle incoming P2P connections globally
        this.WebRTC.api.onNewParticipant.add((remoteUserId) => {
            console.log('New peer connected:', remoteUserId);
            // Propagate event to active manager/employee instance if exists
            if (this.manager) {
                // Manager might want to log this
            } else if (this.employee) {
                const status = document.getElementById('connection-status');
                if(status) {
                    status.textContent = "Connected to Manager";
                    status.style.color = "#2ecc71";
                }
            }
        });
    }

    setupLoginEvents() {
        const createBtn = document.getElementById('create-session-btn');
        const joinBtn = document.getElementById('join-session-btn');
        const keyInput = document.getElementById('session-key-input');

        if(createBtn) {
            createBtn.addEventListener('click', () => {
                this.startSession(true); // Manager
            });
        }

        if(joinBtn) {
            joinBtn.addEventListener('click', () => {
                const key = keyInput.value.trim();
                if(key) {
                    this.startSession(false, key); // Employee
                } else {
                    alert('Please enter a valid Session Key.');
                }
            });
        }
        
        // Check if we already have a hash (reloading page)
        if(location.hash && location.hash.length > 1) {
             // If hash exists, we might want to auto-join or ask confirmation
             // For now, let's pre-fill the input if it's an employee flow
             if(keyInput) keyInput.value = location.hash.replace('#', '');
        }
    }

    startSession(isManager, key = null) {
        // Clear Landing UI
        const appContainer = document.getElementById('report-app-root');
        
        if (isManager) {
            // Generate a random room ID if not provided
            const roomId = key || Math.random().toString(36).substring(2, 15);
            location.hash = roomId;
            
            // Render Manager UI
            appContainer.innerHTML = MANAGER_TEMPLATE;
            
            // Initialize WebRTC for Manager
            this.initWebRTC(roomId, true);
            
            // Init Manager Logic
            this.manager = new ReportManager(this.WebRTC);
            this.manager.init();
            
            // Display Room ID
            setTimeout(() => {
                const roomIdDisplay = document.getElementById('room-id-display');
                if (roomIdDisplay) {
                    roomIdDisplay.textContent = `Room ID: ${roomId} (Share this key with your team)`;
                }
            }, 100);

        } else {
            // Employee joining
            location.hash = key;
            
            // Render Employee UI
            appContainer.innerHTML = EMPLOYEE_TEMPLATE;
            
            // Initialize WebRTC for Employee
            this.initWebRTC(key, false);
            
            // Init Employee Logic
            this.employee = new ReportEmployee(this.WebRTC);
            this.employee.init();
        }
    }

    initWebRTC(roomId, isSender) {
        console.log(`[P2P-TEST] initWebRTC called. Room: ${roomId}, isSender: ${isSender}`);
        this.WebRTC.api.isSender[0] = isSender;
        this.WebRTC.api.openOrJoinEvent(roomId);
    }
}
