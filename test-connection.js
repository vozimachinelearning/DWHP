const puppeteer = require('puppeteer');

(async () => {
  console.log('Starting P2P Connection Test...');

  const appUrl = process.env.APP_URL || 'http://localhost:3000';
  const headlessEnv = (process.env.PUPPETEER_HEADLESS || '').trim().toLowerCase();
  const headless =
    !headlessEnv ? false :
    ['0', 'false', 'no', 'off'].includes(headlessEnv) ? false :
    ['new', 'shell'].includes(headlessEnv) ? headlessEnv :
    true;

  console.log(`[P2P-TEST] APP_URL=${appUrl}`);
  console.log(`[P2P-TEST] PUPPETEER_HEADLESS=${String(headless)}`);

  const browser = await puppeteer.launch({
    headless,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      '--autoplay-policy=no-user-gesture-required'
    ]
  });

  try {
    // --- Manager Setup ---
    console.log('Launching Manager...');
    const managerPage = await browser.newPage();
    
    // Capture Manager logs
    managerPage.on('console', msg => console.log('MANAGER LOG:', msg.text()));
    managerPage.on('pageerror', err => console.log('MANAGER PAGEERROR:', err.message));
    managerPage.on('requestfailed', req => console.log('MANAGER REQFAILED:', req.url(), req.failure()?.errorText));

    await managerPage.goto(appUrl, { waitUntil: 'networkidle2' });

    // Click "Create New Session"
    console.log('Manager clicking "Create New Session"...');
    await managerPage.waitForSelector('#create-session-btn');
    await managerPage.click('#create-session-btn');

    // Wait for Room ID to be generated
    await managerPage.waitForFunction(
      () => document.getElementById('room-id-display') && document.getElementById('room-id-display').textContent.includes('Room ID:'),
      { timeout: 10000 }
    );

    const roomIdText = await managerPage.$eval('#room-id-display', el => el.textContent);
    let roomId = roomIdText.match(/Room ID: (.+) \(Share/)[1];
    
    // Strip leading '#' if present
    if (roomId.startsWith('#')) {
        roomId = roomId.substring(1);
    }
    
    console.log(`Manager Session Created. Room ID: ${roomId}`);


    // --- Employee Setup ---
    console.log('Launching Employee...');
    const employeePage = await browser.newPage();
    
    // Capture Employee logs
    employeePage.on('console', msg => console.log('EMPLOYEE LOG:', msg.text()));
    employeePage.on('pageerror', err => console.log('EMPLOYEE PAGEERROR:', err.message));
    employeePage.on('requestfailed', req => console.log('EMPLOYEE REQFAILED:', req.url(), req.failure()?.errorText));

    await employeePage.goto(appUrl, { waitUntil: 'networkidle2' });

    // Enter Room ID and Join
    console.log(`Employee joining room: ${roomId}...`);
    await employeePage.waitForSelector('#session-key-input');
    await employeePage.type('#session-key-input', roomId);
    await employeePage.click('#join-session-btn');

    // --- Verification ---
    console.log('Waiting for connection establishment...');
    
    // Check for "Connected to Manager" text on Employee side
    // The text content changes from "Connecting to Manager..." to "Connected to Manager"
    // and color changes to green (#2ecc71)
    
    await employeePage.waitForFunction(
      () => {
        const statusEl = document.getElementById('connection-status');
        return statusEl && statusEl.textContent.includes('Connected to Manager');
      },
      { timeout: 15000 } // 15 seconds timeout
    );

    console.log('SUCCESS: Employee connected to Manager!');

  } catch (error) {
    console.error('TEST FAILED:', error);
  } finally {
    await browser.close();
    console.log('Test Complete.');
  }
})();
