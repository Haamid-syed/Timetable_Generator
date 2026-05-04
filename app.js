/**
 * SmartGrid - Timetable Generator
 * Core Logic: Backtracking with visualization
 */

// --- STATE ---
const state = {
  subjects: [
    { id: 'sub-1', name: 'Mathematics', lectures: 3, color: '#f5a623' },
    { id: 'sub-2', name: 'Physics', lectures: 2, color: '#5b8dee' },
    { id: 'sub-3', name: 'Chemistry', lectures: 2, color: '#4caf7d' },
    { id: 'sub-4', name: 'Computer Sci', lectures: 3, color: '#9b73d8' }
  ],
  timeSlots: [
    { id: 'ts-1', name: '09:00 AM' },
    { id: 'ts-2', name: '10:00 AM' },
    { id: 'ts-3', name: '11:00 AM' },
    { id: 'ts-4', name: '01:00 PM' }
  ],
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  activeDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  constraints: {
    maxPerDay: 3,
    fixedSlots: false
  },
  
  // Solver State
  grid: [], // 2D array [dayIndex][slotIndex] -> subjectId | null
  isRunning: false,
  shouldStop: false,
  speedMs: 200,
  
  // Stats
  stats: {
    steps: 0,
    backtracks: 0,
    startTime: 0,
    time: 0
  }
};

// --- DOM ELEMENTS ---
const els = {
  themeBtn: document.getElementById('btnDarkToggle'),
  btnExportImg: document.getElementById('btnExportImg'),
  btnExportPDF: document.getElementById('btnExportPDF'),
  
  // Inputs
  subjectList: document.getElementById('subjectList'),
  btnAddSubject: document.getElementById('btnAddSubject'),
  slotList: document.getElementById('slotList'),
  btnAddSlot: document.getElementById('btnAddSlot'),
  dayList: document.getElementById('dayList'),
  
  // Constraints
  maxPerDay: document.getElementById('maxPerDay'),
  fixedSlots: document.getElementById('fixedSlotsEnabled'),
  speedRange: document.getElementById('speedRange'),
  speedDisplay: document.getElementById('speedDisplay'),
  
  // Actions
  btnGenerate: document.getElementById('btnGenerate'),
  btnRandom: document.getElementById('btnRandom'),
  btnStop: document.getElementById('btnStop'),
  btnSave: document.getElementById('btnSave'),
  btnLoad: document.getElementById('btnLoad'),
  btnReset: document.getElementById('btnReset'),
  
  // Outputs
  gridWrap: document.getElementById('timetableGrid'),
  emptyState: document.getElementById('emptyState'),
  statusBadge: document.getElementById('statusBadge'),
  
  // Stats
  statsRow: document.getElementById('statsRow'),
  statSteps: document.getElementById('statSteps'),
  statBT: document.getElementById('statBT'),
  statTime: document.getElementById('statTime'),
  statAssigned: document.getElementById('statAssigned'),
  
  // Log
  algoLog: document.getElementById('algoLog'),
  btnClearLog: document.getElementById('btnClearLog'),
  
  toast: document.getElementById('toast')
};

// --- UTILS ---
const uid = () => Math.random().toString(36).substr(2, 9);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const showToast = (msg) => {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  setTimeout(() => els.toast.classList.remove('show'), 2500);
};
const log = (msg, type = 'info') => {
  const div = document.createElement('div');
  div.className = `log-entry ${type}`;
  div.textContent = `> ${msg}`;
  els.algoLog.appendChild(div);
  els.algoLog.scrollTop = els.algoLog.scrollHeight;
};

// --- RENDER INPUTS ---
function renderSubjects() {
  els.subjectList.innerHTML = '';
  state.subjects.forEach(sub => {
    const div = document.createElement('div');
    div.className = 'item-card';
    div.innerHTML = `
      <div class="color-dot" style="background:${sub.color}"></div>
      <input type="text" value="${sub.name}" data-id="${sub.id}" class="sub-name-input" />
      <span class="lbl">Lec/wk</span>
      <input type="number" value="${sub.lectures}" data-id="${sub.id}" class="sub-lec-input" min="1" max="10" />
      <button class="del-btn" data-id="${sub.id}">✕</button>
    `;
    els.subjectList.appendChild(div);
  });
}

