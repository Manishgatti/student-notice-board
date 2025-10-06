// Check if user is admin
window.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem('token');
  
  if (!token) {
    window.location.href = 'login.html';
    return;
  }
  
  const payload = JSON.parse(atob(token.split('.')[1]));
  
  if (payload.user.role !== 'admin') {
    alert('Access denied. Admin only.');
    window.location.href = 'dashboard.html';
    return;
  }
  
  loadStats();
  loadUsers();
});

// Load system statistics
async function loadStats() {
  const token = localStorage.getItem('token');
  
  try {
    const response = await fetch('http://localhost:5000/api/admin/stats', {
      headers: {
        'x-auth-token': token
      }
    });
    
    const stats = await response.json();
    
    document.getElementById('totalUsers').textContent = stats.totalUsers;
    document.getElementById('totalNotices').textContent = stats.totalNotices;
    document.getElementById('activeNotices').textContent = stats.activeNotices;
    document.getElementById('expiredNotices').textContent = stats.expiredNotices;
  } catch (error) {
    console.error('Error loading stats:', error);
  }
}

// Load all users
async function loadUsers() {
  const token = localStorage.getItem('token');
  
  try {
    const response = await fetch('http://localhost:5000/api/admin/users', {
      headers: {
        'x-auth-token': token
      }
    });
    
    const users = await response.json();
    displayUsers(users);
  } catch (error) {
    console.error('Error loading users:', error);
  }
}

// Display users in table
function displayUsers(users) {
  const container = document.getElementById('usersTable');
  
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
    loadUsers(); // Reload to reset dropdown
    return;
  }
  
  const token = localStorage.getItem('token');
  
  try {
    const response = await fetch(`http://localhost:5000/api/admin/users/${userId}/role`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-auth-token': token
      },
      body: JSON.stringify({ role: newRole })
    });
    
    if (response.ok) {
      alert('User role updated successfully!');
      loadStats(); // Refresh stats
    } else {
      const data = await response.json();
      alert(data.msg || 'Failed to update role');
      loadUsers(); // Reload to reset dropdown
    }
  } catch (error) {
    alert('Error connecting to server');
    loadUsers(); // Reload to reset dropdown
  }
}

// Delete user
async function deleteUser(userId) {
  if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
    return;
  }
  
  const token = localStorage.getItem('token');
  
  try {
    const response = await fetch(`http://localhost:5000/api/admin/users/${userId}`, {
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
