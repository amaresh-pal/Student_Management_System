/* ═══════════════════════════════════════════════════════
   EduTrack — Student Management System
   Frontend JavaScript (app.js)
═══════════════════════════════════════════════════════ */

const API_BASE = 'http://localhost:8080/api/students';

// ── State ─────────────────────────────────────────────
let allStudents = [];
let currentStudentId = null; // id for modal/delete

// ══ INIT ══════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
    initNav();
    initSearch();
    initFilters();
    initForm();
    initModal();
    checkApiStatus();
    loadDashboard();
});

// ══ NAVIGATION ════════════════════════════════════════
function initNav() {
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', () => showPage(btn.dataset.page));
    });

    document.getElementById('addStudentBtn').addEventListener('click', () => {
        openAddForm();
        showPage('add-student');
    });
}

function showPage(name) {
    // Sidebar active
    document.querySelectorAll('.nav-item').forEach(b => {
        b.classList.toggle('active', b.dataset.page === name);
    });

    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

    const page = document.getElementById(name === 'add-student' ? 'add-studentPage' : name + 'Page');
    if (page) page.classList.add('active');

    // Page title / sub
    const titles = {
        dashboard:     ['Dashboard', 'Overview & analytics'],
        students:      ['Students', 'Browse & manage all students'],
        'add-student': ['Add Student', 'Register a new student'],
    };
    const [title, sub] = titles[name] || ['', ''];
    document.getElementById('pageTitle').textContent = title;
    document.getElementById('pageSub').textContent = sub;

    // Search bar only on students page
    const sw = document.getElementById('searchWrap');
    sw.style.display = name === 'students' ? 'flex' : 'none';

    // Load data per page
    if (name === 'dashboard') loadDashboard();
    if (name === 'students')  loadStudents();
}

// ══ API STATUS ════════════════════════════════════════
async function checkApiStatus() {
    const dot  = document.getElementById('statusDot');
    const text = document.getElementById('statusText');
    try {
        const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(3000) });
        if (res.ok) {
            dot.className = 'status-dot online';
            text.textContent = 'API Connected';
        } else throw new Error();
    } catch {
        dot.className = 'status-dot offline';
        text.textContent = 'API Offline';
    }
}

// ══ DASHBOARD ═════════════════════════════════════════
async function loadDashboard() {
    try {
        const [statsRes, studentsRes] = await Promise.all([
            fetch(`${API_BASE}/stats`),
            fetch(API_BASE),
        ]);

        if (!statsRes.ok || !studentsRes.ok) throw new Error('Failed to load data');

        const stats    = await statsRes.json();
        const students = await studentsRes.json();
        allStudents = students;

        // Stat cards
        document.getElementById('totalStudents').textContent  = stats.totalStudents ?? 0;
        document.getElementById('activeStudents').textContent = stats.activeStudents ?? 0;
        document.getElementById('graduatedStudents').textContent = stats.graduated ?? 0;
        const gpa = stats.averageGpa;
        document.getElementById('avgGpa').textContent = gpa ? parseFloat(gpa).toFixed(2) : '—';

        // Department bars
        renderDeptBars(stats.byDepartment || {});

        // Status breakdown
        renderStatusBreakdown(stats);

        // Recent students (last 5)
        renderRecentStudents(students.slice(-5).reverse());

    } catch (e) {
        console.error(e);
        showToast('Could not load dashboard. Is the backend running?', 'error');
        renderFallback();
    }
}

function renderDeptBars(byDept) {
    const container = document.getElementById('deptList');
    if (!Object.keys(byDept).length) {
        container.innerHTML = '<p class="loading-pulse">No department data</p>';
        return;
    }
    const max = Math.max(...Object.values(byDept));
    container.innerHTML = Object.entries(byDept).map(([dept, count]) => `
        <div class="dept-bar-item">
            <div class="dept-bar-label" title="${dept}">${dept}</div>
            <div class="dept-bar-track">
                <div class="dept-bar-fill" style="width:${Math.round((count / max) * 100)}%"></div>
            </div>
            <div class="dept-bar-count">${count}</div>
        </div>
    `).join('');
}

