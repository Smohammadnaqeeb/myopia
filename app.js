/* Minimal SPA logic for SmartSight demo. All data stored locally in localStorage. */
console.log('Script loaded');
const app = document.getElementById('app');
console.log('App element:', app);

const templates = {};
document.querySelectorAll('template').forEach(t => templates[t.id] = t.content);
console.log('Templates loaded:', Object.keys(templates));

const STATE_KEY = 'smartsight_state_v1';

let state = {
  step: 'onboard',
  agreed: false,
  test: { qIndex:0, correct:0, total:14 },
  settings: { fontSize:18, spacing:1.5, blue:40, breaks:true },
  screenTime: { startTime: null, totalSeconds: 0 },
  blink: { count: 0, rate: 0, lastBlinkTime: null, monitoring: true },
};

console.log('Initial state:', state);

function saveState(){ localStorage.setItem(STATE_KEY, JSON.stringify(state)); }
function loadState(){
  const s = localStorage.getItem(STATE_KEY);
  if(s) {
    const loaded = JSON.parse(s);
    console.log('Loaded state from localStorage:', loaded);
    // Merge with default state to ensure all properties exist
    state = { ...state, ...loaded };
    // Ensure screenTime exists
    if (!state.screenTime) {
      state.screenTime = { startTime: null, totalSeconds: 0 };
    }
    console.log('Merged state:', state);
  } else {
    console.log('No saved state, using default');
  }
}

// Defer initialization until DOM is ready
function bootstrap(){
  console.log('Bootstrap starting');
  loadState();
  console.log('State loaded:', state);
  startScreenTimeTracking();
  console.log('Navigating to step:', state.step);
  navigate(state.step);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}

function navigate(step){
  console.log('Navigating to step:', step);
  state.step = step;
  saveState();
  app.innerHTML = '';
  if(step === 'onboard') renderOnboard();
  if(step === 'privacy') renderPrivacy();
  if(step === 'disclaimer') renderDisclaimer();
  if(step === 'testIntro') renderTestIntro();
  if(step === 'question') renderQuestion();
  if(step === 'results') renderResults();
  if(step === 'dashboard') renderDashboard();
  if(step === 'settings') renderSettingsPage();
  if(step === 'blink-test') renderBlinkTest();
}

function elFromTpl(id){
  console.log('Cloning template:', id);
  const cloned = templates[id].cloneNode(true);
  console.log('Cloned node:', cloned);
  return cloned;
}

/* Onboard */
function renderOnboard(){
  console.log('Rendering onboard');
  const node = elFromTpl('tpl-onboard');
  console.log('Onboard node created:', node);
  node.querySelector('#btn-next').onclick = ()=> navigate('privacy');
  app.appendChild(node);
  console.log('Onboard appended to app');
}

/* Privacy */
function renderPrivacy(){
  const node = elFromTpl('tpl-privacy');
  node.querySelector('[data-action="back"]').onclick = ()=> navigate('onboard');
  node.getElementById('btn-privacy-next').onclick = ()=> navigate('disclaimer');
  app.appendChild(node);
}

/* Disclaimer */
function renderDisclaimer(){
  const node = elFromTpl('tpl-disclaimer');
  node.querySelector('[data-action="back"]').onclick = ()=> navigate('privacy');
  const chk = node.getElementById('agree');
  const btn = node.getElementById('btn-disclaimer-next');
  chk.checked = state.agreed;
  chk.onchange = ()=> { btn.disabled = !chk.checked; state.agreed = chk.checked; saveState(); };
  btn.onclick = ()=> navigate('testIntro');
  app.appendChild(node);
}

/* Test Intro */
function renderTestIntro(){
  const node = elFromTpl('tpl-test-intro');
  node.querySelector('[data-action="back"]').onclick = ()=> navigate('disclaimer');
  node.getElementById('btn-start-test').onclick = ()=> {
    // Initialize test
    state.test.qIndex = 0; state.test.correct = 0; state.test.total = 14;
    saveState();
    navigate('question');
  };
  app.appendChild(node);
}