function renderSlots() {
  els.slotList.innerHTML = '';
  state.timeSlots.forEach(slot => {
    const div = document.createElement('div');
    div.className = 'item-card';
    div.innerHTML = `
      <span class="lbl">🕒</span>
      <input type="text" value="${slot.name}" data-id="${slot.id}" class="slot-name-input" />
      <button class="del-btn" data-id="${slot.id}">✕</button>
    `;
    els.slotList.appendChild(div);
  });
}

function renderDays() {
  els.dayList.innerHTML = '';
  state.days.forEach(day => {
    const btn = document.createElement('button');
    btn.className = `day-chip ${state.activeDays.includes(day) ? 'active' : ''}`;
    btn.textContent = day.substring(0, 3);
    btn.onclick = () => {
      if (state.activeDays.includes(day)) {
        if (state.activeDays.length > 1) {
          state.activeDays = state.activeDays.filter(d => d !== day);
        } else {
          showToast('Must have at least 1 active day');
          return;
        }
      } else {
        state.activeDays.push(day);
      }
      renderDays();
    };
    els.dayList.appendChild(btn);
  });
}

// --- BUILD GRID UI ---
function buildEmptyGrid() {
  if (state.activeDays.length === 0 || state.timeSlots.length === 0) {
    els.gridWrap.innerHTML = els.emptyState.outerHTML;
    return;
  }
  
  els.gridWrap.innerHTML = '';
  const table = document.createElement('table');
  table.className = 'tt-table';
  
  // Header row
  const thead = document.createElement('tr');
  thead.appendChild(document.createElement('th')); // Empty corner
  state.timeSlots.forEach(slot => {
    const th = document.createElement('th');
    th.className = 'time-header';
    th.textContent = slot.name;
    thead.appendChild(th);
  });
  table.appendChild(thead);
  
  // Day rows
  state.activeDays.forEach((day, dIdx) => {
    const tr = document.createElement('tr');
    const thDay = document.createElement('th');
    thDay.textContent = day;
    tr.appendChild(thDay);
    
    state.timeSlots.forEach((slot, sIdx) => {
      const td = document.createElement('td');
      td.id = `cell-${dIdx}-${sIdx}`;
      tr.appendChild(td);
    });
    table.appendChild(tr);
  });
  
  els.gridWrap.appendChild(table);
}

// --- UPDATE CELL UI ---
function updateCell(dIdx, sIdx, subjectId, status) {
  const cell = document.getElementById(`cell-${dIdx}-${sIdx}`);
  if (!cell) return;
  
  cell.innerHTML = '';
  cell.className = '';
  
  if (subjectId) {
    const subject = state.subjects.find(s => s.id === subjectId);
    if (!subject) return;
    
    const chip = document.createElement('div');
    chip.className = `cell-chip cell-${status}`;
    chip.style.borderColor = subject.color;
    if (status !== 'backtrack') {
      chip.style.color = subject.color;
      chip.style.background = `${subject.color}15`;
    }
    
    chip.innerHTML = `
      <div class="color-dot" style="background:${subject.color}"></div>
      ${subject.name.substring(0, 8)}${subject.name.length > 8 ? '.' : ''}
    `;
    cell.appendChild(chip);
  } else if (status === 'backtrack') {
     cell.className = 'cell-backtrack';
     setTimeout(() => cell.className='', 300);
  }
}

// --- UPDATE STATS UI ---
function updateStats() {
  els.statSteps.textContent = state.stats.steps;
  els.statBT.textContent = state.stats.backtracks;
  
  const assigned = state.grid.flat().filter(x => x !== null).length;
  const totalNeeded = state.subjects.reduce((sum, s) => sum + s.lectures, 0);
  els.statAssigned.textContent = `${assigned}/${totalNeeded}`;
  
  if (state.isRunning) {
    state.stats.time = Date.now() - state.stats.startTime;
  }
  els.statTime.textContent = `${state.stats.time}ms`;
}


