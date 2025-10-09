// Auto-detect base URL
const BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:5000'
  : window.location.origin;

// Check if user is admin
window.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem('token');
  
  if (!token) {
    window.location.href = 'login.html';
    return;
  }
  
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    
    if (payload.user.role !== 'admin') {
      alert('Access denied. Admin only.');
      window.location.href = 'dashboard.html';
      return;
    }
    
    loadStats();
    loadUsers();
  } catch (error) {
    console.error('Token error:', error);
    localStorage.removeItem('token');
    window.location.href = 'login.html';
  }
});

// Load system statistics
async function loadStats() {
  const token = localStorage.getItem('token');
  
  try {
    const response = await fetch(`${BASE_URL}/api/admin/stats`, {
      headers: {
        'x-auth-token': token
      }
    });
    
    if (!response.ok) throw new Error('Failed to load stats');
    
    const stats = await response.json();
    
    document.getElementById('totalUsers').textContent = stats.totalUsers || 0;
    document.getElementById('totalNotices').textContent = stats.totalNotices || 0;
    document.getElementById('activeNotices').textContent = stats.activeNotices || 0;
    document.getElementById('expiredNotices').textContent = stats.expiredNotices || 0;
  } catch (error) {
    console.error('Error loading stats:', error);
  }
}

// Load all users
async function loadUsers() {
  const token = localStorage.getItem('token');
  
  try {
    const response = await fetch(`${BASE_URL}/api/admin/users`, {
      headers: {
        'x-auth-token': token
      }
    });
    
    if (!response.ok) throw new Error('Failed to load users');
    
    const users = await response.json();
    displayUsers(users);
  } catch (error) {
    console.error('Error loading users:', error);
  }
}

// Display users in table
function displayUsers(users) {
  const container = document.getElementById('usersTable');
  
  if (!container) return;
  
  const html = `
    <table class="admin-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Email</th>
          <th>Role</th>
          <th>Joined Date</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${users.map(user => `
          <tr>
            <td>${user.name}</td>
            <td>${user.email}</td>
            <td>
              <select onchange="changeRole('${user._id}', this.value)" class="role-select">
                <option value="student" ${user.role === 'student' ? 'selected' : ''}>Student</option>
                <option value="faculty" ${user.role === 'faculty' ? 'selected' : ''}>Faculty</option>
                <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
              </select>
            </td>
            <td>${new Date(user.date).toLocaleDateString()}</td>
            <td>
              <button class="btn-delete-small" onclick="deleteUser('${user._id}')">Delete</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
  
  container.innerHTML = html;
}

// Change user role
async function changeRole(userId, newRole) {
  if (!confirm(`Are you sure you want to change this user's role to ${newRole}?`)) {
    loadUsers();
    return;
  }
  
  const token = localStorage.getItem('token');
  
  try {
    const response = await fetch(`${BASE_URL}/api/admin/users/${userId}/role`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-auth-token': token
      },
      body: JSON.stringify({ role: newRole })
    });
    
    if (response.ok) {
      alert('User role updated successfully!');
      loadStats();
    } else {
      const data = await response.json();
      alert(data.msg || 'Failed to update role');
      loadUsers();
    }
  } catch (error) {
    alert('Error connecting to server');
    loadUsers();
  }
}

// Delete user
async function deleteUser(userId) {
  if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
    return;
  }
  
  const token = localStorage.getItem('token');
  
  try {
    const response = await fetch(`${BASE_URL}/api/admin/users/${userId}`, {
      method: 'DELETE',
      headers: {
        'x-auth-token': token
      }
    });
    
    const data = await response.json();
    
    if (response.ok) {
      alert('User deleted successfully!');
      loadUsers();
      loadStats();
    } else {
      alert(data.msg || 'Failed to delete user');
    }
  } catch (error) {
    alert('Error connecting to server');
  }
}

// Navigation functions
function goToDashboard() {
  window.location.href = 'dashboard.html';
}

function logout() {
  localStorage.removeItem('token');
  window.location.href = 'login.html';
}