/* Questions (simulated) */
const LETTERS = ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z'];
function renderQuestion(){
  // Clear previous question to avoid stacking multiple cards
  app.innerHTML = '';
  const node = elFromTpl('tpl-question');
  const qnum = node.getElementById('qnum');
  const level = node.getElementById('level');
  const letter = node.getElementById('letter');
  const options = node.getElementById('options');

  qnum.textContent = `Question ${state.test.qIndex+1} of ${state.test.total}`;
  level.textContent = `Level: ${Math.max(6, state.test.qIndex+6)}/60`;
  // Pick a random correct letter
  const correct = LETTERS[Math.floor(Math.random() * LETTERS.length)];
  letter.textContent = correct;
  // Decrease font size progressively like a vision test chart (start big, decrease)
  const baseSize = 50;
  const increment = 4;
  letter.style.fontSize = `${Math.max(10, baseSize - state.test.qIndex * increment)}px`;
  options.innerHTML = '';
  // Create options: include correct and 3 random unique letters
  const optionLetters = [correct];
  while(optionLetters.length < 4){
    const rand = LETTERS[Math.floor(Math.random() * LETTERS.length)];
    if(!optionLetters.includes(rand)) optionLetters.push(rand);
  }
  // Shuffle options
  for(let i = optionLetters.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [optionLetters[i], optionLetters[j]] = [optionLetters[j], optionLetters[i]];
  }
  optionLetters.forEach(l => {
    const b = document.createElement('button');
    b.textContent = l;
    b.onclick = ()=> {
      if(l === correct) state.test.correct += 1;
      state.test.qIndex += 1;
      saveState();
      if(state.test.qIndex >= state.test.total) navigate('results');
      else renderQuestion(); // re-render in-place
    };
    options.appendChild(b);
  });
  app.appendChild(node);
}

/* Results */
function renderResults(){
  const node = elFromTpl('tpl-results');
  const score = state.test.correct;
  const acuityDenom = 18 - Math.min(12, score); // simple mapping to look like screenshots
  node.getElementById('result-score').textContent = `Visual Acuity: 6/${acuityDenom} (${score} of ${state.test.total} correct)`;
  const warningPanel = node.getElementById('doctor-warning');
  if(score < 10){
    warningPanel.style.display = 'block';
  } else {
    warningPanel.style.display = 'none';
  }
  const recs = node.getElementById('recs');
  recs.innerHTML = '';
  const recArray = [
    ['Font Size', state.settings.fontSize > 18 ? 'Large' : 'Medium'],
    ['Line Spacing', state.settings.spacing >=1.5 ? 'Comfortable' : 'Compact'],
    ['Blue Light Filter', state.settings.blue + '%'],
    ['Break Reminders', state.settings.breaks ? 'Every 20 minutes' : 'Off']
  ];
  recArray.forEach(r=> {
    const li = document.createElement('li');
    li.textContent = r[0] + ': ' + r[1];
    recs.appendChild(li);
  });
  node.getElementById('btn-apply').onclick = ()=> {
    // apply recommended - here we just save mild adjustments
    state.settings.fontSize = 20; state.settings.spacing = 1.6; state.settings.blue = 40; state.settings.breaks = true;
    saveState();
    navigate('dashboard');
  };
  node.querySelector('[data-action="back"]').onclick = ()=> navigate('dashboard');
  app.appendChild(node);
}

/* Dashboard */
function renderDashboard(){
  const node = elFromTpl('tpl-dashboard');
  node.getElementById('dash-acuity').textContent = localStorage.getItem(STATE_KEY) ? JSON.parse(localStorage.getItem(STATE_KEY)).test ? ('6/'+(18-Math.min(12, JSON.parse(localStorage.getItem(STATE_KEY)).test.correct))) : '6/18' : '6/18';
  node.getElementById('dash-screen-time').textContent = getScreenTimeFormatted();
  node.getElementById('dash-eye-risk').textContent = getEyeRisk();
  node.getElementById('btn-retest').onclick = ()=> navigate('testIntro');

  const rngFont = node.getElementById('rng-font');
  const lblFont = node.getElementById('lbl-font');
  const rngSpacing = node.getElementById('rng-spacing');
  const lblSpacing = node.getElementById('lbl-spacing');
  const rngBlue = node.getElementById('rng-blue');
  const lblBlue = node.getElementById('lbl-blue');
  const chkBreaks = node.getElementById('chk-breaks');

  // load settings
  rngFont.value = state.settings.fontSize;
  lblFont.textContent = state.settings.fontSize > 18 ? 'Large' : 'Medium';
  rngSpacing.value = state.settings.spacing;
  lblSpacing.textContent = state.settings.spacing >= 1.5 ? 'Comfortable' : 'Tight';
  rngBlue.value = state.settings.blue;
  lblBlue.textContent = state.settings.blue + '%';
  chkBreaks.checked = !!state.settings.breaks;

  rngFont.oninput = ()=> { state.settings.fontSize = Number(rngFont.value); lblFont.textContent = state.settings.fontSize > 18 ? 'Large' : 'Medium'; saveState(); applyVisuals(); }
  rngSpacing.oninput = ()=> { state.settings.spacing = Number(rngSpacing.value); lblSpacing.textContent = state.settings.spacing >= 1.5 ? 'Comfortable' : 'Tight'; saveState(); applyVisuals(); }
  rngBlue.oninput = ()=> { state.settings.blue = Number(rngBlue.value); lblBlue.textContent = state.settings.blue + '%'; saveState(); applyVisuals(); }
  chkBreaks.onchange = ()=> { state.settings.breaks = chkBreaks.checked; saveState(); }

  node.getElementById('btn-blink-test').onclick = ()=> navigate('blink-test');
  node.getElementById('btn-settings').onclick = ()=> navigate('settings');
  app.appendChild(node);
  applyVisuals();
}