// --- ALGORITHM: BACKTRACKING ---

// 1. Flatten the target assignment requirements
function getRequiredAssignments() {
  const reqs = [];
  state.subjects.forEach(sub => {
    for (let i = 0; i < sub.lectures; i++) {
      reqs.push(sub.id);
    }
  });
  // Sort by most constrained first (subjects with most lectures) -> Heuristic
  reqs.sort((a, b) => {
    const cA = state.subjects.find(s=>s.id===a).lectures;
    const cB = state.subjects.find(s=>s.id===b).lectures;
    return cB - cA; 
  });
  return reqs;
}

// 2. Check Constraints
function isValid(dIdx, sIdx, subjectId) {
  // Constraint 1: Is slot already taken? (Should be handled by logic, but safe to check)
  if (state.grid[dIdx][sIdx] !== null) return false;
  
  // Constraint 2: Subject already assigned on this day?
  // Prevent same subject twice in one day (unless they have so many lectures it's required, 
  // but let's stick to strict 1-per-day-per-subject if possible.
  // We'll relax it to just not consecutive, or max 1 per day.
  let lecturesToday = 0;
  for (let i = 0; i < state.timeSlots.length; i++) {
    if (state.grid[dIdx][i] === subjectId) {
      return false; // Strict: Max 1 lecture per subject per day
    }
    if (state.grid[dIdx][i] !== null) {
      lecturesToday++;
    }
  }
  
  // Constraint 3: Max lectures per day
  if (lecturesToday >= state.constraints.maxPerDay) {
    return false;
  }
  
  return true;
}

// 3. The Core Solver
async function solve(assignmentIndex, requirements) {
  if (state.shouldStop) throw new Error('Stopped by user');
  
  // Base case: All requirements assigned
  if (assignmentIndex >= requirements.length) {
    return true; 
  }
  
  const currentSubjectId = requirements[assignmentIndex];
  const subject = state.subjects.find(s => s.id === currentSubjectId);
  
  // Try to place current requirement in an empty slot
  for (let d = 0; d < state.activeDays.length; d++) {
    for (let s = 0; s < state.timeSlots.length; s++) {
      
      if (state.grid[d][s] === null) {
        
        state.stats.steps++;
        if (state.speedMs > 0) updateStats();

        log(`Trying ${subject.name} at ${state.activeDays[d]} ${state.timeSlots[s].name}...`, 'try');
        updateCell(d, s, currentSubjectId, 'trying');
        if (state.speedMs > 0) await sleep(state.speedMs);
        
        if (isValid(d, s, currentSubjectId)) {
          // Place
          state.grid[d][s] = currentSubjectId;
          log(`Valid placement.`, 'place');
          updateCell(d, s, currentSubjectId, 'placed');
          
          // Recurse
          const result = await solve(assignmentIndex + 1, requirements);
          
          if (result) return true; // Success path bubbled up
          
          // Backtrack
          state.stats.backtracks++;
          state.grid[d][s] = null;
          log(`Path failed. Backtracking ${subject.name} from ${state.activeDays[d]}...`, 'backtrack');
          updateCell(d, s, currentSubjectId, 'backtrack');
          if (state.speedMs > 0) await sleep(state.speedMs);
          updateCell(d, s, null, '');
          
        } else {
          log(`Constraint violation.`, 'fail');
          updateCell(d, s, null, '');
        }
      }
    }
  }
  
  return false; // Could not place this subject anywhere
}


