// Auto-detect base URL
const BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:5000'
  : window.location.origin;

// Check authentication on page load
window.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem('token');
  
  if (!token) {
    window.location.href = 'login.html';
    return;
  }
  
  loadNotices();
  checkUserRole();
});

let currentUserRole = '';
let currentUserId = '';
let allNotices = [];

// Check user role to show/hide post button
function checkUserRole() {
  const token = localStorage.getItem('token');
  
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      currentUserRole = payload.user.role;
      currentUserId = payload.user.id;
      
      const userName = document.getElementById('userName');
      if (userName) {
        userName.textContent = `Welcome! (${currentUserRole})`;
      }
      
      // Hide post button for students
      if (payload.user.role === 'student') {
        const postBtn = document.getElementById('postBtn');
        if (postBtn) postBtn.style.display = 'none';
      }
      
      // Show admin button for admins
      if (payload.user.role === 'admin') {
        const adminBtn = document.getElementById('adminBtn');
        if (adminBtn) adminBtn.style.display = 'block';
      }
    } catch (error) {
      console.error('Error parsing token:', error);
      localStorage.removeItem('token');
      window.location.href = 'login.html';
    }
  }
}

// Load all notices
async function loadNotices() {
  const container = document.getElementById('noticesContainer');
  
  try {
    const response = await fetch(`${BASE_URL}/api/notices`);
    
    if (!response.ok) {
      throw new Error('Failed to load notices');
    }
    
    const data = await response.json();
    allNotices = data.notices || data;
    displayNotices(allNotices);
  } catch (error) {
    console.error('Error loading notices:', error);
    if (container) {
      container.innerHTML = '<p style="color: red;">Error loading notices. Please ensure the server is running.</p>';
    }
  }
}

// Display notices
function displayNotices(notices) {
  const container = document.getElementById('noticesContainer');
  
  if (!container) {
    console.error('Notices container not found');
    return;
  }
  
  if (notices.length === 0) {
    container.innerHTML = '<p>No notices available. Faculty can post notices.</p>';
    return;
  }
  
  container.innerHTML = notices.map(notice => {
    const isOwner = notice.postedBy._id === currentUserId;
    const canDelete = isOwner || currentUserRole === 'admin';
    const expiryDate = new Date(notice.expiryDate);
    const daysLeft = Math.ceil((expiryDate - new Date()) / (1000 * 60 * 60 * 24));
    
    return `
      <div class="notice-card">
        <h3>${notice.title}</h3>
        <p>${notice.content}</p>
        <span class="notice-category">${notice.category}</span>
        <div class="notice-meta">
          <span>Posted by: ${notice.postedBy.name}</span>
          <span>${new Date(notice.datePosted).toLocaleDateString()}</span>
        </div>
        <div class="notice-meta">
          <span style="color: ${daysLeft < 3 ? 'red' : '#999'}">
            Expires in: ${daysLeft} day${daysLeft !== 1 ? 's' : ''}
          </span>
          ${canDelete ? `<button class="btn-delete" onclick="deleteNotice('${notice._id}')">Delete</button>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

// Delete notice function
async function deleteNotice(noticeId) {
  if (!confirm('Are you sure you want to delete this notice?')) {
    return;
  }
  
  const token = localStorage.getItem('token');
  
  try {
    const response = await fetch(`${BASE_URL}/api/notices/${noticeId}`, {
      method: 'DELETE',
      headers: {
        'x-auth-token': token
      }
    });
    
    const data = await response.json();
    
    if (response.ok) {
      alert('Notice deleted successfully!');
      loadNotices();
    } else {
      alert(data.msg || 'Failed to delete notice');
    }
  } catch (error) {
    alert('Error connecting to server');
  }
}

// Search notices by title or content
function searchNotices() {
  const searchInput = document.getElementById('searchInput');
  const categoryFilter = document.getElementById('categoryFilter');
  
  if (!searchInput || !categoryFilter) return;
  
  const searchTerm = searchInput.value.toLowerCase();
  const category = categoryFilter.value;
  
  let filtered = allNotices;
  
  if (category !== 'all') {
    filtered = filtered.filter(n => n.category === category);
  }
  
  if (searchTerm) {
    filtered = filtered.filter(n => 
      n.title.toLowerCase().includes(searchTerm) || 
      n.content.toLowerCase().includes(searchTerm)
    );
  }
  
  displayNotices(filtered);
}

// Filter notices by category
function filterNotices() {
  searchNotices();
}

// Post new notice
const noticeForm = document.getElementById('noticeForm');
if (noticeForm) {
  noticeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const title = document.getElementById('noticeTitle').value.trim();
    const content = document.getElementById('noticeContent').value.trim();
    const category = document.getElementById('noticeCategory').value;
    const durationDays = document.getElementById('noticeDuration').value;
    const token = localStorage.getItem('token');
    const messageDiv = document.getElementById('noticeMessage');
    
    if (!title || !content) {
      messageDiv.textContent = 'Please fill in all fields';
      messageDiv.className = 'message error';
      return;
    }
    
    try {
      const response = await fetch(`${BASE_URL}/api/notices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token
        },
        body: JSON.stringify({ title, content, category, durationDays })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        messageDiv.textContent = 'Notice posted successfully!';
        messageDiv.className = 'message success';
        document.getElementById('noticeForm').reset();
        
        loadNotices();
        
        setTimeout(() => {
          showSection('view');
        }, 1500);
      } else {
        messageDiv.textContent = data.msg || 'Failed to post notice';
        messageDiv.className = 'message error';
      }
    } catch (error) {
      messageDiv.textContent = 'Error connecting to server';
      messageDiv.className = 'message error';
    }
  });
}

// Show different sections
function showSection(section) {
  const viewSection = document.getElementById('viewSection');
  const postSection = document.getElementById('postSection');
  const buttons = document.querySelectorAll('.sidebar-btn');
  
  if (!viewSection || !postSection) return;
  
  buttons.forEach(btn => btn.classList.remove('active'));
  
  if (section === 'view') {
    viewSection.style.display = 'block';
    postSection.style.display = 'none';
    if (buttons[0]) buttons[0].classList.add('active');
  } else {
    viewSection.style.display = 'none';
    postSection.style.display = 'block';
    if (buttons[1]) buttons[1].classList.add('active');
  }
}

// Navigation functions
function goToAdmin() {
  window.location.href = 'admin.html';
}

function logout() {
  localStorage.removeItem('token');
  window.location.href = 'http://localhost:5000/login.html';
}