function renderStatusBreakdown(stats) {
    const items = [
        { label: 'Active',    count: stats.activeStudents   || 0, cls: 'sds-active' },
        { label: 'Inactive',  count: stats.inactiveStudents || 0, cls: 'sds-inactive' },
        { label: 'Graduated', count: stats.graduated        || 0, cls: 'sds-grad' },
        { label: 'Suspended', count: stats.suspended        || 0, cls: 'sds-susp' },
    ];
    document.getElementById('statusBreakdown').innerHTML = items.map(i => `
        <div class="status-breakdown-item">
            <div class="left">
                <div class="status-dot-sm ${i.cls}"></div>
                <span class="status-breakdown-name">${i.label}</span>
            </div>
            <div class="status-breakdown-count">${i.count}</div>
        </div>
    `).join('');
}

function renderRecentStudents(students) {
    const container = document.getElementById('recentStudents');
    if (!students.length) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon">◎</div><p>No students yet.</p></div>';
        return;
    }
    container.innerHTML = students.map(s => `
        <div class="recent-student-row" onclick="openStudentModal(${s.id})">
            <div class="avatar">${initials(s.firstName, s.lastName)}</div>
            <div class="recent-student-info">
                <div class="recent-student-name">${s.firstName} ${s.lastName}</div>
                <div class="recent-student-meta">${s.department || '—'} · ${s.course || '—'}</div>
            </div>
            <div class="recent-student-right">
                <span class="status-badge ${statusCls(s.status)}">${s.status}</span>
            </div>
        </div>
    `).join('');
}

function renderFallback() {
    ['deptList','statusBreakdown','recentStudents'].forEach(id => {
        document.getElementById(id).innerHTML =
            '<p style="color:var(--text-muted);font-size:.85rem">Backend not reachable — showing demo mode</p>';
    });
}