// --- EXECUTION RUNNER ---
async function startGeneration() {
  if (state.subjects.length === 0 || state.timeSlots.length === 0) {
    showToast('Add subjects and time slots first');
    return;
  }
  
  // Validate basic math
  const totalRequired = state.subjects.reduce((s, sub) => s + sub.lectures, 0);
  const totalCapacity = state.activeDays.length * state.timeSlots.length;
  const practicalCapacity = state.activeDays.length * Math.min(state.timeSlots.length, state.constraints.maxPerDay);
  
  if (totalRequired > practicalCapacity) {
    log(`ERROR: Needed ${totalRequired} slots, but max capacity is ${practicalCapacity} (Check Max/Day constraint)`, 'fail');
    showToast('Infeasible constraints: Required > Capacity');
    return;
  }
  
  // Setup UI
  state.isRunning = true;
  state.shouldStop = false;
  state.stats = { steps: 0, backtracks: 0, startTime: Date.now(), time: 0 };
  
  els.btnGenerate.style.display = 'none';
  els.btnStop.style.display = 'block';
  els.statusBadge.textContent = 'Solving...';
  els.statusBadge.className = 'status-badge running';
  els.statsRow.style.display = 'flex';
  
  log('--- NEW RUN ---', 'solve');
  buildEmptyGrid();
  
  // Setup Logic Grid
  state.grid = Array(state.activeDays.length).fill(null).map(() => 
    Array(state.timeSlots.length).fill(null)
  );
  
  const reqs = getRequiredAssignments();
  log(`Total lectures to place: ${reqs.length}`, 'info');
  
  let timerId;
  if (state.speedMs > 0) {
     timerId = setInterval(updateStats, 100);
  }
  
  try {
    const success = await solve(0, reqs);
    clearInterval(timerId);
    updateStats();
    
    if (success) {
      log('SOLUTION FOUND!', 'success');
      els.statusBadge.textContent = 'Solved';
      els.statusBadge.className = 'status-badge success';
      showToast('Timetable generated successfully!');
    } else {
      log('NO VALID SOLUTION EXISTS under current constraints.', 'fail');
      els.statusBadge.textContent = 'Failed';
      els.statusBadge.className = 'status-badge fail';
      showToast('Could not find a valid schedule.');
    }
  } catch (e) {
    clearInterval(timerId);
    log('Run stopped.', 'info');
    els.statusBadge.textContent = 'Stopped';
    els.statusBadge.className = 'status-badge';
  }
  
  state.isRunning = false;
  els.btnGenerate.style.display = 'block';
  els.btnStop.style.display = 'none';
}


// --- EVENT LISTENERS ---

// Inputs delegation
els.subjectList.addEventListener('click', (e) => {
  if (e.target.classList.contains('del-btn')) {
    const id = e.target.dataset.id;
    state.subjects = state.subjects.filter(s => s.id !== id);
    renderSubjects();
  }
});

els.subjectList.addEventListener('input', (e) => {
  const id = e.target.dataset.id;
  const sub = state.subjects.find(s => s.id === id);
  if (!sub) return;
  if (e.target.classList.contains('sub-name-input')) sub.name = e.target.value;
  if (e.target.classList.contains('sub-lec-input')) sub.lectures = parseInt(e.target.value) || 1;
});

els.slotList.addEventListener('click', (e) => {
  if (e.target.classList.contains('del-btn')) {
    const id = e.target.dataset.id;
    state.timeSlots = state.timeSlots.filter(s => s.id !== id);
    renderSlots();
  }
});
els.slotList.addEventListener('input', (e) => {
  const id = e.target.dataset.id;
  const slot = state.timeSlots.find(s => s.id === id);
  if (!slot) return;
  if (e.target.classList.contains('slot-name-input')) slot.name = e.target.value;
});

// Adds
els.btnAddSubject.onclick = () => {
  const colors = ['#f5a623', '#5b8dee', '#4caf7d', '#9b73d8', '#e05c5c', '#e8834a'];
  state.subjects.push({
    id: uid(),
    name: 'New Subject',
    lectures: 2,
    color: colors[state.subjects.length % colors.length]
  });
  renderSubjects();
};
els.btnAddSlot.onclick = () => {
  state.timeSlots.push({ id: uid(), name: 'New Slot' });
  renderSlots();
};

// Constraints
els.maxPerDay.addEventListener('change', (e) => {
  state.constraints.maxPerDay = parseInt(e.target.value) || 3;
});
els.fixedSlots.addEventListener('change', (e) => {
  state.constraints.fixedSlots = e.target.checked;
});

// Speed
const speeds = [0, 50, 200, 500]; // ms
els.speedRange.addEventListener('input', (e) => {
  const val = parseInt(e.target.value);
  state.speedMs = speeds[val];
  els.speedDisplay.textContent = state.speedMs === 0 ? 'Delay: None (Instant)' : `Delay: ${state.speedMs}ms`;
});

