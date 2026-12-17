(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const dayKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const formatTime = value => new Date(value).toLocaleString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const fixture = name => ({ name, url: `./assets/${name}` });
  const main = $('#main'), modal = $('#modal');
  const blobUrls = [];
  let data, route = '', userName = 'demo.admin', selectedStudent = null, selectedLog = null, dialogState = null, toastTimer;
  let filters, sort, pendingFiles;
  let returnFocus = null;

  function seed() {
    const names = ['Lina Haddad', 'Omar Khalil', 'Sara Mansour', 'Youssef Nasser', 'Maya Saleh', 'Adam Ibrahim', 'Nour Hamdan', 'Kareem Abbas', 'Dalia Faris', 'Zaid Saad', 'Rana Qasem', 'Tariq Hassan', 'Hala Amin', 'Sami Darwish', 'Reem Issa', 'Fadi Najjar', 'Leen Awad', 'Basil Taha', 'Aya Zaki', 'Rami Saeed', 'Dana Salim', 'Anas Maher', 'Salma Adel', 'Ali Samir'];
    const students = names.map((name, i) => ({ id: 2026001 + i, name, phone: `+962 77 000 ${1000 + i}`, active: ![10, 18, 23].includes(i), cardId: 4101 + i, rfid: `04:A3:${(i + 32).toString(16).toUpperCase()}:8C:71`, faces: ['front', 'left', 'right'].map((angle, n) => ({ id: 7101 + i * 5 + n, ...fixture(`${i === 1 && n < 2 ? 'omar' : 'lina'}-${angle}.png`) })) }));
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const at = (days, hours, minutes) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + days, hours, minutes).toISOString();
    const logs = [];
    students.forEach((s, i) => {
      const common = { studentId: s.id, studentName: s.name, rfid: s.rfid, photo: './assets/lina-front.png' };
      if (s.active) {
        logs.push({ ...common, id: 8421 + i, time: at(0, 7, 37 + i * 2), success: true, type: i % 3 === 0 ? 'Face + RFID' : 'RFID', reason: '' });
        logs.push({ ...common, id: 8300 + s.id % 100, time: at(-1, 7, 40 + s.id % 30), success: true, type: 'Face + RFID', reason: '' });
      } else logs.push({ ...common, id: 8460 + s.id % 100, time: at(0, 8, s.id % 20), success: false, type: 'RFID', reason: 'Student inactive' });
    });
    data = { students, logs: logs.sort((a, b) => b.time.localeCompare(a.time)), users: ['demo.admin'], nextStudent: 2026025, nextCard: 4125, nextFace: 7300 };
    filters = { dashboard: { query: '', status: 'all', day: 'all', type: 'all' }, attendance: { query: '', status: 'all', day: 'all', type: 'all' }, students: { query: '', status: 'all' } };
    sort = { dashboard: { key: 'time', direction: -1 }, attendance: { key: 'time', direction: -1 }, students: { key: 'id', direction: 1 } };
    pendingFiles = { addStudent: ['jana-front.png', 'jana-left.png', 'jana-right.png'].map(fixture), updateFace: [fixture('lina-front.png')], addFaces: ['omar-front.png', 'omar-left.png'].map(fixture) };
    selectedStudent = selectedLog = null;
  }

  function toast(message) {
    clearTimeout(toastTimer); const node = $('#toast'); node.textContent = message; node.hidden = false;
    toastTimer = setTimeout(() => { node.hidden = true; }, 4200);
  }
  const button = (text, action, style = '', disabled = false) => `<button type="button" class="btn ${style}" data-action="${action}"${disabled ? ' disabled' : ''}>${text}</button>`;
  const field = (label, name, value = '', options = '') => `<div class="field"><label for="${name}">${label}</label><input id="${name}" name="${name}" value="${escape(value)}" ${options}></div>`;
  const stat = (label, value, color = '') => `<div class="stat"><div class="stat-label">${label}</div><div class="stat-value ${color}" data-stat="${label}">${escape(value)}</div></div>`;
  const heading = (title, subtitle, badge = '') => `<header class="page-heading"><div><h1>${title}</h1><p>${subtitle}</p></div>${badge ? `<span class="count-pill">${badge}</span>` : ''}</header>`;
  const check = value => `<input type="checkbox" ${value ? 'checked' : ''} disabled aria-label="${value ? 'Yes' : 'No'}">`;

  function render() {
    document.title = `QRA System · ${route === 'login' ? 'Login' : { dashboard: 'Dashboard', students: 'Students', attendance: 'Attendance Logs', settings: 'Settings' }[route]} · Portfolio demo`;
    $('#login-screen').hidden = route !== 'login'; $('#app-screen').hidden = route === 'login';
    $('#session-name').textContent = userName;
    document.querySelectorAll('.sidebar nav a').forEach(a => {
      if (a.hash === `#${route}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    main.className = route === 'settings' ? 'settings-page' : '';
    if (route === 'login') return;
    if (route === 'settings') { renderSettings(); return; }
    const today = dayKey(new Date());
    const todayLogs = data.logs.filter(l => dayKey(new Date(l.time)) === today);
    if (route === 'students') {
      main.innerHTML = heading('Students', 'Manage student records, cards, and face images', `${data.students.length} students`)
        + `<section class="stats" aria-label="Student statistics">${stat('Total Students', data.students.length)}${stat('Active Students', data.students.filter(s => s.active).length, 'green')}${stat('Inactive Students', data.students.filter(s => !s.active).length, 'red')}</section>`
        + `<section class="table-panel" aria-label="Student records"><div class="panel-heading"><div><h2>All Students</h2><p>Add, edit, deactivate, or delete student records</p></div><div class="actions">${button('Add Student', 'add-student', 'green')}${button('Edit Selected', 'edit-student', 'amber', !selectedStudent)}${button('Active\\Block', 'toggle-student', 'cyan', !selectedStudent)}${button('Delete', 'delete-student', 'red', !selectedStudent)}${button('Refresh', 'refresh')}</div></div>${filterMarkup()}<div class="table-scroll" tabindex="0" aria-label="Scrollable students table"><table class="students-table" aria-label="Students"><colgroup><col style="width:100px"><col style="width:220px"><col style="width:180px"><col style="width:100px"><col style="width:100px"><col></colgroup><thead></thead><tbody></tbody></table></div><p class="table-help">Select a row to manage a student. Double-click or press Enter to edit.</p></section>`;
    } else {
      const dashboard = route === 'dashboard';
      main.innerHTML = heading(dashboard ? 'Dashboard' : 'Attendance Logs', dashboard ? 'Monitor attendance logs and recent activity' : 'View and edit attendance log records', dashboard ? 'Today' : `${data.logs.length} records`)
        + `<section class="stats ${dashboard ? 'four' : ''}" aria-label="Attendance statistics">${dashboard ? stat('Total Students', data.students.length) : ''}${stat(dashboard ? 'Attendance Logs' : 'Total Logs', data.logs.length)}${stat(dashboard ? 'Present Today' : 'Success Today', dashboard ? new Set(todayLogs.filter(l => l.success).map(l => l.studentId)).size : todayLogs.filter(l => l.success).length, 'green')}${dashboard ? stat('Last Update', data.logs.length ? formatTime(data.logs.reduce((a, b) => a.time > b.time ? a : b).time) : '--', 'date') : stat('Failed Today', todayLogs.filter(l => !l.success).length, 'red')}</section>`
        + `<section class="table-panel" aria-label="Attendance records"><div class="panel-heading"><div><h2>${dashboard ? 'Recent Attendance Logs' : 'All Attendance Logs'}</h2><p>${dashboard ? 'Latest attendance records' : 'Double click or select a row to edit'}</p></div><div class="actions">${dashboard ? button('View Details', 'view-log', 'secondary', !selectedLog) : button('Edit Selected', 'edit-log', 'amber', !selectedLog)}${button('Refresh', 'refresh')}</div></div>${filterMarkup()}<div class="table-scroll" tabindex="0" aria-label="Scrollable attendance table"><table class="logs-table" aria-label="Attendance logs"><colgroup><col style="width:80px"><col style="width:100px"><col style="width:220px"><col style="width:180px"><col style="width:180px"><col style="width:100px"><col style="width:140px"><col></colgroup><thead></thead><tbody></tbody></table></div><p class="table-help">${dashboard ? 'Select a row and choose View Details, or double-click to open.' : 'Select a row, then Edit Selected. Double-click or press Enter also opens the editor.'}</p></section>`;
    }
    updateTable();
  }

  function filterMarkup() {
    const f = filters[route], student = route === 'students';
    const select = (label, name, values) => `<div class="filter-field"><label for="filter-${name}">${label}</label><select id="filter-${name}" data-filter="${name}">${values.map(([v, text]) => `<option value="${v}"${f[name] === v ? ' selected' : ''}>${text}</option>`).join('')}</select></div>`;
    return `<div class="filters"><div class="filter-field search"><label for="search-records">${student ? 'Search students' : 'Search attendance'}</label><input id="search-records" type="search" placeholder="${student ? 'Name, student ID, phone, or RFID' : 'Name, student ID, log ID, or RFID'}" value="${escape(f.query)}" data-filter="query" autocomplete="off"></div>${select('Status', 'status', student ? [['all', 'All students'], ['active', 'Active'], ['inactive', 'Inactive']] : [['all', 'All results'], ['success', 'Success'], ['failed', 'Failed']])}${student ? '' : select('Date', 'day', [['all', 'All dates'], ['today', 'Today'], ['previous', 'Previous day']])}${student ? '' : select('Log type', 'type', [['all', 'All types'], ['RFID', 'RFID'], ['Face + RFID', 'Face + RFID'], ['Manual', 'Manual']])}<span id="results-count" class="results-count" aria-live="polite"></span></div>`;
  }

  function getRows() {
    const f = filters[route], student = route === 'students';
    const query = f.query.trim().toLowerCase();
    const today = dayKey(new Date()), previous = new Date(); previous.setDate(previous.getDate() - 1);
    let rows = (student ? data.students : data.logs).filter(row => {
      const text = student ? `${row.id} ${row.name} ${row.phone} ${row.rfid}` : `${row.id} ${row.studentId} ${row.studentName} ${row.rfid} ${row.reason}`;
      if (!text.toLowerCase().includes(query)) return false;
      if (student) return f.status === 'all' || row.active === (f.status === 'active');
      return (f.status === 'all' || row.success === (f.status === 'success')) && (f.type === 'all' || row.type === f.type) && (f.day === 'all' || dayKey(new Date(row.time)) === (f.day === 'today' ? today : dayKey(previous)));
    });
    const { key, direction } = sort[route];
    return rows.sort((a, b) => (typeof a[key] === 'string' ? a[key].localeCompare(b[key], undefined, { numeric: true }) : Number(a[key]) - Number(b[key])) * direction);
  }

  function updateTable() {
    if (!filters[route]) return;
    const student = route === 'students', rows = getRows(), table = $('table', main);
    const columns = student ? [['id', 'Student ID'], ['name', 'Name'], ['phone', 'Phone Number'], ['active', 'Active'], ['cardId', 'Card ID'], ['rfid', 'Card RFID']] : [['id', 'Log ID'], ['studentId', 'Student ID'], ['studentName', 'Student Name'], ['rfid', 'Card RFID'], ['time', 'Log Time'], ['success', 'Success'], ['type', 'Log Type'], ['reason', 'Failure Reason']];
    if (student && !rows.some(r => r.id === selectedStudent)) selectedStudent = null;
    if (!student && !rows.some(r => r.id === selectedLog)) selectedLog = null;
    $('thead', table).innerHTML = `<tr>${columns.map(([key, title]) => `<th scope="col" aria-sort="${sort[route].key === key ? sort[route].direction === 1 ? 'ascending' : 'descending' : 'none'}"><button type="button" data-sort="${key}" aria-label="Sort by ${title}">${title}</button></th>`).join('')}</tr>`;
    $('tbody', table).innerHTML = rows.length ? rows.map(row => `<tr tabindex="0" data-row="${row.id}" aria-selected="${row.id === (student ? selectedStudent : selectedLog)}" aria-label="${escape(student ? row.name : `${row.studentName}, log ${row.id}`)}">${columns.map(([key]) => `<td${['active', 'success'].includes(key) ? ' class="center"' : ''}>${['active', 'success'].includes(key) ? check(row[key]) : escape(key === 'time' ? formatTime(row[key]) : row[key])}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${columns.length}" class="empty-cell">No ${student ? 'students' : 'attendance logs'} match these filters.<br><button type="button" data-action="clear-filters">Clear filters</button></td></tr>`;
    $('#results-count').textContent = `${rows.length} of ${student ? data.students.length : data.logs.length} ${student ? 'students' : 'records'}`;
    updateSelectionButtons();
  }

  function updateSelectionButtons() {
    for (const action of ['edit-student', 'toggle-student', 'delete-student', 'edit-log', 'view-log']) {
      const node = $(`[data-action="${action}"]`, main); if (node) node.disabled = ['edit-log', 'view-log'].includes(action) ? !selectedLog : !selectedStudent;
    }
  }

  function studentOptions() { return `<datalist id="student-options">${data.students.map(s => `<option value="${s.id}">${escape(s.name)}${s.active ? '' : ' (inactive)'}</option>`).join('')}</datalist>`; }
  function settingsStudent(label, id, value) { const s = data.students.find(s => s.id === value); return field(label, id, value, 'required inputmode="numeric" list="student-options" pattern="[0-9]+"') + `<span class="student-reference" data-reference="${id}">${escape(s?.name || '')}</span>`; }
  function picker(key, multiple = false, green = false) { return `<div class="field"><label for="files-${key}">${key === 'updateFace' ? 'Choose New Image' : 'Choose Images'}</label><div class="file-picker ${green ? 'green' : ''}"><input id="files-${key}" type="file" accept="image/png,image/jpeg,image/webp,image/bmp" data-files="${key}" ${multiple ? 'multiple' : ''}></div><div id="list-${key}">${fileMarkup(key)}</div><span class="hint">Synthetic sample images are preselected. Files stay in this tab; 5 MB maximum per image.</span></div>`; }
  function fileMarkup(key) {
    const files = pendingFiles[key];
    return `<p class="selected-file">${files.length} image(s) selected</p>${files.length ? `<ul class="file-names">${files.map((file, i) => `<li><span>${escape(file.name)}</span><button type="button" data-remove-file="${key}" data-index="${i}" aria-label="Remove ${escape(file.name)}">Remove</button></li>`).join('')}</ul>` : ''}`;
  }
  function formErrorMarkup() { return '<p class="dialog-error" role="alert" hidden></p>'; }
  function renderSettings() {
    const first = data.students[0]?.id || '', second = data.students[1]?.id || first;
    main.innerHTML = heading('Settings', 'Manage card replacement, face images, and system users') + studentOptions()
      + `<section class="settings-card"><h2>Replace Card</h2><p>Deactivate current card and assign a new RFID card</p><form id="replace-card-form">${settingsStudent('Student ID', 'replace-student', first)}${field('New Card RFID', 'new-rfid', '04:B7:92:6D:10', 'required maxlength="40"')}${formErrorMarkup()}<button class="btn" type="submit">Replace Card</button></form></section>`
      + `<section class="settings-card"><h2>Update Student Face</h2><p>Replace an existing face image by Face Embedding ID</p><form id="update-face-form">${settingsStudent('Student ID', 'update-student', first)}${field('Face Embedding ID', 'embedding-id', data.students[0]?.faces[0]?.id || '', 'required type="number" min="1"')}${picker('updateFace')}${formErrorMarkup()}<button class="btn" type="submit">Update Face</button></form></section>`
      + `<section class="settings-card"><h2>Add Student Face</h2><p>Add one or more face images up to the maximum allowed</p><form id="add-faces-form">${settingsStudent('Student ID', 'enroll-student', second)}${picker('addFaces', true, true)}${formErrorMarkup()}<button class="btn" type="submit">Add Face Images</button></form></section>`
      + `<section class="settings-card"><h2>Create User</h2><p>Add a new system user account</p><form id="create-user-form">${field('User Name', 'new-username', 'attendance.operator', 'required maxlength="50" autocomplete="off"')}${field('Password', 'new-password', 'Portfolio2026!', 'required type="password" minlength="6" autocomplete="off"')}<p class="selected-file">Use fictional credentials. This creates a demo user only.</p>${formErrorMarkup()}<button class="btn purple" type="submit">Create User</button></form></section>`;
  }

  function openDialog(title, subtitle, body, formId, saveLabel = 'Save', style = '') {
    returnFocus = document.activeElement;
    $('#dialog-content').innerHTML = `<h2 id="dialog-title">${title}</h2><p class="dialog-subtitle">${subtitle}</p><form id="${formId}">${body}${formErrorMarkup()}<div class="dialog-actions">${button('Cancel', 'close-dialog', 'secondary')}<button class="btn ${style}" type="submit">${saveLabel}</button></div></form>`;
    modal.showModal();
    const firstInput = $('input:not([readonly]),select,textarea', modal); if (firstInput) firstInput.focus();
  }
  function closeDialog() { modal.close(); dialogState = null; if (returnFocus?.isConnected) returnFocus.focus(); else main.focus({ preventScroll: true }); }
  function studentDialog(add = false) {
    const s = data.students.find(s => s.id === selectedStudent); if (!add && !s) return;
    dialogState = { type: add ? 'add' : 'student', id: s?.id };
    if (add) pendingFiles.addStudent = ['jana-front.png', 'jana-left.png', 'jana-right.png'].map(fixture);
    const body = (add ? '' : field('Student ID', 'student-id', s.id, 'readonly')) + field('Name', 'student-name', add ? 'Jana Yousef' : s.name, 'required maxlength="80"') + field('Phone Number', 'student-phone', add ? '+962 77 000 1025' : s.phone, 'required type="tel" maxlength="30"') + (add ? field('Card RFID', 'student-rfid', `04:A3:${(data.nextStudent - 2026001 + 33).toString(16).toUpperCase()}:8C:71`, 'required maxlength="40"') + picker('addStudent', true) : '');
    openDialog(add ? 'Add Student' : 'Edit Student', add ? 'Create a student with card and face images' : 'Update student information', body, 'student-form', 'Save', add ? 'green' : '');
  }
  function logDialog() {
    const log = data.logs.find(l => l.id === selectedLog); if (!log) return;
    dialogState = { type: 'log', id: log.id };
    openDialog('Edit Attendance Log', 'Update selected attendance log', field('Log ID', 'log-id', log.id, 'readonly') + `<div class="field"><label for="log-type">Log Type</label><select id="log-type" name="log-type">${['RFID', 'Face + RFID', 'Manual'].map(t => `<option${log.type === t ? ' selected' : ''}>${t}</option>`).join('')}</select></div><label class="check-field"><input id="log-success" type="checkbox"${log.success ? ' checked' : ''}> Is Success</label><div class="field"><label for="log-reason">Failure Reason</label><textarea id="log-reason" rows="4" maxlength="250"${log.success ? ' disabled' : ' required'}>${escape(log.reason)}</textarea></div>`, 'log-form');
  }
  function logDetails() {
    const log = data.logs.find(l => l.id === selectedLog); if (!log) return;
    returnFocus = document.activeElement; dialogState = { type: 'details', id: log.id };
    $('#dialog-content').innerHTML = `<h2 id="dialog-title">Attendance Log Details</h2><p>Captured Photo · synthetic sample</p><img class="details-photo" src="${escape(log.photo)}" alt="Synthetic student avatar"><dl class="details">${[['Log ID', log.id], ['Student ID', log.studentId], ['Student Name', log.studentName], ['Log Type', log.type], ['Log Time', formatTime(log.time)], ['Status', log.success ? 'Success' : 'Failed'], ['Failure Reason', log.reason || 'N/A'], ['Card RFID', log.rfid]].map(([k, v]) => `<dt>${k}</dt><dd>${escape(v)}</dd>`).join('')}</dl><div class="dialog-actions">${button('Close', 'close-dialog', 'secondary')}${button('Edit Log', 'details-edit', 'amber')}</div>`;
    modal.showModal();
  }
  function confirmDialog(type) {
    const student = data.students.find(s => s.id === selectedStudent);
    if (type === 'delete' && !student) return;
    dialogState = { type, id: student?.id };
    openDialog(type === 'reset' ? 'Reset portfolio demo?' : 'Delete Student', type === 'reset' ? 'Restore the fictional roster, attendance records, and sample forms. All changes in this tab will be cleared.' : `Delete student: ${student.name}? Historical attendance records will remain.`, '', 'confirm-form', type === 'reset' ? 'Reset demo' : 'Delete', 'red');
  }

  function showError(form, message) { const error = $('.dialog-error', form); error.textContent = message; error.hidden = false; }
  function value(id) { return document.getElementById(id).value.trim(); }
  function lookup(id) { const s = data.students.find(s => s.id === Number(value(id))); if (!s) throw new Error('Student not found. Choose a student ID from the current roster.'); return s; }
  function requireValue(text, label) { if (!text) throw new Error(`${label} is required.`); return text; }
  function rfidAvailable(rfid, exceptId = null) { if (data.students.some(s => s.id !== exceptId && s.rfid.toLowerCase() === rfid.toLowerCase())) throw new Error('This RFID card is already assigned to another student.'); }

  document.addEventListener('submit', event => {
    const form = event.target; if (!(form instanceof HTMLFormElement)) return; event.preventDefault();
    if (form.id === 'login-form') {
      const name = value('login-username');
      if (!name) { toast('Enter a demo username.'); $('#login-username').focus(); return; }
      userName = name; location.hash = 'dashboard'; return;
    }
    try {
      const error = $('.dialog-error', form); if (error) error.hidden = true;
      if (form.id === 'student-form') {
        const name = requireValue(value('student-name'), 'Name'), phone = requireValue(value('student-phone'), 'Phone number');
        if (dialogState.type === 'add') {
          const rfid = requireValue(value('student-rfid'), 'Card RFID'); rfidAvailable(rfid);
          if (pendingFiles.addStudent.length < 1 || pendingFiles.addStudent.length > 5) throw new Error('Select between one and five face images.');
          const s = { id: data.nextStudent++, cardId: data.nextCard++, name, phone, rfid, active: true, faces: pendingFiles.addStudent.map(f => ({ ...f, id: data.nextFace++ })) };
          data.students.push(s); selectedStudent = s.id;
        } else {
          const s = data.students.find(s => s.id === dialogState.id); s.name = name; s.phone = phone;
          data.logs.filter(l => l.studentId === s.id).forEach(l => { l.studentName = name; });
        }
        closeDialog(); render(); toast('Student saved successfully.');
      } else if (form.id === 'log-form') {
        const log = data.logs.find(l => l.id === dialogState.id), success = $('#log-success').checked;
        const reason = success ? '' : requireValue(value('log-reason'), 'Failure reason');
        Object.assign(log, { type: value('log-type'), success, reason });
        closeDialog(); render(); toast('Attendance log updated successfully.');
      } else if (form.id === 'confirm-form') {
        const type = dialogState.type, id = dialogState.id; closeDialog();
        if (type === 'reset') { blobUrls.forEach(url => URL.revokeObjectURL(url)); blobUrls.length = 0; seed(); $('#login-form').reset(); }
        else { data.students = data.students.filter(s => s.id !== id); selectedStudent = null; }
        render(); toast(type === 'reset' ? 'Demo restored to its original sample data.' : 'Student deleted. Historical attendance is preserved.');
      } else if (form.id === 'replace-card-form') {
        const s = lookup('replace-student'), rfid = requireValue(value('new-rfid'), 'Card RFID'); rfidAvailable(rfid, s.id); s.rfid = rfid;
        toast(`Card replaced successfully for ${s.name}.`);
      } else if (form.id === 'update-face-form') {
        const s = lookup('update-student'), face = s.faces.find(f => f.id === Number(value('embedding-id')));
        if (!face) throw new Error('Face embedding not found for this student. Select an existing embedding ID.');
        if (pendingFiles.updateFace.length !== 1) throw new Error('Please choose one image.');
        Object.assign(face, pendingFiles.updateFace[0]); toast(`Face updated successfully for ${s.name}.`);
      } else if (form.id === 'add-faces-form') {
        const s = lookup('enroll-student'), files = pendingFiles.addFaces;
        if (!files.length) throw new Error('Please choose at least one image.');
        if (files.length + s.faces.length > 5) throw new Error(`This student has ${s.faces.length} images. A maximum of five images is allowed.`);
        s.faces.push(...files.map(f => ({ ...f, id: data.nextFace++ }))); toast(`Face images added successfully for ${s.name}. ${s.faces.length} of 5 enrolled.`);
      } else if (form.id === 'create-user-form') {
        const name = requireValue(value('new-username'), 'User name');
        if (data.users.some(u => u.toLowerCase() === name.toLowerCase())) throw new Error('This demo user name already exists.');
        data.users.push(name); $('#new-username').value = ''; $('#new-password').value = ''; toast(`Demo user ${name} created successfully.`);
      }
    } catch (error) { showError(form, error.message); }
  });

  function setSelection(row) {
    const id = Number(row.dataset.row); if (route === 'students') selectedStudent = id; else selectedLog = id;
    main.querySelectorAll('tbody tr[data-row]').forEach(tr => tr.setAttribute('aria-selected', String(tr === row)));
    updateSelectionButtons();
  }
  function openSelected() { if (route === 'students') studentDialog(); else if (route === 'dashboard') logDetails(); else logDialog(); }
  document.addEventListener('click', event => {
    const action = event.target.closest('[data-action]');
    if (action) {
      switch (action.dataset.action) {
        case 'add-student': studentDialog(true); break;
        case 'edit-student': studentDialog(); break;
        case 'edit-log': logDialog(); break;
        case 'view-log': logDetails(); break;
        case 'details-edit': closeDialog(); logDialog(); break;
        case 'delete-student': confirmDialog('delete'); break;
        case 'toggle-student': { const s = data.students.find(s => s.id === selectedStudent); if (s) { s.active = !s.active; render(); toast(`${s.name} is now ${s.active ? 'active' : 'inactive'}.`); } break; }
        case 'refresh': render(); toast('Records refreshed from the current demo data.'); break;
        case 'clear-filters': Object.assign(filters[route], { query: '', status: 'all', day: 'all', type: 'all' }); render(); break;
        case 'close-dialog': closeDialog(); break;
      }
      return;
    }
    const remove = event.target.closest('[data-remove-file]');
    if (remove) { const key = remove.dataset.removeFile; pendingFiles[key].splice(Number(remove.dataset.index), 1); document.getElementById(`list-${key}`).innerHTML = fileMarkup(key); return; }
    const header = event.target.closest('[data-sort]');
    if (header) { const s = sort[route]; s.direction = s.key === header.dataset.sort ? -s.direction : 1; s.key = header.dataset.sort; updateTable(); $(`[data-sort="${s.key}"]`, main).focus(); return; }
    const row = event.target.closest('tr[data-row]'); if (row) setSelection(row);
  });
  main.addEventListener('dblclick', event => { const row = event.target.closest('tr[data-row]'); if (row) { setSelection(row); openSelected(); } });
  main.addEventListener('keydown', event => {
    const row = event.target.closest('tr[data-row]'); if (!row) return;
    if (event.key === 'Enter') { event.preventDefault(); setSelection(row); openSelected(); }
    if (event.key === ' ' || event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); const next = event.key === ' ' ? row : event.key === 'ArrowDown' ? row.nextElementSibling : row.previousElementSibling;
      if (next?.dataset.row) { next.focus(); setSelection(next); }
    }
  });
  main.addEventListener('input', event => {
    const node = event.target;
    if (node.dataset.filter && node.tagName === 'INPUT') { filters[route][node.dataset.filter] = node.value; updateTable(); }
    if (['replace-student', 'update-student', 'enroll-student'].includes(node.id)) {
      const s = data.students.find(s => String(s.id) === node.value); $(`[data-reference="${node.id}"]`, main).textContent = s ? `${s.name} · ${s.faces.length} / 5 face images` : 'Student not found';
      if (node.id === 'update-student') $('#embedding-id').value = s?.faces[0]?.id || '';
    }
  });
  document.addEventListener('change', event => {
    const node = event.target;
    if (node.dataset.filter && node.tagName === 'SELECT') { filters[route][node.dataset.filter] = node.value; updateTable(); }
    if (node.id === 'log-success') { $('#log-reason').disabled = node.checked; $('#log-reason').required = !node.checked; if (node.checked) $('#log-reason').value = ''; }
    if (node.dataset.files) {
      const key = node.dataset.files, files = [...node.files]; if (!files.length) return;
      const form = node.closest('form');
      if (files.length > (key === 'updateFace' ? 1 : 5) || files.some(f => !['image/png', 'image/jpeg', 'image/webp', 'image/bmp'].includes(f.type) || f.size > 5 * 1024 * 1024)) {
        showError(form, 'Choose up to five PNG, JPEG, WebP, or BMP images, each no larger than 5 MB.'); node.value = ''; return;
      }
      pendingFiles[key] = files.map(file => { const url = URL.createObjectURL(file); blobUrls.push(url); return { name: file.name, url }; });
      document.getElementById(`list-${key}`).innerHTML = fileMarkup(key); $('.dialog-error', form).hidden = true;
    }
  });
  modal.addEventListener('cancel', event => { event.preventDefault(); closeDialog(); });
  modal.addEventListener('click', event => { if (event.target === modal) { const r = modal.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) closeDialog(); } });
  function setMenu(open) { $('#sidebar').classList.toggle('open', open); $('#menu-shade').hidden = !open; $('#open-menu').setAttribute('aria-expanded', String(open)); }
  $('#open-menu').addEventListener('click', () => setMenu(!$('#sidebar').classList.contains('open')));
  $('#menu-shade').addEventListener('click', () => { setMenu(false); $('#open-menu').focus(); });
  $('#sidebar').addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !modal.open) setMenu(false); });
  $('#reset-demo').addEventListener('click', () => confirmDialog('reset'));
  function navigate() {
    const next = location.hash.slice(1).toLowerCase() || 'login';
    if (!['login', 'dashboard', 'students', 'attendance', 'settings'].includes(next)) { location.hash = 'dashboard'; return; }
    if (modal.open) closeDialog(); route = next; setMenu(false); clearTimeout(toastTimer); $('#toast').hidden = true; render(); main.scrollTop = 0;
    if (route !== 'login') main.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', navigate);
  seed(); navigate();
})();