/* Settings page */
function renderSettingsPage(){
  const node = elFromTpl('tpl-settings-page');
  node.querySelector('[data-action="back"]').onclick = ()=> navigate('dashboard');
  // Add screen time display
  const panel = node.querySelector('.panel');
  const screenTimeDiv = document.createElement('p');
  screenTimeDiv.textContent = `Total Screen Time: ${getScreenTimeFormatted()}`;
  panel.insertBefore(screenTimeDiv, panel.lastElementChild);
  node.getElementById('btn-delete-data').onclick = ()=> {
    if(confirm('Delete all SmartSight data from this device?')) {
      localStorage.removeItem(STATE_KEY);
      state = { step:'onboard', agreed:false, test:{qIndex:0,correct:0,total:14}, settings:{fontSize:18,spacing:1.5,blue:40,breaks:true} };
      saveState();
      navigate('onboard');
    }
  };
  node.getElementById('btn-back-dashboard').onclick = ()=> navigate('dashboard');
  app.appendChild(node);
}
function startScreenTimeTracking(){
  console.log('Starting screen time tracking, current state.screenTime:', state.screenTime);
  if(!state.screenTime.startTime){
    state.screenTime.startTime = Date.now();
    console.log('Set startTime to:', state.screenTime.startTime);
    saveState();
  }
  setInterval(updateScreenTime, 1000); // Update every second
}
function updateScreenTime(){
  if(state.screenTime.startTime){
    const now = Date.now();
    const elapsed = Math.floor((now - state.screenTime.startTime) / 1000);
    state.screenTime.totalSeconds = elapsed;
    saveState();
    console.log('Screen time updated:', getScreenTimeFormatted());
  }
}
function getScreenTimeFormatted(){
  const totalSeconds = state.screenTime.totalSeconds;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
}
function getEyeRisk(){
  const totalHours = state.screenTime.totalSeconds / 3600;
  if(totalHours < 1) return 'Low';
  if(totalHours < 2) return 'Medium';
  return 'High';
}
function applyVisuals(){
  document.documentElement.style.fontSize = (state.settings.fontSize) + 'px';
  document.documentElement.style.setProperty('--line-height', state.settings.spacing);
  const blue = state.settings.blue;
  document.body.style.filter = `brightness(${1 - (blue/400)})`;
}

/* Blink Test */
let videoStream = null;
let blinkDetectionInterval = null;
let modelsLoaded = false;
let bgVideoStream = null;
let bgBlinkDetectionInterval = null;

async function loadFaceApiModels() {
  if (modelsLoaded) return;
  try {
    await faceapi.nets.tinyFaceDetector.loadFromUri('https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@0.22.2/weights/');
    await faceapi.nets.faceLandmark68Net.loadFromUri('https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@0.22.2/weights/');
    modelsLoaded = true;
    console.log('Face API models loaded');
  } catch (error) {
    console.error('Error loading face API models:', error);
  }
}

function calculateEyeAspectRatio(eye) {
  // Calculate EAR for blink detection (eye is array of 6 points: [0,1,2,3,4,5])
  if (eye.length < 6) return 1; // Default to open eye if not enough points
  const A = Math.sqrt(Math.pow(eye[1].x - eye[5].x, 2) + Math.pow(eye[1].y - eye[5].y, 2));
  const B = Math.sqrt(Math.pow(eye[2].x - eye[4].x, 2) + Math.pow(eye[2].y - eye[4].y, 2));
  const C = Math.sqrt(Math.pow(eye[0].x - eye[3].x, 2) + Math.pow(eye[0].y - eye[3].y, 2));
  return (A + B) / (2.0 * C);
}

