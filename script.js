// --- ช่วยสลับหน้า ---
function showSection(id) {
    document.querySelectorAll('main section').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');

    // ถ้าเข้า activity หรือ stats ให้อัปเดต UI ตามสถานะล็อกอิน
    if (id === 'activity') updateActivityUI();
    if (id === 'stats') updateStatsUI();
}

// --- เก็บผู้ใช้และ session ใน localStorage (client-side prototype) ---
const USERS_KEY = 'recycle_users';        // เก็บ object { username: password, ... }
const CURRENT_USER_KEY = 'recycle_currentUser';

function loadUsers() {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : {};
}
function saveUsers(u) { localStorage.setItem(USERS_KEY, JSON.stringify(u)); }

function setCurrentUser(username) {
    if (username) {
        localStorage.setItem(CURRENT_USER_KEY, username);
    } else {
        localStorage.removeItem(CURRENT_USER_KEY);
    }
    renderUserArea();
    updateActivityUI();
    updateStatsUI();
}
function getCurrentUser() {
    return localStorage.getItem(CURRENT_USER_KEY);
}

// --- ฟังก์ชันสมัครและล็อกอิน (client-side) ---
function showRegister() {
    document.getElementById('loginForm').classList.add('hidden');
    document.getElementById('registerForm').classList.remove('hidden');
    document.getElementById('loginTitle').textContent = 'สมัครสมาชิก';
    document.getElementById('loginMsg').textContent = '';
}

function showLogin() {
    document.getElementById('loginForm').classList.remove('hidden');
    document.getElementById('registerForm').classList.add('hidden');
    document.getElementById('loginTitle').textContent = 'ล็อกอิน';
    document.getElementById('loginMsg').textContent = '';
}