// ══ STUDENTS TABLE ════════════════════════════════════
async function loadStudents(params = {}) {
    const tbody = document.getElementById('studentsTableBody');
    tbody.innerHTML = '<tr><td colspan="8" class="loading-pulse">Loading students…</td></tr>';

    try {
        const url = new URL(API_BASE);
        Object.entries(params).forEach(([k, v]) => v && url.searchParams.set(k, v));
        const res = await fetch(url);
        if (!res.ok) throw new Error();
        const students = await res.json();
        allStudents = students;
        renderStudentsTable(students);
    } catch {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:40px;color:var(--danger)">
            Failed to load students. Make sure the backend is running on port 8080.</td></tr>`;
    }
}

function renderStudentsTable(students) {
    const tbody = document.getElementById('studentsTableBody');
    const meta  = document.getElementById('tableMeta');
    meta.textContent = `${students.length} student${students.length !== 1 ? 's' : ''} found`;

    if (!students.length) {
        tbody.innerHTML = `<tr><td colspan="8">
            <div class="empty-state"><div class="empty-icon">◎</div><p>No students match your search.</p></div>
        </td></tr>`;
        return;
    }

    tbody.innerHTML = students.map(s => `
        <tr>
            <td><span class="student-id-cell">${esc(s.studentId)}</span></td>
            <td><span class="name-cell">${esc(s.firstName)} ${esc(s.lastName)}</span></td>
            <td>${esc(s.department || '—')}</td>
            <td>${esc(s.course || '—')}</td>
            <td>${s.year ? s.year + (s.year === 1 ? 'st' : s.year === 2 ? 'nd' : s.year === 3 ? 'rd' : 'th') : '—'}</td>
            <td>${s.gpa ? `<span class="gpa-badge ${gpaCls(s.gpa)}">${parseFloat(s.gpa).toFixed(2)}</span>` : '—'}</td>
            <td><span class="status-badge ${statusCls(s.status)}">${s.status}</span></td>
            <td>
                <div class="table-actions">
                    <button class="btn-icon btn-icon-view"   onclick="openStudentModal(${s.id})">View</button>
                    <button class="btn-icon btn-icon-edit"   onclick="openEditForm(${s.id})">Edit</button>
                    <button class="btn-icon btn-icon-delete" onclick="openDeleteConfirm(${s.id}, '${esc(s.firstName)} ${esc(s.lastName)}')">Del</button>
                </div>
            </td>
        </tr>
    `).join('');
}

// ══ SEARCH & FILTERS ══════════════════════════════════
function initSearch() {
    let debounce;
    document.getElementById('searchInput').addEventListener('input', e => {
        clearTimeout(debounce);
        debounce = setTimeout(() => {
            loadStudents({ search: e.target.value });
        }, 350);
    });
}

function initFilters() {
    const fs = document.getElementById('filterStatus');
    const fd = document.getElementById('filterDept');

    const applyFilters = () => {
        loadStudents({
            status:     fs.value,
            department: fd.value,
        });
    };

    fs.addEventListener('change', applyFilters);
    fd.addEventListener('change', applyFilters);

    document.getElementById('clearFilters').addEventListener('click', () => {
        fs.value = '';
        fd.value = '';
        document.getElementById('searchInput').value = '';
        loadStudents();
    });
}

// ══ FORM (ADD / EDIT) ══════════════════════════════════
function initForm() {
    document.getElementById('studentForm').addEventListener('submit', handleFormSubmit);
    document.getElementById('cancelFormBtn').addEventListener('click', () => showPage('students'));
}

function openAddForm() {
    document.getElementById('editStudentId').value = '';
    document.getElementById('formTitle').textContent = 'Add New Student';
    document.getElementById('formSubtitle').textContent = 'Fill in the student details below';
    document.getElementById('submitFormBtn').textContent = 'Save Student';
    document.getElementById('studentForm').reset();
    document.getElementById('fStatus').value = 'ACTIVE';
}

function openEditForm(id) {
    const student = allStudents.find(s => s.id === id);
    if (!student) return;
    closeModal();

    document.getElementById('editStudentId').value = id;
    document.getElementById('formTitle').textContent = 'Edit Student';
    document.getElementById('formSubtitle').textContent = `Editing ${student.firstName} ${student.lastName}`;
    document.getElementById('submitFormBtn').textContent = 'Update Student';

    // Populate fields
    setVal('fStudentId',    student.studentId);
    setVal('fFirstName',    student.firstName);
    setVal('fLastName',     student.lastName);
    setVal('fEmail',        student.email);
    setVal('fPhone',        student.phone || '');
    setVal('fDob',          student.dateOfBirth || '');
    setVal('fGender',       student.gender || '');
    setVal('fAddress',      student.address || '');
    setVal('fDepartment',   student.department || '');
    setVal('fCourse',       student.course || '');
    setVal('fYear',         student.year || '');
    setVal('fGpa',          student.gpa || '');
    setVal('fStatus',       student.status || 'ACTIVE');
    setVal('fEnrolledDate', student.enrolledDate || '');

    showPage('add-student');
}

async function handleFormSubmit(e) {
    e.preventDefault();

    const editId = document.getElementById('editStudentId').value;
    const isEdit = !!editId;

    const body = {
        studentId:    g('fStudentId'),
        firstName:    g('fFirstName'),
        lastName:     g('fLastName'),
        email:        g('fEmail'),
        phone:        g('fPhone') || null,
        dateOfBirth:  g('fDob')   || null,
        gender:       g('fGender')     || null,
        address:      g('fAddress')    || null,
        department:   g('fDepartment') || null,
        course:       g('fCourse')     || null,
        year:         g('fYear')  ? parseInt(g('fYear'))    : null,
        gpa:          g('fGpa')   ? parseFloat(g('fGpa'))   : null,
        status:       g('fStatus') || 'ACTIVE',
        enrolledDate: g('fEnrolledDate') || null,
    };

    // Basic validation
    if (!body.studentId || !body.firstName || !body.lastName || !body.email) {
        showToast('Please fill in all required fields.', 'warning');
        return;
    }

    const btn = document.getElementById('submitFormBtn');
    btn.disabled = true;
    btn.textContent = isEdit ? 'Updating…' : 'Saving…';

    try {
        const url = isEdit ? `${API_BASE}/${editId}` : API_BASE;
        const method = isEdit ? 'PUT' : 'POST';
        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Request failed');

        showToast(isEdit ? 'Student updated successfully!' : 'Student added successfully!', 'success');
        showPage('students');
        loadStudents();
    } catch (err) {
        showToast(err.message || 'Something went wrong.', 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = isEdit ? 'Update Student' : 'Save Student';
    }
}

// ══ MODAL (STUDENT DETAIL) ════════════════════════════
function initModal() {
    document.getElementById('modalClose').addEventListener('click',  closeModal);
    document.getElementById('modalClose2').addEventListener('click', closeModal);
    document.getElementById('studentModal').addEventListener('click', e => {
        if (e.target === e.currentTarget) closeModal();
    });
}

function openStudentModal(id) {
    const s = allStudents.find(s => s.id === id);
    if (!s) return;
    currentStudentId = id;

    document.getElementById('modalStudentName').textContent = `${s.firstName} ${s.lastName}`;

    document.getElementById('modalBody').innerHTML = `
        <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px">
            <div class="avatar" style="width:52px;height:52px;font-size:1.1rem">
                ${initials(s.firstName, s.lastName)}
            </div>
            <div>
                <div style="font-weight:700;font-size:1.1rem;color:var(--navy)">${s.firstName} ${s.lastName}</div>
                <div style="color:var(--text-muted);font-size:.85rem">${s.studentId}</div>
                <span class="status-badge ${statusCls(s.status)}" style="margin-top:4px;display:inline-block">${s.status}</span>
            </div>
        </div>
        <div class="detail-grid">
            <div class="detail-item"><label>Email</label><span>${s.email}</span></div>
            <div class="detail-item"><label>Phone</label><span>${s.phone || '—'}</span></div>
            <div class="detail-item"><label>Date of Birth</label><span>${s.dateOfBirth || '—'}</span></div>
            <div class="detail-item"><label>Gender</label><span>${s.gender || '—'}</span></div>
            <div class="detail-item"><label>Department</label><span>${s.department || '—'}</span></div>
            <div class="detail-item"><label>Course</label><span>${s.course || '—'}</span></div>
            <div class="detail-item"><label>Year</label><span>${s.year ? s.year + ' Year' : '—'}</span></div>
            <div class="detail-item"><label>GPA</label>
                <span>${s.gpa ? `<span class="gpa-badge ${gpaCls(s.gpa)}">${parseFloat(s.gpa).toFixed(2)}</span>` : '—'}</span>
            </div>
            <div class="detail-item"><label>Enrolled</label><span>${s.enrolledDate || '—'}</span></div>
            <div class="detail-item"><label>Updated</label><span>${s.updatedAt ? new Date(s.updatedAt).toLocaleDateString() : '—'}</span></div>
            <div class="detail-item full"><label>Address</label><span>${s.address || '—'}</span></div>
        </div>
    `;

    document.getElementById('modalEditBtn').onclick   = () => openEditForm(id);
    document.getElementById('modalDeleteBtn').onclick = () => {
        closeModal();
        openDeleteConfirm(id, `${s.firstName} ${s.lastName}`);
    };

    document.getElementById('studentModal').style.display = 'flex';
}

function closeModal() {
    document.getElementById('studentModal').style.display = 'none';
}

// ══ DELETE ════════════════════════════════════════════
function openDeleteConfirm(id, name) {
    currentStudentId = id;
    document.getElementById('deleteStudentName').textContent = name;
    document.getElementById('deleteModal').style.display = 'flex';
    document.getElementById('confirmDeleteBtn').onclick = () => deleteStudent(id);
}

function closeDeleteModal() {
    document.getElementById('deleteModal').style.display = 'none';
}

async function deleteStudent(id) {
    const btn = document.getElementById('confirmDeleteBtn');
    btn.disabled = true;
    btn.textContent = 'Deleting…';

    try {
        const res = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Delete failed');
        closeDeleteModal();
        showToast('Student deleted.', 'success');
        loadStudents();
    } catch {
        showToast('Could not delete student.', 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Delete';
    }
}

// ══ TOAST ══════════════════════════════════════════════
function showToast(msg, type = 'info') {
    const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = `<span>${icons[type] || 'ℹ'}</span><span>${msg}</span>`;
    document.getElementById('toastContainer').appendChild(t);
    setTimeout(() => t.remove(), 4000);
}

// ══ HELPERS ════════════════════════════════════════════
function esc(str) {
    return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function g(id) { return document.getElementById(id)?.value.trim() || ''; }
function setVal(id, val) { const el = document.getElementById(id); if (el) el.value = val ?? ''; }

function initials(first, last) {
    return ((first?.[0] || '') + (last?.[0] || '')).toUpperCase();
}

function statusCls(s) {
    return { ACTIVE:'sb-active', INACTIVE:'sb-inactive', GRADUATED:'sb-graduated', SUSPENDED:'sb-suspended' }[s] || '';
}

function gpaCls(gpa) {
    const n = parseFloat(gpa);
    if (n >= 8) return 'gpa-high';
    if (n >= 6) return 'gpa-mid';
    return 'gpa-low';
}