async function detectBlinks(videoElement) {
  if (!videoElement || !videoElement.srcObject) return;
  try {
    const detections = await faceapi.detectAllFaces(videoElement, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks();
    if (detections.length > 0) {
      const landmarks = detections[0].landmarks;
      const leftEye = landmarks.getLeftEye();
      const rightEye = landmarks.getRightEye();
      const leftEAR = calculateEyeAspectRatio(leftEye);
      const rightEAR = calculateEyeAspectRatio(rightEye);
      const ear = (leftEAR + rightEAR) / 2.0;
      console.log('EAR:', ear); // Debug EAR value
      // Threshold for blink detection (adjusted for better sensitivity)
      if (ear < 0.25) {
        state.blink.count += 1;
        state.blink.lastBlinkTime = Date.now();
        updateBlinkDisplay();
        saveState();
        console.log('Blink detected, count:', state.blink.count);
      }
    } else {
      console.log('No face detected');
    }
  } catch (error) {
    console.error('Error in blink detection:', error);
  }
}

async function detectBlinksForTest() {
  await detectBlinks(document.getElementById('video'));
}

async function detectBlinksForBackground() {
  await detectBlinks(document.getElementById('bg-video'));
}

function updateBlinkDisplay() {
  const blinkCountEl = document.getElementById('blink-count');
  const blinkRateEl = document.getElementById('blink-rate');
  if (blinkCountEl) blinkCountEl.textContent = state.blink.count;
  if (blinkRateEl) {
    // Calculate rate based on time since start
    const startTime = state.screenTime.startTime || Date.now();
    const elapsedMinutes = (Date.now() - startTime) / 60000;
    state.blink.rate = elapsedMinutes > 0 ? Math.round(state.blink.count / elapsedMinutes) : 0;
    blinkRateEl.textContent = state.blink.rate;
  }
}

async function startCamera() {
  try {
    videoStream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
    const video = document.getElementById('video');
    video.srcObject = videoStream;
    console.log('Camera started');
  } catch (error) {
    console.error('Error accessing camera:', error);
    alert('Camera access denied or unavailable. Please allow camera access to use the blink test.');
  }
}

function stopCamera() {
  if (videoStream) {
    videoStream.getTracks().forEach(track => track.stop());
    videoStream = null;
    console.log('Camera stopped');
  }
}

function startBlinkDetection() {
  blinkDetectionInterval = setInterval(detectBlinksForTest, 200); // Check every 200ms for better performance
  console.log('Blink detection started');
}

function stopBlinkDetection() {
  if (blinkDetectionInterval) {
    clearInterval(blinkDetectionInterval);
    blinkDetectionInterval = null;
    console.log('Blink detection stopped');
  }
}

function renderBlinkTest() {
  const node = elFromTpl('tpl-blink-test');
  node.querySelector('[data-action="back"]').onclick = () => {
    stopBlinkDetection();
    stopCamera();
    navigate('dashboard');
  };
  const startBtn = node.getElementById('btn-start-blink-test');
  const stopBtn = node.getElementById('btn-stop-blink-test');
  startBtn.onclick = async () => {
    console.log('Starting blink test...');
    // Use background camera if available, else start new
    if (!bgVideoStream) {
      await loadFaceApiModels();
      await startCamera();
    } else {
      const video = document.getElementById('video');
      video.srcObject = bgVideoStream;
    }
    console.log('Camera started, starting detection...');
    startBlinkDetection();
    startBtn.disabled = true;
    stopBtn.disabled = false;
  };
  stopBtn.onclick = () => {
    console.log('Stopping blink test...');
    stopBlinkDetection();
    // Don't stop camera if background is using it
    if (videoStream) {
      stopCamera();
    } else {
      const video = document.getElementById('video');
      video.srcObject = null;
    }
    startBtn.disabled = false;
    stopBtn.disabled = true;
  };
  updateBlinkDisplay();
  app.appendChild(node);
}

async function startBackgroundCamera() {
  try {
    bgVideoStream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
    const bgVideo = document.getElementById('bg-video');
    bgVideo.srcObject = bgVideoStream;
    console.log('Background camera started');
  } catch (error) {
    console.error('Error accessing background camera:', error);
  }
}

function startBackgroundBlinkDetection() {
  bgBlinkDetectionInterval = setInterval(detectBlinksForBackground, 500); // Check every 500ms for background
  console.log('Background blink detection started');
}

function stopBackgroundBlinkDetection() {
  if (bgBlinkDetectionInterval) {
    clearInterval(bgBlinkDetectionInterval);
    bgBlinkDetectionInterval = null;
    console.log('Background blink detection stopped');
  }
  if (bgVideoStream) {
    bgVideoStream.getTracks().forEach(track => track.stop());
    bgVideoStream = null;
    console.log('Background camera stopped');
  }
}

function startContinuousMonitoring() {
  if (state.blink.monitoring) {
    setInterval(() => {
      // Adjust settings based on blink rate
      if (state.blink.rate < 10) { // Low blink rate indicates strain
        console.log('Low blink rate detected, adjusting settings...');
        state.settings.fontSize = Math.min(22, state.settings.fontSize + 1);
        state.settings.blue = Math.min(100, state.settings.blue + 5);
        saveState();
        applyVisuals();
      }
    }, 60000); // Check every minute
  }
}

// Initialize background monitoring on app start
async function initializeBackgroundMonitoring() {
  await loadFaceApiModels();
  await startBackgroundCamera();
  startBackgroundBlinkDetection();
  startContinuousMonitoring();
}

// Start background monitoring after bootstrap
setTimeout(initializeBackgroundMonitoring, 1000); // Delay to ensure DOM is ready