function registerUser() {
    const u = document.getElementById('regUsername').value.trim();
    const p = document.getElementById('regPassword').value;
    const p2 = document.getElementById('regPassword2').value;
    const msgEl = document.getElementById('loginMsg');

    if (!u || !p) { msgEl.textContent = 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน'; return; }
    if (p !== p2) { msgEl.textContent = 'รหัสผ่านไม่ตรงกัน'; return; }

    const users = loadUsers();
    if (users[u]) { msgEl.textContent = 'ชื่อผู้ใช้นี้มีแล้ว กรุณาเลือกชื่ออื่น'; return; }

    users[u] = p; // โปรโตไทป์: เก็บรหัสผ่านแบบ plain (ไม่ปลอดภัยในจริง)
    saveUsers(users);
    msgEl.textContent = 'สมัครสำเร็จ! ล็อกอินได้เลย';
    // เคลียร์ฟอร์ม
    document.getElementById('regUsername').value = '';
    document.getElementById('regPassword').value = '';
    document.getElementById('regPassword2').value = '';
    showLogin();
}

function loginUser() {
    const u = document.getElementById('loginUsername').value.trim();
    const p = document.getElementById('loginPassword').value;
    const msgEl = document.getElementById('loginMsg');

    if (!u || !p) { msgEl.textContent = 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน'; return; }
    const users = loadUsers();
    if (users[u] && users[u] === p) {
        setCurrentUser(u);
        msgEl.textContent = '';
        // เคลียร์ฟอร์ม
        document.getElementById('loginUsername').value = '';
        document.getElementById('loginPassword').value = '';
        // ไปที่หน้า activity อัตโนมัติ
        showSection('activity');
    } else {
        msgEl.textContent = 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
    }
}

function logoutUser() {
    setCurrentUser(null);
    showSection('tips');
}

// --- UI บน header แสดงสถานะผู้ใช้ ---
function renderUserArea() {
    const area = document.getElementById('userArea');
    const current = getCurrentUser();
    if (current) {
        area.innerHTML = `
            <div class="userInfo">
                <strong>${escapeHtml(current)}</strong>
                <button onclick="logoutUser()">ออกจากระบบ</button>
            </div>
        `;
    } else {
        area.innerHTML = `<button id="btnOpenLogin" onclick="openLoginPopup()">ล็อกอิน / สมัคร</button>`;
    }
}

// --- บันทึกกิจกรรม แยกตามผู้ใช้ใน localStorage ---
function activitiesKeyFor(user) {
    return `recycle_activities_${user}`;
}

function loadActivities(user) {
    if (!user) return [];
    const raw = localStorage.getItem(activitiesKeyFor(user));
    return raw ? JSON.parse(raw) : [];
}
function saveActivities(user, list) {
    if (!user) return;
    localStorage.setItem(activitiesKeyFor(user), JSON.stringify(list));
}

function addActivity() {
    const current = getCurrentUser();
    if (!current) {
        alert('กรุณาล็อกอินก่อนบันทึกกิจกรรม');
        showSection('login');
        return;
    }
    const input = document.getElementById('activityInput');
    const text = input.value.trim();
    if (!text) return;
    const list = loadActivities(current);
    const item = {
        text,
        createdAt: new Date().toISOString()
    };
    list.unshift(item); // ใหม่ขึ้นบนสุด
    saveActivities(current, list);
    input.value = '';
    renderActivityList();
    updateStatsUI();
}

// --- render list and stats ---
function renderActivityList() {
    const current = getCurrentUser();
    const ul = document.getElementById('activityList');
    ul.innerHTML = '';
    if (!current) return;
    const list = loadActivities(current);
    if (list.length === 0) {
        ul.innerHTML = '<li class="muted">ยังไม่มีการบันทึกกิจกรรม</li>';
        return;
    }
    list.forEach((it, idx) => {
        const li = document.createElement('li');
        const time = new Date(it.createdAt);
        li.innerHTML = `<div class="act-row"><div class="act-text">${escapeHtml(it.text)}</div>
                        <div class="act-meta">${time.toLocaleString()}</div></div>
                        <div class="act-actions"><button onclick="deleteActivity(${idx})">ลบ</button></div>`;
        ul.appendChild(li);
    });
}

function deleteActivity(idx) {
    const user = getCurrentUser();
    if (!user) return;
    const list = loadActivities(user);
    if (idx >= 0 && idx < list.length) {
        list.splice(idx, 1);
        saveActivities(user, list);
        renderActivityList();
        updateStatsUI();
    }
}

function updateActivityUI() {
    const current = getCurrentUser();
    const form = document.getElementById('activityForm');
    const notice = document.getElementById('loggedOutNotice');
    if (current) {
        form.classList.remove('hidden');
        notice.classList.add('hidden');
        renderActivityList();
    } else {
        form.classList.add('hidden');
        notice.classList.remove('hidden');
        document.getElementById('activityList').innerHTML = '';
    }
}

// stats
function updateStatsUI() {
    const current = getCurrentUser();
    const statsCard = document.getElementById('statsCard');
    const statsLoggedOut = document.getElementById('statsLoggedOut');
    if (current) {
        statsLoggedOut.classList.add('hidden');
        statsCard.classList.remove('hidden');
        const list = loadActivities(current);
        document.getElementById('activityCount').textContent = list.length;
        document.getElementById('statsUser').textContent = current;
    } else {
        statsLoggedOut.classList.remove('hidden');
        statsCard.classList.add('hidden');
    }
}

// --- แชร์ (ใช้ข้อความตัวอย่าง และลิงก์แสดงหน้าเว็บ) ---
function shareFacebook() {
    const current = getCurrentUser();
    const text = current ? encodeURIComponent(`${current} ได้บันทึกกิจกรรมรีไซเคิล!`) : encodeURIComponent("ผมได้บันทึกกิจกรรมรีไซเคิล!");
    const url = `https://www.facebook.com/sharer/sharer.php?u=https://yourwebsite.com&quote=${text}`;
    window.open(url, "_blank");
}
function shareTwitter() {
    const current = getCurrentUser();
    const text = current ? encodeURIComponent(`${current} ได้บันทึกกิจกรรมรีไซเคิล!`) : encodeURIComponent("ผมได้บันทึกกิจกรรมรีไซเคิล!");
    const url = `https://twitter.com/intent/tweet?text=${text}&url=https://yourwebsite.com`;
    window.open(url, "_blank");
}

// --- helpers ---
function escapeHtml(str) {
    return String(str).replace(/[&<>"'`=\/]/g, function (s) {
        return ({
            '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','/':'&#x2F;','`':'&#x60;','=':'&#x3D;'
        })[s];
    });
}

// --- init on load ---
(function init() {
    renderUserArea();
    // ถ้ามี session อยู่แล้ว ไปหน้า activity อัตโนมัติ
    const cur = getCurrentUser();
    if (cur) {
        showSection('activity');
    } else {
        showSection('tips');
    }
})();
// เปิด/ปิด popup
function openLoginPopup() {
    document.getElementById('loginPopup').classList.remove('hidden');
}
function closeLoginPopup() {
    document.getElementById('loginPopup').classList.add('hidden');
}

// แก้ให้ล็อกอินสำเร็จแล้ว popup ปิดเอง
const oldLoginUser = loginUser;
loginUser = function() {
    oldLoginUser();
    if (getCurrentUser()) closeLoginPopup();
};