// Actions
els.btnGenerate.onclick = startGeneration;
els.btnStop.onclick = () => { state.shouldStop = true; };

els.btnRandom.onclick = () => {
  log('Randomizing constraints...', 'info');
  // Shuffle subjects, random lectures
  state.subjects.forEach(s => s.lectures = Math.floor(Math.random() * 3) + 1);
  state.constraints.maxPerDay = Math.floor(Math.random() * 2) + 2;
  els.maxPerDay.value = state.constraints.maxPerDay;
  renderSubjects();
  showToast('Randomized constraints');
};

els.btnClearLog.onclick = () => {
  els.algoLog.innerHTML = '';
};

// Save / Load
els.btnSave.onclick = () => {
  const data = {
    subjects: state.subjects,
    timeSlots: state.timeSlots,
    activeDays: state.activeDays,
    constraints: state.constraints
  };
  localStorage.setItem('smartGridData', JSON.stringify(data));
  showToast('Configuration saved!');
};

els.btnLoad.onclick = () => {
  const dataStr = localStorage.getItem('smartGridData');
  if (dataStr) {
    const data = JSON.parse(dataStr);
    state.subjects = data.subjects;
    state.timeSlots = data.timeSlots;
    state.activeDays = data.activeDays;
    state.constraints = data.constraints;
    
    renderSubjects();
    renderSlots();
    renderDays();
    els.maxPerDay.value = state.constraints.maxPerDay;
    els.fixedSlots.checked = state.constraints.fixedSlots;
    
    showToast('Configuration loaded!');
    log('Loaded config from memory.', 'info');
  } else {
    showToast('No saved config found.');
  }
};

els.btnReset.onclick = () => {
  location.reload();
};

// Theme toggle
els.themeBtn.onclick = () => {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  document.documentElement.setAttribute('data-theme', isDark ? 'light' : 'dark');
};

// Export Functionality
els.btnExportImg.onclick = async () => {
  if (state.grid.length === 0 || !state.grid[0][0]) {
    showToast('Generate a timetable first!');
    return;
  }
  showToast('Generating Image...');
  try {
    const canvas = await html2canvas(els.gridWrap, {
      backgroundColor: getComputedStyle(document.body).getPropertyValue('--bg').trim(),
      scale: 2 // High resolution
    });
    const link = document.createElement('a');
    link.download = 'timetable.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Image downloaded!');
  } catch (err) {
    console.error(err);
    showToast('Failed to export image.');
  }
};

els.btnExportPDF.onclick = async () => {
  if (state.grid.length === 0 || !state.grid[0][0]) {
    showToast('Generate a timetable first!');
    return;
  }
  showToast('Generating PDF...');
  try {
    const canvas = await html2canvas(els.gridWrap, {
      backgroundColor: getComputedStyle(document.body).getPropertyValue('--bg').trim(),
      scale: 2
    });
    const imgData = canvas.toDataURL('image/png');
    const { jsPDF } = window.jspdf;
    
    // Create A4 landscape PDF
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });
    
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    
    const imgProps = pdf.getImageProperties(imgData);
    const ratio = imgProps.width / imgProps.height;
    
    let renderWidth = pdfWidth - 20; // 10mm margin
    let renderHeight = renderWidth / ratio;
    
    if (renderHeight > pdfHeight - 20) {
      renderHeight = pdfHeight - 20;
      renderWidth = renderHeight * ratio;
    }
    
    const x = (pdfWidth - renderWidth) / 2;
    const y = (pdfHeight - renderHeight) / 2;
    
    pdf.addImage(imgData, 'PNG', x, y, renderWidth, renderHeight);
    pdf.save('timetable.pdf');
    showToast('PDF downloaded!');
  } catch (err) {
    console.error(err);
    showToast('Failed to export PDF.');
  }
};

// INIT
els.maxPerDay.value = state.constraints.maxPerDay;
renderSubjects();
renderSlots();
renderDays();
buildEmptyGrid();
