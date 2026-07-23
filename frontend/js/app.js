// SEUSL Connect - Core SPA Application Engine

document.addEventListener("DOMContentLoaded", () => {
  // 1. Core State & Listeners
  initApp();
  
  // Set up SPA routing
  window.addEventListener("hashchange", handleRouting);
  
  // Setup global event listeners (delegation)
  setupGlobalListeners();
});

// Current active view
let currentView = "";
let activeCart = [];

function initApp() {
  // Make sure database is seeded
  if (typeof db !== "undefined") {
    // Already initialized in data.js
  }
  
  // Render demo role switcher control
  renderDemoControls();
  
  // Render sidebar navigation based on role
  renderSidebar();
  
  // Initial route
  if (!window.location.hash) {
    window.location.hash = "#dashboard";
  } else {
    handleRouting();
  }
  
  // Start regular interval simulation (for food delivery notifications, etc.)
  startBackgroundSimulation();
}

// Sidebar dynamic rendering based on current logged in role
function renderSidebar() {
  const currentUser = db.getCurrentUser();
  const sidebarMenu = document.getElementById("sidebar-menu");
  if (!sidebarMenu) return;
  
  if (!currentUser) {
    sidebarMenu.innerHTML = `
      <li>
        <a href="#login" class="sidebar-link active">
          <i class="fas fa-sign-in-alt"></i> Login
        </a>
      </li>
    `;
    return;
  }
  
  let menuHtml = `
    <li>
      <a href="#dashboard" class="sidebar-link" id="nav-dashboard">
        <i class="fas fa-th-large"></i> Dashboard
      </a>
    </li>
  `;
  
  if (currentUser.role === "student") {
    menuHtml += `
      <li>
        <a href="#bookings" class="sidebar-link" id="nav-bookings">
          <i class="fas fa-calendar-check"></i> Venue Bookings
        </a>
      </li>
      <li>
        <a href="#events" class="sidebar-link" id="nav-events">
          <i class="fas fa-calendar-alt"></i> Campus Events
        </a>
      </li>
      <li>
        <a href="#food" class="sidebar-link" id="nav-food">
          <i class="fas fa-utensils"></i> Food Delivery
        </a>
      </li>
    `;
  } else if (currentUser.role === "welfare") {
    menuHtml += `
      <li>
        <a href="#bookings" class="sidebar-link" id="nav-bookings">
          <i class="fas fa-tasks"></i> Approve Bookings
        </a>
      </li>
    `;
  } else if (currentUser.role === "registrar") {
    menuHtml += `
      <li>
        <a href="#bookings" class="sidebar-link" id="nav-bookings">
          <i class="fas fa-check-double"></i> Registrar Approvals
        </a>
      </li>
    `;
  } else if (currentUser.role === "vendor") {
    menuHtml += `
      <li>
        <a href="#vendor-orders" class="sidebar-link" id="nav-vendor-orders">
          <i class="fas fa-clipboard-list"></i> Food Orders
        </a>
      </li>
      <li>
        <a href="#vendor-menu" class="sidebar-link" id="nav-vendor-menu">
          <i class="fas fa-hamburger"></i> Menu Management
        </a>
      </li>
    `;
  } else if (currentUser.role === "admin") {
    menuHtml += `
      <li>
        <a href="#admin-users" class="sidebar-link" id="nav-admin-users">
          <i class="fas fa-users-cog"></i> User Management
        </a>
      </li>
      <li>
        <a href="#admin-events" class="sidebar-link" id="nav-admin-events">
          <i class="fas fa-calendar-plus"></i> Manage Events
        </a>
      </li>
      <li>
        <a href="#admin-bookings" class="sidebar-link" id="nav-admin-bookings">
          <i class="fas fa-binoculars"></i> Monitor Bookings
        </a>
      </li>
    `;
  }
  
  menuHtml += `
    <li>
      <a href="#profile" class="sidebar-link" id="nav-profile">
        <i class="fas fa-user-circle"></i> My Profile
      </a>
    </li>
    <li class="mt-auto">
      <a href="#" class="sidebar-link text-danger" id="btn-logout">
        <i class="fas fa-sign-out-alt"></i> Logout
      </a>
    </li>
  `;
  
  sidebarMenu.innerHTML = menuHtml;
  
  // Highlight active link
  highlightActiveLink();
}

function highlightActiveLink() {
  const hash = window.location.hash || "#dashboard";
  const links = document.querySelectorAll(".sidebar-link");
  links.forEach(link => {
    link.classList.remove("active");
    if (link.getAttribute("href") === hash) {
      link.classList.add("active");
    }
  });
}

// 2. SPA Routing Engine
function handleRouting() {
  const hash = window.location.hash || "#dashboard";
  currentView = hash.substring(1);
  highlightActiveLink();
  
  const currentUser = db.getCurrentUser();
  if (!currentUser && hash !== "#login" && hash !== "#register") {
    window.location.hash = "#login";
    return;
  }
  
  // Update header and profile widgets
  renderHeaderWidgets();
  
  const contentBody = document.getElementById("content-body");
  if (!contentBody) return;
  
  // Clear cart drawer if open
  closeCart();
  
  // 1. Render immediately from local cache for rapid response times
  renderCurrentViewContent(contentBody, currentUser);
  
  // 2. If API mode is enabled, pull fresh updates from Spring Boot endpoints in background
  if (currentUser && window.SEUSL_CONNECT_CONFIG && window.SEUSL_CONNECT_CONFIG.useApiMode && typeof apiSync !== "undefined") {
    Promise.all([
      apiSync.fetchBookings(currentUser.id, currentUser.role),
      apiSync.fetchEvents(),
      apiSync.fetchOrders(currentUser.id, currentUser.role, currentUser.restaurantId),
      apiSync.fetchNotifications(currentUser.id)
    ]).then(() => {
      // Quietly update current screen metrics/tables with live data
      renderCurrentViewContent(contentBody, currentUser);
    });
  }
}

function renderCurrentViewContent(contentBody, currentUser) {
  
  switch (currentView) {
    case "login":
      renderLoginView(contentBody);
      break;
    case "register":
      renderRegisterView(contentBody);
      break;
    case "dashboard":
      renderDashboardView(contentBody, currentUser);
      break;
    case "bookings":
      renderBookingsView(contentBody, currentUser);
      break;
    case "events":
      renderEventsView(contentBody, currentUser);
      break;
    case "food":
      renderFoodView(contentBody, currentUser);
      break;
    case "vendor-orders":
      renderVendorOrdersView(contentBody, currentUser);
      break;
    case "vendor-menu":
      renderVendorMenuView(contentBody, currentUser);
      break;
    case "admin-users":
      renderAdminUsersView(contentBody, currentUser);
      break;
    case "admin-events":
      renderAdminEventsView(contentBody, currentUser);
      break;
    case "admin-bookings":
      renderAdminBookingsView(contentBody, currentUser);
      break;
    case "profile":
      renderProfileView(contentBody, currentUser);
      break;
    default:
      contentBody.innerHTML = `<h3>Page Not Found</h3><p>We couldn't find the page you are looking for.</p>`;
  }
}

// Header Widgets Render
function renderHeaderWidgets() {
  const user = db.getCurrentUser();
  const headerActions = document.getElementById("header-actions");
  if (!headerActions) return;
  
  if (!user) {
    headerActions.innerHTML = "";
    return;
  }
  
  const unreadNotifs = db.getNotifications(user.id).filter(n => !n.read);
  const notifDot = unreadNotifs.length > 0 ? `<span class="badge-dot"></span>` : "";
  
  headerActions.innerHTML = `
    <!-- Notifications Dropdown -->
    <div class="dropdown me-2">
      <button class="notification-badge-btn" type="button" id="notifDropdown" data-bs-toggle="dropdown" aria-expanded="false" onclick="markNotificationsAsRead()">
        <i class="fas fa-bell"></i>
        ${notifDot}
      </button>
      <div class="dropdown-menu dropdown-menu-end notification-dropdown-menu" aria-labelledby="notifDropdown">
        <div class="notification-header">
          <span>Notifications</span>
          <span class="badge bg-primary rounded-pill">${unreadNotifs.length} New</span>
        </div>
        <div class="notification-list" id="header-notification-list">
          <!-- Populated by JS -->
        </div>
      </div>
    </div>
    
    <!-- User Profile Dropdown -->
    <div class="dropdown">
      <div class="user-profile-menu dropdown-toggle" id="profileDropdown" data-bs-toggle="dropdown" aria-expanded="false">
        <img src="${user.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100'}" alt="${user.name}">
        <div class="d-none d-md-block">
          <div class="fw-semibold text-dark leading-tight">${user.name}</div>
          <small class="text-muted text-uppercase" style="font-size: 0.7rem;">${user.role}</small>
        </div>
      </div>
      <ul class="dropdown-menu dropdown-menu-end shadow" aria-labelledby="profileDropdown">
        <li><a class="dropdown-item" href="#profile"><i class="fas fa-user-circle me-2"></i> My Profile</a></li>
        <li><hr class="dropdown-divider"></li>
        <li><a class="dropdown-item text-danger" href="#" id="dropdown-logout"><i class="fas fa-sign-out-alt me-2"></i> Logout</a></li>
      </ul>
    </div>
  `;
  
  // Fill notifications
  populateHeaderNotifications();
}

function populateHeaderNotifications() {
  const user = db.getCurrentUser();
  const listEl = document.getElementById("header-notification-list");
  if (!listEl || !user) return;
  
  const notifications = db.getNotifications(user.id);
  if (notifications.length === 0) {
    listEl.innerHTML = `<div class="p-3 text-center text-muted"><small>No new notifications</small></div>`;
    return;
  }
  
  listEl.innerHTML = notifications.map(n => `
    <div class="notification-item ${n.read ? '' : 'unread'}">
      <div class="notification-item-icon notif-${n.type}">
        <i class="${getNotifIconClass(n.type)}"></i>
      </div>
      <div class="notification-item-info">
        <div class="notification-item-text text-dark">${n.message}</div>
        <div class="notification-item-time">${formatTimeAgo(n.timestamp)}</div>
      </div>
    </div>
  `).join("");
}

function getNotifIconClass(type) {
  switch (type) {
    case "booking_approved": return "fas fa-calendar-check";
    case "booking_rejected": return "fas fa-calendar-times";
    case "event_rsvp": return "fas fa-ticket-alt";
    case "food_arrival": return "fas fa-pizza-slice";
    case "id_verification": return "fas fa-id-card";
    default: return "fas fa-bell";
  }
}

function markNotificationsAsRead() {
  const user = db.getCurrentUser();
  if (user) {
    db.markNotificationsAsRead(user.id);
    // Re-render dot
    setTimeout(() => {
      renderHeaderWidgets();
    }, 1000);
  }
}

// 3. Views Rendering
// Login View
function renderLoginView(container) {
  // Hide layout headers & sidebar during login
  document.querySelector(".sidebar").style.display = "none";
  document.querySelector(".top-header").style.display = "none";
  document.querySelector(".main-wrapper").style.marginLeft = "0";
  document.querySelector(".main-wrapper").style.width = "100%";
  
  container.innerHTML = `
    <div class="row min-vh-100 align-items-center justify-content-center m-0 bg-light">
      <div class="col-12 col-md-10 col-lg-8 card shadow-lg p-0 border-0 rounded-4 overflow-hidden">
        <div class="row g-0">
          <div class="col-md-6 d-none d-md-block text-white" style="background: var(--primary-gradient); padding: 3rem;">
            <div class="d-flex flex-column h-100 justify-content-between">
              <div>
                <h3 class="fw-bold"><i class="fas fa-graduation-cap"></i> SEUSL Connect</h3>
                <p class="text-white-50">South Eastern University of Sri Lanka Smart Campus Platform</p>
              </div>
              <div class="my-4">
                <img src="https://seu.ac.lk/gallery/seusl/entrance/3.JPG" alt="SEUSL Campus" class="img-fluid rounded-3 shadow">
              </div>
              <div>
                <small class="text-white-50">Connecting Students, Welfare, Registrar & Services.</small>
              </div>
            </div>
          </div>
          <div class="col-md-6 bg-white p-5">
            <div class="d-md-none text-center mb-4">
              <h3 class="fw-bold text-primary"><i class="fas fa-graduation-cap"></i> SEUSL Connect</h3>
            </div>
            <h4 class="fw-bold mb-3 text-dark">Sign In</h4>
            <p class="text-muted mb-4">Access your Smart Campus workspace</p>
            
            <form id="login-form">
              <div class="mb-3">
                <label for="email" class="form-label text-muted">Email address</label>
                <input type="email" class="form-control" id="login-email" placeholder="student@seusl.ac.lk" required value="student@seusl.ac.lk">
              </div>
              <div class="mb-4">
                <div class="d-flex justify-content-between">
                  <label for="password" class="form-label text-muted">Password</label>
                  <a href="#" class="text-decoration-none small">Forgot password?</a>
                </div>
                <input type="password" class="form-control" id="login-password" placeholder="••••••••" required value="password123">
              </div>
              <button type="submit" class="btn btn-primary w-100 py-2.5 rounded-3 fw-semibold">Sign In</button>
            </form>
            
            <div class="mt-3 text-center">
              <span class="text-muted small">Don't have an account? <a href="#register" class="fw-semibold text-primary text-decoration-none">Register here</a></span>
            </div>
            
            <div class="mt-4 border-top pt-3 text-center">
              <span class="text-muted small">Demo Credentials:</span>
              <div class="mt-2 text-start bg-light p-2.5 rounded text-muted" style="font-size: 0.8rem;">
                <div><strong>Student:</strong> student@seusl.ac.lk</div>
                <div><strong>Welfare:</strong> welfare@seusl.ac.lk</div>
                <div><strong>Registrar:</strong> registrar@seusl.ac.lk</div>
                <div><strong>Vendor:</strong> vendor@seusl.ac.lk</div>
                <div><strong>Admin:</strong> admin@seusl.ac.lk</div>
                <div class="text-center mt-1">Password: <strong>password123</strong></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// Register View
function renderRegisterView(container) {
  // Hide layout headers & sidebar during registration
  document.querySelector(".sidebar").style.display = "none";
  document.querySelector(".top-header").style.display = "none";
  document.querySelector(".main-wrapper").style.marginLeft = "0";
  document.querySelector(".main-wrapper").style.width = "100%";
  
  container.innerHTML = `
    <div class="row min-vh-100 align-items-center justify-content-center m-0 bg-light py-5">
      <div class="col-12 col-md-10 col-lg-8 card shadow-lg p-0 border-0 rounded-4 overflow-hidden">
        <div class="row g-0">
          <div class="col-md-5 d-none d-md-block text-white" style="background: var(--primary-gradient); padding: 3rem;">
            <div class="d-flex flex-column h-100 justify-content-between">
              <div>
                <h3 class="fw-bold"><i class="fas fa-graduation-cap"></i> SEUSL Connect</h3>
                <p class="text-white-50">Join the South Eastern University of Sri Lanka Smart Campus Platform</p>
              </div>
              <div class="my-4">
                <img src="https://seu.ac.lk/gallery/seusl/entrance/3.JPG" alt="SEUSL Campus" class="img-fluid rounded-3 shadow">
              </div>
              <div>
                <small class="text-white-50">Store credentials securely in Azure Cosmos DB.</small>
              </div>
            </div>
          </div>
          <div class="col-md-7 bg-white p-5">
            <h4 class="fw-bold mb-2 text-dark">Create Account</h4>
            <p class="text-muted mb-4">Register your Smart Campus credentials</p>
            
            <form id="register-form">
              <div class="row">
                <div class="col-md-6 mb-3">
                  <label for="register-name" class="form-label text-muted small fw-semibold">Full Name</label>
                  <input type="text" class="form-control" id="register-name" placeholder="John Doe" required>
                </div>
                <div class="col-md-6 mb-3">
                  <label for="register-email" class="form-label text-muted small fw-semibold">Email address</label>
                  <input type="email" class="form-control" id="register-email" placeholder="student@seusl.ac.lk" required>
                </div>
              </div>
              
              <div class="row">
                <div class="col-md-6 mb-3">
                  <label for="register-password" class="form-label text-muted small fw-semibold">Password</label>
                  <input type="password" class="form-control" id="register-password" placeholder="••••••••" required>
                </div>
                <div class="col-md-6 mb-3">
                  <label for="register-phone" class="form-label text-muted small fw-semibold">Phone Number</label>
                  <input type="text" class="form-control" id="register-phone" placeholder="+94 77 123 4567" required>
                </div>
              </div>

              <div class="row">
                <div class="col-md-6 mb-3">
                  <label for="register-role" class="form-label text-muted small fw-semibold">Role</label>
                  <select class="form-select" id="register-role" onchange="toggleRegisterFields()">
                    <option value="student">Student</option>
                    <option value="welfare">Welfare Officer</option>
                    <option value="registrar">Registrar</option>
                    <option value="vendor">Food Vendor</option>
                  </select>
                </div>
                <div class="col-md-6 mb-3" id="field-reg-num">
                  <label for="register-number" class="form-label text-muted small fw-semibold">Registration No.</label>
                  <input type="text" class="form-control" id="register-number" placeholder="SEU/IS/2021/045">
                </div>
              </div>

              <div class="row" id="field-faculty-dept">
                <div class="col-md-6 mb-3">
                  <label for="register-faculty" class="form-label text-muted small fw-semibold">Faculty / Div</label>
                  <input type="text" class="form-control" id="register-faculty" placeholder="Faculty of Applied Sciences">
                </div>
                <div class="col-md-6 mb-4">
                  <label for="register-department" class="form-label text-muted small fw-semibold">Department</label>
                  <input type="text" class="form-control" id="register-department" placeholder="Department of Physical Sciences">
                </div>
              </div>
              
              <button type="submit" class="btn btn-primary w-100 py-2.5 rounded-3 fw-semibold">Sign Up & Login</button>
            </form>
            
            <div class="mt-3 text-center">
              <span class="text-muted small">Already have an account? <a href="#login" class="fw-semibold text-primary text-decoration-none">Sign In</a></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// Show/hide fields depending on role during registration
function toggleRegisterFields() {
  const role = document.getElementById("register-role").value;
  const regNumDiv = document.getElementById("field-reg-num");
  const facDeptDiv = document.getElementById("field-faculty-dept");
  
  if (role === "student") {
    regNumDiv.style.display = "block";
    facDeptDiv.style.display = "flex";
  } else {
    regNumDiv.style.display = "none";
    facDeptDiv.style.display = "none";
  }
}
window.toggleRegisterFields = toggleRegisterFields;


// Restore shell when leaving login
function restoreShellLayout() {
  document.querySelector(".sidebar").style.display = "flex";
  document.querySelector(".top-header").style.display = "flex";
  if (window.innerWidth >= 992) {
    document.querySelector(".main-wrapper").style.marginLeft = "260px";
    document.querySelector(".main-wrapper").style.width = "calc(100% - 260px)";
  } else {
    document.querySelector(".main-wrapper").style.marginLeft = "0";
    document.querySelector(".main-wrapper").style.width = "100%";
  }
}

// Dashboard router mapping
function renderDashboardView(container, user) {
  restoreShellLayout();
  
  if (user.role === "student") {
    renderStudentDashboard(container, user);
  } else if (user.role === "welfare" || user.role === "registrar") {
    renderOfficerDashboard(container, user);
  } else if (user.role === "vendor") {
    window.location.hash = "#vendor-orders";
  } else if (user.role === "admin") {
    renderAdminDashboard(container, user);
  }
}

// Student Dashboard View
function renderStudentDashboard(container, user) {
  const bookings = db.getBookings().filter(b => b.studentId === user.id);
  const activeBookings = bookings.filter(b => b.status === "APPROVED").length;
  
  const events = db.getEvents();
  const registeredEvents = events.filter(e => e.rsvps.includes(user.id)).length;
  
  const orders = db.getOrders().filter(o => o.studentId === user.id && o.status !== "COLLECTED");
  const activeOrdersCount = orders.length;

  // Render HTML
  container.innerHTML = `
    <div class="d-flex justify-content-between align-items-center mb-4">
      <div>
        <h2 class="fw-bold mb-1">Welcome, ${user.name}!</h2>
        <p class="text-muted mb-0">Here is your campus dashboard summary for today.</p>
      </div>
      <div>
        <span class="badge bg-light text-dark border p-2">
          <i class="fas fa-graduation-cap text-primary me-1"></i> ${user.registrationNumber}
        </span>
      </div>
    </div>
    
    <!-- Quick Statistics -->
    <div class="row">
      <div class="col-12 col-md-4">
        <div class="card-saas card-stat">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <div class="text-muted small fw-semibold text-uppercase">Student ID Verification</div>
              <div class="stat-number mt-1 text-uppercase" style="font-size: 1.25rem;">
                <span class="badge ${getIDStatusBadgeClass(user.studentIdStatus)}">${user.studentIdStatus}</span>
              </div>
            </div>
            <div class="stat-icon">
              <i class="fas fa-id-card"></i>
            </div>
          </div>
          <div class="mt-2 text-muted small border-top pt-2">
            ${getIDStatusHelpText(user.studentIdStatus)}
          </div>
        </div>
      </div>
      
      <div class="col-12 col-md-4">
        <div class="card-saas card-stat">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <div class="text-muted small fw-semibold text-uppercase">Approved Venue Bookings</div>
              <div class="stat-number mt-1">${activeBookings}</div>
            </div>
            <div class="stat-icon">
              <i class="fas fa-building"></i>
            </div>
          </div>
          <div class="mt-2 text-muted small border-top pt-2">
            <a href="#bookings"><i class="fas fa-plus-circle"></i> Create new facility request</a>
          </div>
        </div>
      </div>
      
      <div class="col-12 col-md-4">
        <div class="card-saas card-stat">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <div class="text-muted small fw-semibold text-uppercase">Registered Campus Events</div>
              <div class="stat-number mt-1">${registeredEvents}</div>
            </div>
            <div class="stat-icon">
              <i class="fas fa-ticket-alt"></i>
            </div>
          </div>
          <div class="mt-2 text-muted small border-top pt-2">
            <a href="#events">Browse upcoming campus feeds</a>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Active Orders Tracking -->
    ${activeOrdersCount > 0 ? renderActiveOrdersWidget(orders[0]) : ''}
    
    <div class="row mt-2">
      <!-- Left side: Booking summaries -->
      <div class="col-12 col-lg-8">
        <div class="card-saas">
          <div class="d-flex justify-content-between align-items-center mb-4">
            <h5 class="fw-bold mb-0">My Venue Booking Status</h5>
            <a href="#bookings" class="btn btn-outline-primary btn-sm rounded-pill px-3">View All</a>
          </div>
          <div class="table-responsive">
            <table class="table table-hover align-middle">
              <thead>
                <tr>
                  <th scope="col" class="border-0 text-muted">Reference</th>
                  <th scope="col" class="border-0 text-muted">Venue</th>
                  <th scope="col" class="border-0 text-muted">Campus</th>
                  <th scope="col" class="border-0 text-muted">Date</th>
                  <th scope="col" class="border-0 text-muted">Status</th>
                  <th scope="col" class="border-0 text-muted">Action</th>
                </tr>
              </thead>
              <tbody>
                ${bookings.slice(0, 3).map(b => `
                  <tr>
                    <td class="fw-bold">${b.referenceId}</td>
                    <td>${b.venue}</td>
                    <td>${b.campus}</td>
                    <td>${formatDateString(b.date)}</td>
                    <td><span class="badge-status ${getBookingBadgeClass(b.status)}">${getBookingStatusLabel(b.status)}</span></td>
                    <td>
                      <button class="btn btn-light btn-sm rounded-circle" onclick="showBookingPassModal('${b.id}')" title="View Ticket Pass">
                        <i class="fas fa-qrcode"></i>
                      </button>
                    </td>
                  </tr>
                `).join("")}
                ${bookings.length === 0 ? '<tr><td colspan="6" class="text-center text-muted py-4">No bookings found. <a href="#bookings">Make a request</a></td></tr>' : ''}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      
      <!-- Right side: Mini profile / Upload Student ID -->
      <div class="col-12 col-lg-4">
        <div class="card-saas text-center">
          <h5 class="fw-bold mb-3 text-start">Identity Center</h5>
          <img src="${user.profilePic || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'}" alt="${user.name}" class="rounded-circle border border-3 border-white shadow-sm mb-3" style="width: 80px; height: 80px; object-fit: cover;">
          <h6 class="fw-bold mb-0">${user.name}</h6>
          <small class="text-muted d-block mb-3">${user.faculty}</small>
          
          ${user.studentIdStatus === "NOT_UPLOADED" || user.studentIdStatus === "REJECTED" ? `
            <div class="id-upload-area p-3 text-start mt-3" onclick="triggerProfileIdUpload()">
              <div class="text-center text-primary mb-2"><i class="fas fa-cloud-upload-alt fa-2x"></i></div>
              <div class="text-center fw-semibold text-dark small">Upload Student ID Card</div>
              <div class="text-center text-muted" style="font-size: 0.75rem;">Required for verifying booking eligibility. Files are uploaded directly to secure Azure Blob Storage.</div>
            </div>
          ` : `
            <div class="border rounded-3 p-3 bg-light mt-3 text-start">
              <div class="fw-semibold text-dark small mb-1"><i class="fas fa-shield-alt text-success me-1"></i> Verified Student ID</div>
              <div class="text-muted" style="font-size: 0.75rem; display:-webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow:hidden;">Linked to secure Azure Blob Storage. Verification complete.</div>
              <div class="text-center mt-2">
                <img src="${user.studentIdCard}" class="img-fluid rounded border shadow-sm" style="max-height: 80px;" alt="Student ID Card Preview">
              </div>
            </div>
          `}
        </div>
      </div>
    </div>
  `;
}

// Help elements for Student ID Status
function getIDStatusBadgeClass(status) {
  switch (status) {
    case "VERIFIED": return "bg-success";
    case "PENDING": return "bg-warning text-dark";
    case "REJECTED": return "bg-danger";
    default: return "bg-secondary";
  }
}

function getIDStatusHelpText(status) {
  switch (status) {
    case "VERIFIED": return "<i class='fas fa-check-circle text-success me-1'></i> Your credentials have been verified.";
    case "PENDING": return "<i class='fas fa-clock text-warning me-1'></i> Under Welfare review. This may take 24-48 hrs.";
    case "REJECTED": return "<i class='fas fa-exclamation-triangle text-danger me-1'></i> ID upload rejected. Re-upload clean image.";
    default: return "<i class='fas fa-info-circle me-1'></i> Upload ID card to request facility bookings.";
  }
}

function renderActiveOrdersWidget(order) {
  // Stepper calculations
  const steps = ["PLACED", "PREPARING", "OUT_FOR_DELIVERY", "ARRIVED_AT_GATE", "COLLECTED"];
  const currentStepIndex = steps.indexOf(order.status);
  
  // Calculate width percentage
  let pct = 0;
  if (currentStepIndex > 0) {
    pct = (currentStepIndex / (steps.length - 1)) * 100;
  }
  
  return `
    <div class="card-saas mt-2">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h5 class="fw-bold mb-0"><i class="fas fa-truck text-primary me-2"></i> Food Delivery Tracker</h5>
        <div>
          <span class="badge bg-primary">Order #${order.id}</span>
          <span class="text-muted small ms-2">${order.restaurantName}</span>
        </div>
      </div>
      
      <div class="stepper-wrapper">
        <div class="stepper-progress" style="width: ${pct}%"></div>
        
        <div class="stepper-item ${currentStepIndex >= 0 ? (currentStepIndex > 0 ? 'completed' : 'active') : ''}">
          <div class="stepper-icon"><i class="fas fa-file-invoice-dollar"></i></div>
          <div class="stepper-title">Placed</div>
        </div>
        <div class="stepper-item ${currentStepIndex >= 1 ? (currentStepIndex > 1 ? 'completed' : 'active') : ''}">
          <div class="stepper-icon"><i class="fas fa-fire-burner"></i></div>
          <div class="stepper-title">Preparing</div>
        </div>
        <div class="stepper-item ${currentStepIndex >= 2 ? (currentStepIndex > 2 ? 'completed' : 'active') : ''}">
          <div class="stepper-icon"><i class="fas fa-shipping-fast"></i></div>
          <div class="stepper-title">Out for Delivery</div>
        </div>
        <div class="stepper-item ${currentStepIndex >= 3 ? (currentStepIndex > 3 ? 'completed' : 'active') : ''}">
          <div class="stepper-icon"><i class="fas fa-door-open"></i></div>
          <div class="stepper-title">Arrived at Gate</div>
        </div>
        <div class="stepper-item ${currentStepIndex >= 4 ? (currentStepIndex > 4 ? 'completed' : 'active') : ''}">
          <div class="stepper-icon"><i class="fas fa-hands"></i></div>
          <div class="stepper-title">Collected</div>
        </div>
      </div>
      
      ${order.status === "ARRIVED_AT_GATE" ? `
        <div class="alert alert-warning border-0 bg-warning bg-opacity-10 d-flex align-items-center mb-0 mt-3 p-3">
          <i class="fas fa-bell fa-lg text-warning me-3"></i>
          <div>
            <div class="fw-bold text-dark">Notification: Food Arrived at Gate!</div>
            <div class="small text-muted">Your food has arrived at the gate. Please collect it immediately.</div>
            <button class="btn btn-sm btn-warning mt-2 fw-semibold" onclick="markOrderCollected('${order.id}')">I Have Collected It</button>
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

// Officer Dashboard (Welfare & Registrar)
function renderOfficerDashboard(container, user) {
  const allBookings = db.getBookings();
  let pendingBookings = [];
  let title = "";
  let desc = "";
  
  if (user.role === "welfare") {
    pendingBookings = allBookings.filter(b => b.status === "PENDING_WELFARE");
    title = "Welfare Office Booking Requests";
    desc = "Review, add verification comments, and recommend bookings for Registrar approval.";
  } else if (user.role === "registrar") {
    pendingBookings = allBookings.filter(b => b.status === "PENDING_REGISTRAR");
    title = "Registrar Final Sign-offs";
    desc = "Perform final approval or reject requests recommended by the Welfare Officer.";
  }
  
  container.innerHTML = `
    <div class="mb-4">
      <h2 class="fw-bold mb-1">${title}</h2>
      <p class="text-muted mb-0">${desc}</p>
    </div>
    
    <!-- Requests Table Card -->
    <div class="card-saas">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <h5 class="fw-bold mb-0">Pending Approvals (${pendingBookings.length})</h5>
        <span class="text-muted small">SEUSL Connect Booking workflow</span>
      </div>
      
      <div class="table-responsive">
        <table class="table table-hover align-middle">
          <thead>
            <tr>
              <th scope="col" class="text-muted">Reference</th>
              <th scope="col" class="text-muted">Student Name</th>
              <th scope="col" class="text-muted">Venue</th>
              <th scope="col" class="text-muted">Campus</th>
              <th scope="col" class="text-muted">Requested Date</th>
              <th scope="col" class="text-muted">Participants</th>
              ${user.role === 'registrar' ? '<th scope="col" class="text-muted">Welfare Comment</th>' : ''}
              <th scope="col" class="text-muted text-end">Action</th>
            </tr>
          </thead>
          <tbody>
            ${pendingBookings.map(b => `
              <tr>
                <td class="fw-bold">${b.referenceId}</td>
                <td>
                  <div class="fw-semibold text-dark">${b.studentName}</div>
                  <small class="text-muted">${b.studentId === 'usr_student' ? 'Nuha Mohamed' : 'Student'}</small>
                </td>
                <td>${b.venue}</td>
                <td><span class="badge bg-light text-dark border">${b.campus}</span></td>
                <td>
                  <div>${formatDateString(b.date)}</div>
                  <small class="text-muted">${b.timeSlot}</small>
                </td>
                <td>${b.expectedParticipants}</td>
                ${user.role === 'registrar' ? `<td><em class="text-muted small">"${b.welfareComment || 'None'}"</em></td>` : ''}
                <td class="text-end">
                  <button class="btn btn-outline-primary btn-sm rounded-pill px-3" onclick="openApprovalModal('${b.id}')">
                    Review Request
                  </button>
                </td>
              </tr>
            `).join("")}
            ${pendingBookings.length === 0 ? '<tr><td colspan="8" class="text-center text-muted py-5"><h4>No pending requests!</h4><p class="mb-0">All booking approvals are up to date.</p></td></tr>' : ''}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// Student Venue Booking Page
function renderBookingsView(container, user) {
  if (user.role === "student") {
    const bookings = db.getBookings().filter(b => b.studentId === user.id);
    
    container.innerHTML = `
      <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 class="fw-bold mb-1">Venue Bookings</h2>
          <p class="text-muted mb-0">Digitized room reservations for SEUSL Campuses.</p>
        </div>
        <button class="btn btn-primary rounded-pill px-4" data-bs-toggle="modal" data-bs-target="#newBookingModal">
          <i class="fas fa-plus me-1"></i> Request Venue Booking
        </button>
      </div>
      
      <!-- Bookings list -->
      <div class="card-saas">
        <h5 class="fw-bold mb-4">My Bookings History</h5>
        <div class="table-responsive">
          <table class="table table-hover align-middle">
            <thead>
              <tr>
                <th scope="col" class="text-muted">Reference</th>
                <th scope="col" class="text-muted">Venue</th>
                <th scope="col" class="text-muted">Campus</th>
                <th scope="col" class="text-muted">Requested Date</th>
                <th scope="col" class="text-muted">Time Slot</th>
                <th scope="col" class="text-muted">Status</th>
                <th scope="col" class="text-muted">Details</th>
                <th scope="col" class="text-muted text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              ${bookings.map(b => `
                <tr>
                  <td class="fw-bold">${b.referenceId}</td>
                  <td>${b.venue}</td>
                  <td><span class="badge bg-light text-dark border">${b.campus}</span></td>
                  <td>${formatDateString(b.date)}</td>
                  <td>${b.timeSlot}</td>
                  <td><span class="badge-status ${getBookingBadgeClass(b.status)}">${getBookingStatusLabel(b.status)}</span></td>
                  <td>
                    <div style="max-width: 250px;" class="text-truncate" title="${b.purpose}">${b.purpose}</div>
                    ${b.status === 'REJECTED' && (b.welfareComment || b.registrarComment) ? 
                      `<small class="text-danger d-block">Comment: ${b.welfareComment || b.registrarComment}</small>` : ''}
                  </td>
                  <td class="text-end">
                    <button class="btn btn-light btn-sm rounded-circle" onclick="showBookingPassModal('${b.id}')">
                      <i class="fas fa-qrcode"></i>
                    </button>
                  </td>
                </tr>
              `).join("")}
              ${bookings.length === 0 ? '<tr><td colspan="8" class="text-center text-muted py-5">No bookings created yet. Request your first venue space above!</td></tr>' : ''}
            </tbody>
          </table>
        </div>
      </div>
      
      <!-- New Booking Request Modal -->
      <div class="modal fade" id="newBookingModal" tabindex="-1" aria-labelledby="newBookingModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content rounded-4 border-0 shadow">
            <div class="modal-header border-0 pb-0">
              <h5 class="modal-title fw-bold" id="newBookingModalLabel">Request Venue Space</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <form id="new-booking-form">
              <div class="modal-body">
                <div class="mb-3">
                  <label for="booking-venue" class="form-label small fw-semibold text-muted">Select Facility Venue</label>
                  <select class="form-select" id="booking-venue" required>
                    <option value="">Choose Venue...</option>
                    <option value="Main Auditorium">Main Auditorium</option>
                    <option value="Seminar Hall A">Seminar Hall A</option>
                    <option value="Lecture Room 102">Lecture Room 102</option>
                    <option value="Playground">Playground</option>
                  </select>
                </div>
                
                <div class="mb-3">
                  <label for="booking-campus" class="form-label small fw-semibold text-muted">Campus Location</label>
                  <select class="form-select" id="booking-campus" required>
                    <option value="Oluvil">Oluvil Campus</option>
                    <option value="Sammanthurai">Sammanthurai Campus</option>
                  </select>
                </div>
                
                <div class="row">
                  <div class="col-6 mb-3">
                    <label for="booking-date" class="form-label small fw-semibold text-muted">Select Date</label>
                    <input type="date" class="form-control" id="booking-date" required min="${new Date().toISOString().split('T')[0]}">
                  </div>
                  <div class="col-6 mb-3">
                    <label for="booking-time" class="form-label small fw-semibold text-muted">Select Time Slot</label>
                    <select class="form-select" id="booking-time" required>
                      <option value="09:00 AM - 12:00 PM">09:00 AM - 12:00 PM</option>
                      <option value="01:00 PM - 04:00 PM">01:00 PM - 04:00 PM</option>
                      <option value="09:00 AM - 04:00 PM">09:00 AM - 04:00 PM (Full Day)</option>
                      <option value="06:00 PM - 09:00 PM">06:00 PM - 09:00 PM</option>
                    </select>
                  </div>
                </div>
                
                <div class="mb-3">
                  <label for="booking-participants" class="form-label small fw-semibold text-muted">Expected Participants</label>
                  <input type="number" class="form-control" id="booking-participants" placeholder="e.g. 150" required min="1">
                </div>
                
                <div class="mb-3">
                  <label for="booking-request-letter" class="form-label small fw-semibold text-muted">Request Letter (PDF)</label>
                  <input class="form-control" type="file" id="booking-request-letter" accept="application/pdf" required>
                  <div class="form-text" style="font-size: 0.75rem;">Please upload your formal request letter. It will be securely stored in Azure Blob Storage.</div>
                </div>

                <div class="mb-3">
                  <label for="booking-purpose" class="form-label small fw-semibold text-muted">Purpose of Booking</label>
                  <textarea class="form-control" id="booking-purpose" rows="3" placeholder="Provide event details, student group name, etc." required></textarea>
                </div>
              </div>
              <div class="modal-footer border-0 pt-0">
                <button type="button" class="btn btn-light rounded-pill px-4" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-primary rounded-pill px-4">Submit Booking</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;
  } else {
    renderOfficerDashboard(container, user);
  }
}

// Booking Badge helpers
function getBookingBadgeClass(status) {
  switch (status) {
    case "PENDING_WELFARE": return "badge-pending-welfare";
    case "PENDING_REGISTRAR": return "badge-pending-registrar";
    case "APPROVED": return "badge-approved";
    case "REJECTED": return "badge-rejected";
    default: return "bg-secondary";
  }
}

function getBookingStatusLabel(status) {
  switch (status) {
    case "PENDING_WELFARE": return "Pending Welfare Officer";
    case "PENDING_REGISTRAR": return "Pending Registrar Sign-off";
    case "APPROVED": return "Approved";
    case "REJECTED": return "Rejected";
    default: return status;
  }
}

// Campus Events Feed View
function renderEventsView(container, user) {
  const events = db.getEvents();
  
  container.innerHTML = `
    <div class="mb-4">
      <h2 class="fw-bold mb-1">Campus Events</h2>
      <p class="text-muted mb-0">Browse what's happening around SEUSL Oluvil & Sammanthurai campuses.</p>
    </div>
    
    <!-- Filter Tabs -->
    <div class="d-flex gap-2 mb-4">
      <button class="btn btn-primary rounded-pill px-3 py-1.5 btn-sm event-filter-btn active" onclick="filterEvents('all')">All Campus Events</button>
      <button class="btn btn-light border rounded-pill px-3 py-1.5 btn-sm event-filter-btn" onclick="filterEvents('Oluvil')">Oluvil</button>
      <button class="btn btn-light border rounded-pill px-3 py-1.5 btn-sm event-filter-btn" onclick="filterEvents('Sammanthurai')">Sammanthurai</button>
      <button class="btn btn-light border rounded-pill px-3 py-1.5 btn-sm event-filter-btn ms-auto" onclick="filterEvents('my')"><i class="fas fa-ticket-alt me-1"></i> Registered Passes</button>
    </div>
    
    <div class="row g-4" id="events-feed-grid">
      <!-- Dynamically filled by script -->
    </div>
  `;
  
  // Initially show all
  filterEvents('all');
}

function filterEvents(category) {
  const user = db.getCurrentUser();
  const grid = document.getElementById("events-feed-grid");
  if (!grid || !user) return;
  
  // Highlight active button
  const buttons = document.querySelectorAll(".event-filter-btn");
  buttons.forEach(btn => {
    btn.classList.remove("btn-primary", "active");
    btn.classList.add("btn-light", "border");
    if (btn.innerText.toLowerCase().includes(category.toLowerCase()) || 
       (category === 'my' && btn.innerText.includes('Registered'))) {
      btn.classList.add("btn-primary", "active");
      btn.classList.remove("btn-light", "border");
    }
  });
  
  let events = db.getEvents();
  if (category === "Oluvil" || category === "Sammanthurai") {
    events = events.filter(e => e.campus === category);
  } else if (category === "my") {
    events = events.filter(e => e.rsvps.includes(user.id));
  }
  
  if (events.length === 0) {
    grid.innerHTML = `<div class="col-12 text-center text-muted py-5">No events found matching criteria.</div>`;
    return;
  }
  
  grid.innerHTML = events.map(e => {
    const isRsvped = e.rsvps.includes(user.id);
    return `
      <div class="col-12 col-md-6 col-lg-4">
        <div class="event-card">
          <div class="event-banner-wrapper">
            <img src="${e.banner}" alt="${e.title}" class="event-banner">
            <span class="event-campus-badge">${e.campus}</span>
          </div>
          <div class="event-card-body">
            <div class="event-meta">
              <span><i class="far fa-calendar"></i> ${formatDateString(e.date)}</span>
              <span><i class="far fa-clock"></i> ${e.timeSlot.split(' - ')[0]}</span>
            </div>
            <h5 class="event-title text-dark">${e.title}</h5>
            <p class="event-description">${e.description}</p>
            <div class="event-meta mt-1">
              <span><i class="fas fa-map-marker-alt"></i> ${e.venue}</span>
              <span><i class="fas fa-user-friends"></i> ${e.rsvps.length}/${e.capacity}</span>
            </div>
            
            <div class="d-flex gap-2 mt-3 pt-3 border-top">
              <button class="btn btn-outline-primary btn-sm flex-grow-1 rounded-pill" onclick="openEventDetailsModal('${e.id}')">Details</button>
              ${isRsvped ? `
                <button class="btn btn-success btn-sm rounded-pill" onclick="showEventPassModal('${e.id}')" title="View Ticket QR Pass">
                  <i class="fas fa-qrcode"></i> Pass
                </button>
                <button class="btn btn-light btn-sm text-danger border rounded-pill" onclick="cancelRsvp('${e.id}')" title="Cancel Registration">
                  <i class="fas fa-times"></i>
                </button>
              ` : `
                <button class="btn btn-primary btn-sm flex-grow-1 rounded-pill" onclick="rsvpEvent('${e.id}')">RSVP Now</button>
              `}
            </div>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

// Food Ordering View (Student)
function renderFoodView(container, user) {
  const restaurants = db.getRestaurants();
  
  container.innerHTML = `
    <div class="d-flex justify-content-between align-items-center mb-4">
      <div>
        <h2 class="fw-bold mb-1">Hostel Food Delivery</h2>
        <p class="text-muted mb-0">Order food from local restaurants and get it delivered directly to your hostel gate.</p>
      </div>
      <button class="btn btn-outline-primary rounded-pill px-4" onclick="toggleCartDrawer()">
        <i class="fas fa-shopping-cart me-1"></i> Cart (<span id="nav-cart-count">0</span>)
      </button>
    </div>
    
    <!-- Restaurants Grid -->
    <div class="row g-4 mb-5">
      <h5 class="fw-bold mb-1 col-12">Featured Restaurants</h5>
      ${restaurants.map(r => `
        <div class="col-12 col-md-6 col-lg-4">
          <div class="card-saas h-100 p-0 overflow-hidden" onclick="viewRestaurantDetails('${r.id}')" style="cursor: pointer;">
            <img src="${r.image}" class="w-100" style="height: 160px; object-fit: cover;" alt="${r.name}">
            <div class="p-3">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <h6 class="fw-bold mb-0 text-dark">${r.name}</h6>
                <span class="badge bg-warning text-dark"><i class="fas fa-star me-1"></i> ${r.rating}</span>
              </div>
              <p class="text-muted small mb-0">${r.categories.join(" • ")}</p>
            </div>
          </div>
        </div>
      `).join("")}
    </div>
    
    <!-- Menu items section -->
    <div class="row g-4" id="restaurant-menu-section" style="display: none;">
      <!-- Populated dynamically when restaurant is clicked -->
    </div>
  `;
  
  updateCartCount();
}

function viewRestaurantDetails(restaurantId) {
  const section = document.getElementById("restaurant-menu-section");
  if (!section) return;
  
  const rest = db.getRestaurants().find(r => r.id === restaurantId);
  const items = db.getMenuItems(restaurantId);
  
  section.style.display = "flex";
  section.scrollIntoView({ behavior: 'smooth' });
  
  section.innerHTML = `
    <hr class="col-12 my-4">
    <div class="d-flex justify-content-between align-items-center col-12 mb-3">
      <div>
        <h4 class="fw-bold mb-0">${rest.name} Menu</h4>
        <p class="text-muted mb-0 small">Add items to place a hostel delivery order</p>
      </div>
      <button class="btn btn-sm btn-light border rounded-pill" onclick="document.getElementById('restaurant-menu-section').style.display='none'"><i class="fas fa-times me-1"></i> Close Menu</button>
    </div>
    
    ${items.map(item => `
      <div class="col-12 col-md-6">
        <div class="card-saas p-3">
          <div class="d-flex gap-3">
            <img src="${item.image}" alt="${item.name}" class="rounded-3" style="width: 80px; height: 80px; object-fit: cover;">
            <div class="flex-grow-1">
              <div class="d-flex justify-content-between">
                <h6 class="fw-bold mb-1 text-dark">${item.name}</h6>
                <span class="fw-semibold text-primary">Rs. ${item.price}</span>
              </div>
              <p class="text-muted small mb-2" style="font-size: 0.8rem; display:-webkit-box;-webkit-line-clamp: 2;-webkit-box-orient:vertical;overflow:hidden;">${item.description}</p>
              <div class="d-flex justify-content-between align-items-center">
                <span class="badge bg-light text-muted text-uppercase" style="font-size: 0.65rem;">${item.category}</span>
                <button class="btn btn-primary btn-sm rounded-pill px-3" onclick="addToCart('${item.id}', '${item.name}', ${item.price}, '${item.image}', '${rest.id}', '${rest.name}')">Add to Cart</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `).join("")}
  `;
}

// Vendor Dashboard Orders List
function renderVendorOrdersView(container, user) {
  const orders = db.getOrders(user.restaurantId);
  
  container.innerHTML = `
    <div class="mb-4">
      <h2 class="fw-bold mb-1">Restaurant Orders Dashboard</h2>
      <p class="text-muted mb-0">Manage and track hostel delivery orders for Lakeside Food Court.</p>
    </div>
    
    <!-- Orders Board -->
    <div class="card-saas">
      <h5 class="fw-bold mb-4">Active Orders (${orders.filter(o => o.status !== 'COLLECTED').length})</h5>
      <div class="table-responsive">
        <table class="table table-hover align-middle">
          <thead>
            <tr>
              <th scope="col" class="text-muted">Order ID</th>
              <th scope="col" class="text-muted">Student Details</th>
              <th scope="col" class="text-muted">Hostel Address</th>
              <th scope="col" class="text-muted">Items ordered</th>
              <th scope="col" class="text-muted">Total</th>
              <th scope="col" class="text-muted">Status</th>
              <th scope="col" class="text-muted text-end">Action</th>
            </tr>
          </thead>
          <tbody>
            ${orders.map(o => `
              <tr>
                <td class="fw-bold">#${o.id}</td>
                <td>
                  <div class="fw-semibold text-dark">${o.studentName}</div>
                  <small class="text-muted">ID: ${o.studentId}</small>
                </td>
                <td><span class="small text-dark fw-medium">${o.hostelAddress}</span></td>
                <td>
                  <div style="font-size: 0.85rem;">
                    ${o.items.map(item => `<div>${item.quantity}x ${item.name}</div>`).join("")}
                  </div>
                </td>
                <td class="fw-bold">Rs. ${o.total}</td>
                <td>
                  <span class="badge ${getVendorOrderStatusBadgeClass(o.status)}">${o.status.replace(/_/g, ' ')}</span>
                </td>
                <td class="text-end">
                  ${o.status !== 'COLLECTED' ? `
                    <div class="dropdown">
                      <button class="btn btn-outline-primary btn-sm rounded-pill dropdown-toggle px-3" type="button" data-bs-toggle="dropdown" aria-expanded="false">
                        Update Status
                      </button>
                      <ul class="dropdown-menu dropdown-menu-end shadow">
                        <li><a class="dropdown-item" href="#" onclick="updateVendorOrderStatus('${o.id}', 'PREPARING')"><i class="fas fa-fire-burner me-2 text-warning"></i> Preparing</a></li>
                        <li><a class="dropdown-item" href="#" onclick="updateVendorOrderStatus('${o.id}', 'OUT_FOR_DELIVERY')"><i class="fas fa-shipping-fast me-2 text-info"></i> Out for Delivery</a></li>
                        <li><a class="dropdown-item" href="#" onclick="updateVendorOrderStatus('${o.id}', 'ARRIVED_AT_GATE')"><i class="fas fa-bell me-2 text-primary"></i> Arrived at Gate</a></li>
                        <li><a class="dropdown-item" href="#" onclick="updateVendorOrderStatus('${o.id}', 'COLLECTED')"><i class="fas fa-check-circle me-2 text-success"></i> Collected</a></li>
                      </ul>
                    </div>
                  ` : `<span class="text-success small"><i class="fas fa-check-double"></i> Complete</span>`}
                </td>
              </tr>
            `).join("")}
            ${orders.length === 0 ? '<tr><td colspan="7" class="text-center text-muted py-5">No active orders found.</td></tr>' : ''}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function getVendorOrderStatusBadgeClass(status) {
  switch (status) {
    case "PLACED": return "bg-secondary";
    case "PREPARING": return "bg-warning text-dark";
    case "OUT_FOR_DELIVERY": return "bg-info text-dark";
    case "ARRIVED_AT_GATE": return "bg-primary";
    case "COLLECTED": return "bg-success";
    default: return "bg-secondary";
  }
}

// Vendor Menu Management
function renderVendorMenuView(container, user) {
  const items = db.getMenuItems(user.restaurantId);
  
  container.innerHTML = `
    <div class="d-flex justify-content-between align-items-center mb-4">
      <div>
        <h2 class="fw-bold mb-1">Menu Management</h2>
        <p class="text-muted mb-0">Upload and update food offerings on the digital platform.</p>
      </div>
      <button class="btn btn-primary rounded-pill px-4" data-bs-toggle="modal" data-bs-target="#newMenuItemModal">
        <i class="fas fa-plus me-1"></i> Add Menu Item
      </button>
    </div>
    
    <!-- Menu Grid -->
    <div class="row g-4">
      ${items.map(item => `
        <div class="col-12 col-md-4">
          <div class="card-saas p-0 overflow-hidden h-100 d-flex flex-column">
            <img src="${item.image}" alt="${item.name}" class="w-100" style="height: 150px; object-fit: cover;">
            <div class="p-3 flex-grow-1 d-flex flex-column">
              <div class="d-flex justify-content-between align-items-start mb-2">
                <h6 class="fw-bold mb-0 text-dark">${item.name}</h6>
                <span class="fw-bold text-primary">Rs. ${item.price}</span>
              </div>
              <p class="text-muted small mb-3 flex-grow-1">${item.description}</p>
              <div class="d-flex justify-content-between align-items-center mt-auto border-top pt-2">
                <span class="badge bg-light text-muted text-uppercase" style="font-size: 0.7rem;">${item.category}</span>
                <button class="btn btn-sm text-danger btn-light border rounded-pill" onclick="deleteMenuItem('${item.id}')">
                  <i class="fas fa-trash-alt me-1"></i> Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      `).join("")}
      ${items.length === 0 ? '<div class="col-12 text-center text-muted py-5">No menu items found. Upload one now!</div>' : ''}
    </div>
    
    <!-- New Menu Item Modal -->
    <div class="modal fade" id="newMenuItemModal" tabindex="-1" aria-labelledby="newMenuItemModalLabel" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content rounded-4 border-0 shadow">
          <div class="modal-header border-0 pb-0">
            <h5 class="modal-title fw-bold" id="newMenuItemModalLabel">Add Menu Item</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <form id="new-menu-item-form">
            <div class="modal-body">
              <div class="mb-3">
                <label for="item-name" class="form-label small fw-semibold text-muted">Item Name</label>
                <input type="text" class="form-control" id="item-name" placeholder="e.g. Masala Dosa" required>
              </div>
              
              <div class="row">
                <div class="col-6 mb-3">
                  <label for="item-price" class="form-label small fw-semibold text-muted">Price (Rs.)</label>
                  <input type="number" class="form-control" id="item-price" placeholder="450" required min="1">
                </div>
                <div class="col-6 mb-3">
                  <label for="item-category" class="form-label small fw-semibold text-muted">Category</label>
                  <select class="form-select" id="item-category" required>
                    <option value="Breakfast">Breakfast</option>
                    <option value="Lunch">Lunch</option>
                    <option value="Dinner">Dinner</option>
                    <option value="Fast Food">Fast Food</option>
                    <option value="Drinks">Drinks</option>
                    <option value="Snacks">Snacks</option>
                  </select>
                </div>
              </div>
              
              <div class="mb-3">
                <label for="item-image" class="form-label small fw-semibold text-muted">Item Image (Azure Blob Mock URL)</label>
                <input type="url" class="form-control" id="item-image" value="https://images.unsplash.com/photo-1512152272829-e3139592d56f?auto=format&fit=crop&q=80&w=300" required>
              </div>
              
              <div class="mb-3">
                <label for="item-desc" class="form-label small fw-semibold text-muted">Item Description</label>
                <textarea class="form-control" id="item-desc" rows="3" placeholder="Briefly describe the food..." required></textarea>
              </div>
            </div>
            <div class="modal-footer border-0 pt-0">
              <button type="button" class="btn btn-light rounded-pill px-4" data-bs-dismiss="modal">Cancel</button>
              <button type="submit" class="btn btn-primary rounded-pill px-4">Upload Item</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
}

// Admin Users management View
function renderAdminUsersView(container, user) {
  const users = db.getUsers();
  
  container.innerHTML = `
    <div class="mb-4">
      <h2 class="fw-bold mb-1">User Administration</h2>
      <p class="text-muted mb-0">Manage access levels, profiles, and verify student registrations.</p>
    </div>
    
    <div class="card-saas">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <h5 class="fw-bold mb-0">System Accounts</h5>
        <span class="badge bg-primary rounded-pill">${users.length} Users</span>
      </div>
      
      <div class="table-responsive">
        <table class="table table-hover align-middle">
          <thead>
            <tr>
              <th scope="col" class="text-muted">User</th>
              <th scope="col" class="text-muted">Email</th>
              <th scope="col" class="text-muted">Role</th>
              <th scope="col" class="text-muted">Department/Faculty</th>
              <th scope="col" class="text-muted">Student Verification</th>
              <th scope="col" class="text-muted text-end">Action</th>
            </tr>
          </thead>
          <tbody>
            ${users.map(u => `
              <tr>
                <td>
                  <div class="d-flex align-items-center gap-2">
                    <img src="${u.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100'}" alt="${u.name}" class="rounded-circle" style="width: 38px; height: 38px; object-fit: cover;">
                    <div>
                      <div class="fw-semibold text-dark">${u.name}</div>
                      ${u.registrationNumber ? `<small class="text-muted">${u.registrationNumber}</small>` : ''}
                    </div>
                  </div>
                </td>
                <td>${u.email}</td>
                <td><span class="badge bg-light text-dark text-capitalize border">${u.role}</span></td>
                <td><span class="small text-muted">${u.faculty || 'System'}</span></td>
                <td>
                  ${u.role === 'student' ? `
                    <span class="badge ${getIDStatusBadgeClass(u.studentIdStatus)}">${u.studentIdStatus}</span>
                  ` : `<span class="text-muted small">Not Applicable</span>`}
                </td>
                <td class="text-end">
                  ${u.role === 'student' && u.studentIdStatus === 'PENDING' ? `
                    <button class="btn btn-sm btn-success rounded-pill px-2" onclick="verifyStudentId('${u.id}', 'VERIFIED')"><i class="fas fa-check"></i> Verify</button>
                    <button class="btn btn-sm btn-danger rounded-pill px-2" onclick="verifyStudentId('${u.id}', 'REJECTED')"><i class="fas fa-times"></i> Reject</button>
                  ` : `
                    <button class="btn btn-light btn-sm text-muted rounded-circle" onclick="alert('User profile settings can be modified in profile section.')"><i class="fas fa-edit"></i></button>
                  `}
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// Admin Events management View
function renderAdminEventsView(container, user) {
  const events = db.getEvents();
  
  container.innerHTML = `
    <div class="d-flex justify-content-between align-items-center mb-4">
      <div>
        <h2 class="fw-bold mb-1">Manage Campus Events</h2>
        <p class="text-muted mb-0">Publish official seminars, symposia, and athletic events.</p>
      </div>
      <button class="btn btn-primary rounded-pill px-4" data-bs-toggle="modal" data-bs-target="#newEventModal">
        <i class="fas fa-plus me-1"></i> Add Event
      </button>
    </div>
    
    <div class="card-saas">
      <h5 class="fw-bold mb-4">Active Calendars</h5>
      <div class="table-responsive">
        <table class="table table-hover align-middle">
          <thead>
            <tr>
              <th scope="col" class="text-muted">Title</th>
              <th scope="col" class="text-muted">Campus</th>
              <th scope="col" class="text-muted">Venue</th>
              <th scope="col" class="text-muted">Scheduled</th>
              <th scope="col" class="text-muted">RSVPs</th>
              <th scope="col" class="text-muted text-end">Action</th>
            </tr>
          </thead>
          <tbody>
            ${events.map(e => `
              <tr>
                <td class="fw-bold text-dark">${e.title}</td>
                <td><span class="badge bg-light text-dark border">${e.campus}</span></td>
                <td>${e.venue}</td>
                <td>${formatDateString(e.date)} <span class="text-muted text-sm">(${e.timeSlot})</span></td>
                <td><span class="badge bg-info text-dark">${e.rsvps.length}/${e.capacity}</span></td>
                <td class="text-end">
                  <button class="btn btn-sm btn-light text-danger border rounded-pill" onclick="deleteEvent('${e.id}')"><i class="fas fa-trash-alt"></i> Delete</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
    
    <!-- New Event Modal -->
    <div class="modal fade" id="newEventModal" tabindex="-1" aria-labelledby="newEventModalLabel" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content rounded-4 border-0 shadow">
          <div class="modal-header border-0 pb-0">
            <h5 class="modal-title fw-bold" id="newEventModalLabel">Publish Campus Event</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <form id="new-event-form">
            <div class="modal-body">
              <div class="mb-3">
                <label for="ev-title" class="form-label small fw-semibold text-muted">Event Title</label>
                <input type="text" class="form-control" id="ev-title" placeholder="e.g. Hackathon 2026" required>
              </div>
              
              <div class="row">
                <div class="col-6 mb-3">
                  <label for="ev-campus" class="form-label small fw-semibold text-muted">Campus Location</label>
                  <select class="form-select" id="ev-campus" required>
                    <option value="Oluvil">Oluvil Campus</option>
                    <option value="Sammanthurai">Sammanthurai Campus</option>
                  </select>
                </div>
                <div class="col-6 mb-3">
                  <label for="ev-venue" class="form-label small fw-semibold text-muted">Venue</label>
                  <input type="text" class="form-control" id="ev-venue" placeholder="Main Auditorium" required>
                </div>
              </div>
              
              <div class="row">
                <div class="col-6 mb-3">
                  <label for="ev-date" class="form-label small fw-semibold text-muted">Date</label>
                  <input type="date" class="form-control" id="ev-date" required>
                </div>
                <div class="col-6 mb-3">
                  <label for="ev-time" class="form-label small fw-semibold text-muted">Time Slot</label>
                  <input type="text" class="form-control" id="ev-time" placeholder="09:00 AM - 04:00 PM" required>
                </div>
              </div>
              
              <div class="row">
                <div class="col-6 mb-3">
                  <label for="ev-capacity" class="form-label small fw-semibold text-muted">Capacity</label>
                  <input type="number" class="form-control" id="ev-capacity" placeholder="300" required min="1">
                </div>
                <div class="col-6 mb-3">
                  <label for="ev-organizer" class="form-label small fw-semibold text-muted">Organizer</label>
                  <input type="text" class="form-control" id="ev-organizer" placeholder="FAS Computer Society" required>
                </div>
              </div>
              
              <div class="mb-3">
                <label for="ev-banner" class="form-label small fw-semibold text-muted">Banner URL (Azure Storage Mock)</label>
                <input type="url" class="form-control" id="ev-banner" value="https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80&w=800" required>
              </div>
              
              <div class="mb-3">
                <label for="ev-desc" class="form-label small fw-semibold text-muted">Event Description</label>
                <textarea class="form-control" id="ev-desc" rows="3" placeholder="Provide full details about speakers, registration terms, etc." required></textarea>
              </div>
            </div>
            <div class="modal-footer border-0 pt-0">
              <button type="button" class="btn btn-light rounded-pill px-4" data-bs-dismiss="modal">Cancel</button>
              <button type="submit" class="btn btn-primary rounded-pill px-4">Publish Event</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
}

// Admin Monitor Bookings View
function renderAdminBookingsView(container, user) {
  const bookings = db.getBookings();
  const orders = db.getOrders();
  
  container.innerHTML = `
    <div class="mb-4">
      <h2 class="fw-bold mb-1">System Monitoring</h2>
      <p class="text-muted mb-0">Overview of all active reservations and food delivery orders.</p>
    </div>
    
    <div class="row">
      <div class="col-12 col-lg-6">
        <div class="card-saas">
          <h5 class="fw-bold mb-4">Venue Bookings Dashboard</h5>
          <div class="table-responsive">
            <table class="table table-hover align-middle table-sm">
              <thead>
                <tr>
                  <th scope="col" class="text-muted">Ref</th>
                  <th scope="col" class="text-muted">Student</th>
                  <th scope="col" class="text-muted">Venue</th>
                  <th scope="col" class="text-muted">Status</th>
                </tr>
              </thead>
              <tbody>
                ${bookings.map(b => `
                  <tr>
                    <td class="fw-bold">${b.referenceId}</td>
                    <td>${b.studentName}</td>
                    <td>${b.venue} (${b.campus})</td>
                    <td><span class="badge-status ${getBookingBadgeClass(b.status)}" style="font-size:0.75rem; padding: 0.25em 0.5em;">${b.status.replace('PENDING_', '')}</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      
      <div class="col-12 col-lg-6">
        <div class="card-saas">
          <h5 class="fw-bold mb-4">Hostel Deliveries Dashboard</h5>
          <div class="table-responsive">
            <table class="table table-hover align-middle table-sm">
              <thead>
                <tr>
                  <th scope="col" class="text-muted">ID</th>
                  <th scope="col" class="text-muted">Hostel Address</th>
                  <th scope="col" class="text-muted">Items</th>
                  <th scope="col" class="text-muted">Status</th>
                </tr>
              </thead>
              <tbody>
                ${orders.map(o => `
                  <tr>
                    <td class="fw-bold">#${o.id}</td>
                    <td><div class="text-truncate" style="max-width: 140px;">${o.hostelAddress}</div></td>
                    <td><small>${o.items.length} items</small></td>
                    <td><span class="badge ${getVendorOrderStatusBadgeClass(o.status)}" style="font-size:0.75rem; padding: 0.25em 0.5em;">${o.status}</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
}

// User Profile View
function renderProfileView(container, user) {
  container.innerHTML = `
    <div class="mb-4">
      <h2 class="fw-bold mb-1">My Profile</h2>
      <p class="text-muted mb-0">Manage your SEUSL identity details, security parameters, and files.</p>
    </div>
    
    <div class="row">
      <!-- Left Profile Card -->
      <div class="col-12 col-md-4 mb-4">
        <div class="card-saas text-center">
          <img src="${user.profilePic || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'}" alt="${user.name}" class="rounded-circle border border-3 border-white shadow-sm mb-3" style="width: 110px; height: 110px; object-fit: cover;">
          <h5 class="fw-bold mb-1 text-dark">${user.name}</h5>
          <span class="badge bg-primary text-uppercase mb-3">${user.role}</span>
          
          <div class="text-start border-top pt-3 mt-2">
            <div class="d-flex justify-content-between mb-2 small text-muted">
              <span>Access Level:</span>
              <strong class="text-dark text-uppercase">${user.role}</strong>
            </div>
            <div class="d-flex justify-content-between mb-2 small text-muted">
              <span>Affiliation:</span>
              <strong class="text-dark">${user.faculty || 'N/A'}</strong>
            </div>
            ${user.registrationNumber ? `
              <div class="d-flex justify-content-between mb-2 small text-muted">
                <span>Reg Number:</span>
                <strong class="text-dark">${user.registrationNumber}</strong>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
      
      <!-- Profile Form -->
      <div class="col-12 col-md-8">
        <div class="card-saas">
          <h5 class="fw-bold mb-4">Identity Details</h5>
          <form id="profile-form">
            <div class="row">
              <div class="col-md-6 mb-3">
                <label for="prof-name" class="form-label small fw-semibold text-muted">Full Name</label>
                <input type="text" class="form-control" id="prof-name" value="${user.name}" required>
              </div>
              <div class="col-md-6 mb-3">
                <label for="prof-email" class="form-label small fw-semibold text-muted">Email Address</label>
                <input type="email" class="form-control" id="prof-email" value="${user.email}" readonly>
                <small class="text-muted">Admin-managed account</small>
              </div>
            </div>
            
            <div class="row">
              <div class="col-md-6 mb-3">
                <label for="prof-phone" class="form-label small fw-semibold text-muted">Phone Number</label>
                <input type="text" class="form-control" id="prof-phone" value="${user.phone || ''}">
              </div>
              <div class="col-md-6 mb-3">
                <label for="prof-pic" class="form-label small fw-semibold text-muted">Profile Photo Mock URL</label>
                <input type="url" class="form-control" id="prof-pic" value="${user.profilePic || ''}">
              </div>
            </div>
            
            ${user.role === 'student' ? `
              <div class="row border-top pt-3 mt-2">
                <h6 class="fw-bold mb-3">Student Registration Metrics</h6>
                <div class="col-md-6 mb-3">
                  <label for="prof-faculty" class="form-label small fw-semibold text-muted">Faculty</label>
                  <input type="text" class="form-control" id="prof-faculty" value="${user.faculty || ''}" required>
                </div>
                <div class="col-md-6 mb-3">
                  <label for="prof-dept" class="form-label small fw-semibold text-muted">Department</label>
                  <input type="text" class="form-control" id="prof-dept" value="${user.department || ''}" required>
                </div>
              </div>
            ` : ''}
            
            <div class="border-top pt-3 mt-3 text-end">
              <button type="submit" class="btn btn-primary rounded-pill px-4">Save Changes</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
}

// Render Admin Dashboard
function renderAdminDashboard(container, user) {
  const users = db.getUsers();
  const bookings = db.getBookings();
  const events = db.getEvents();
  const orders = db.getOrders();
  
  container.innerHTML = `
    <div class="mb-4">
      <h2 class="fw-bold mb-1">System Overview & Analytics</h2>
      <p class="text-muted mb-0">SEUSL Connect Platform Status Board.</p>
    </div>
    
    <!-- Stat row -->
    <div class="row">
      <div class="col-12 col-md-3">
        <div class="card-saas card-stat">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <div class="text-muted small fw-semibold text-uppercase">Total Users</div>
              <div class="stat-number mt-1">${users.length}</div>
            </div>
            <div class="stat-icon"><i class="fas fa-users"></i></div>
          </div>
        </div>
      </div>
      
      <div class="col-12 col-md-3">
        <div class="card-saas card-stat">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <div class="text-muted small fw-semibold text-uppercase">Total Bookings</div>
              <div class="stat-number mt-1">${bookings.length}</div>
            </div>
            <div class="stat-icon"><i class="fas fa-calendar-check"></i></div>
          </div>
        </div>
      </div>
      
      <div class="col-12 col-md-3">
        <div class="card-saas card-stat">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <div class="text-muted small fw-semibold text-uppercase">Active Events</div>
              <div class="stat-number mt-1">${events.length}</div>
            </div>
            <div class="stat-icon"><i class="fas fa-calendar-day"></i></div>
          </div>
        </div>
      </div>
      
      <div class="col-12 col-md-3">
        <div class="card-saas card-stat">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <div class="text-muted small fw-semibold text-uppercase">Food Orders</div>
              <div class="stat-number mt-1">${orders.length}</div>
            </div>
            <div class="stat-icon"><i class="fas fa-motorcycle"></i></div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Analytics Graphs -->
    <div class="row mt-2">
      <div class="col-12 col-lg-8 mb-4">
        <div class="card-saas">
          <h5 class="fw-bold mb-4">Monthly Campus Operations</h5>
          <div style="height: 300px; position: relative;">
            <canvas id="monthlyOperationsChart"></canvas>
          </div>
        </div>
      </div>
      
      <div class="col-12 col-lg-4 mb-4">
        <div class="card-saas">
          <h5 class="fw-bold mb-4">Order Distributions</h5>
          <div style="height: 300px; position: relative; display: flex; align-items: center; justify-content: center;">
            <canvas id="orderPieChart"></canvas>
          </div>
        </div>
      </div>
    </div>
  `;
  
  // Render Charts immediately
  setTimeout(() => {
    initAdminCharts();
  }, 100);
}

// ChartJS renderer for Admin
function initAdminCharts() {
  const monthlyCanvas = document.getElementById("monthlyOperationsChart");
  const pieCanvas = document.getElementById("orderPieChart");
  if (!monthlyCanvas || !pieCanvas) return;
  
  // Monthly Operations Chart (Bar + Line combination)
  new Chart(monthlyCanvas, {
    type: 'bar',
    data: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      datasets: [
        {
          label: 'Venue Bookings',
          data: [12, 19, 15, 8, 22, 35],
          backgroundColor: 'rgba(59, 130, 246, 0.75)',
          borderRadius: 6
        },
        {
          label: 'Event RSVPs (x10)',
          data: [8, 14, 25, 17, 30, 48],
          type: 'line',
          borderColor: '#10b981',
          borderWidth: 2,
          tension: 0.3,
          fill: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom' }
      },
      scales: {
        y: { beginAtZero: true }
      }
    }
  });
  
  // Food Order Distributions Pie Chart
  new Chart(pieCanvas, {
    type: 'doughnut',
    data: {
      labels: ['Lakeside Court', 'Oluvil Cafe', 'FAS Juice Bar'],
      datasets: [{
        data: [65, 25, 10],
        backgroundColor: ['#1e40af', '#3b82f6', '#93c5fd'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom' }
      }
    }
  });
}

// 4. Global Action Handlers
function setupGlobalListeners() {
  // Login Form
  document.addEventListener("submit", e => {
    if (e.target && e.target.id === "login-form") {
      e.preventDefault();
      const email = document.getElementById("login-email").value;
      const pass = document.getElementById("login-password").value;
      
      if (window.SEUSL_CONNECT_CONFIG && window.SEUSL_CONNECT_CONFIG.useApiMode) {
        // Authenticate with Spring Boot Backend API
        const url = `${window.SEUSL_CONNECT_CONFIG.apiBaseUrl}/auth/login?email=${encodeURIComponent(email)}&password=${encodeURIComponent(pass)}`;
        fetch(url, { method: "POST" })
          .then(res => {
            if (!res.ok) throw new Error("Invalid email or password");
            return res.json();
          })
          .then(user => {
            // Cache in local storage users database if not exists
            const users = db.getUsers();
            if (!users.some(u => u.id === user.id)) {
              users.push(user);
              localStorage.setItem("seusl_users", JSON.stringify(users));
            }
            db.setCurrentUser(user);
            restoreShellLayout();
            renderSidebar();
            window.location.hash = "#dashboard";
          })
          .catch(err => {
            alert(err.message);
          });
      } else {
        const users = db.getUsers();
        const matched = users.find(u => u.email === email && u.password === pass);
        if (matched) {
          db.setCurrentUser(matched);
          restoreShellLayout();
          renderSidebar();
          window.location.hash = "#dashboard";
        } else {
          alert("Invalid email or password!");
        }
      }
    }
    
    // Register Form
    if (e.target && e.target.id === "register-form") {
      e.preventDefault();
      const name = document.getElementById("register-name").value;
      const email = document.getElementById("register-email").value;
      const password = document.getElementById("register-password").value;
      const phone = document.getElementById("register-phone").value;
      const role = document.getElementById("register-role").value;
      
      const userPayload = {
        name,
        email,
        password,
        phone,
        role,
        studentIdStatus: "NOT_UPLOADED"
      };
      
      if (role === "student") {
        userPayload.registrationNumber = document.getElementById("register-number").value;
        userPayload.faculty = document.getElementById("register-faculty").value;
        userPayload.department = document.getElementById("register-department").value;
      }
      
      if (window.SEUSL_CONNECT_CONFIG && window.SEUSL_CONNECT_CONFIG.useApiMode) {
        // Submit to Spring Boot Backend API (Cosmos DB Storage)
        fetch(`${window.SEUSL_CONNECT_CONFIG.apiBaseUrl}/auth/register`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(userPayload)
        })
          .then(res => {
            if (!res.ok) throw new Error("Failed to register. Email might already be in use.");
            return res.json();
          })
          .then(user => {
            // Cache registered user locally and log in
            const users = db.getUsers();
            users.push(user);
            localStorage.setItem("seusl_users", JSON.stringify(users));
            db.setCurrentUser(user);
            restoreShellLayout();
            renderSidebar();
            alert("Account registered successfully in Azure Cosmos DB! Welcome to SEUSL Connect.");
            window.location.hash = "#dashboard";
          })
          .catch(err => {
            alert(err.message);
          });
      } else {
        // Local Simulation mode
        const mockId = "usr_" + Math.random().toString(36).substr(2, 9);
        const newUser = {
          id: mockId,
          ...userPayload
        };
        const users = db.getUsers();
        users.push(newUser);
        localStorage.setItem("seusl_users", JSON.stringify(users));
        db.setCurrentUser(newUser);
        restoreShellLayout();
        renderSidebar();
        alert("Account registered successfully (Local Simulation Mode)!");
        window.location.hash = "#dashboard";
      }
    }
    
    // New Booking Form
    if (e.target && e.target.id === "new-booking-form") {
      e.preventDefault();
      const user = db.getCurrentUser();
      
      // Ensure student is verified
      if (user.role === 'student' && user.studentIdStatus !== 'VERIFIED') {
        alert("Facility reservation is blocked until your Student ID Card has been uploaded and VERIFIED by the Welfare Office.");
        return;
      }
      
      const venue = document.getElementById("booking-venue").value;
      const campus = document.getElementById("booking-campus").value;
      const date = document.getElementById("booking-date").value;
      const timeSlot = document.getElementById("booking-time").value;
      const participants = parseInt(document.getElementById("booking-participants").value);
      const purpose = document.getElementById("booking-purpose").value;
      const fileInput = document.getElementById("booking-request-letter");

      // Temporarily change the submit button to show loading state
      const submitBtn = e.target.querySelector('button[type="submit"]');
      const originalBtnText = submitBtn.innerHTML;
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Uploading...';
      submitBtn.disabled = true;

      // Handle the file upload to Azure Blob Storage via our Spring Boot API
      const formData = new FormData();
      formData.append('file', fileInput.files[0]);
      formData.append('studentId', user.id);
      formData.append('documentType', 'VENUE_BOOKING');

      fetch('http://localhost:8080/api/documents/upload-pdf', {
        method: 'POST',
        body: formData
      })
      .then(async response => {
        if (!response.ok) {
          const text = await response.text();
          throw new Error(`Backend Error (${response.status}): ${text}`);
        }
        return response.json();
      })
      .then(data => {
        const requestLetterUrl = data.blobUrl || data.url || null;

        const bookingPayload = {
          venue,
          campus,
          date,
          timeSlot,
          expectedParticipants: participants,
          purpose,
          studentId: user.id,
          studentName: user.name,
          requestLetterUrl: requestLetterUrl
        };

        if (window.SEUSL_CONNECT_CONFIG && window.SEUSL_CONNECT_CONFIG.useApiMode) {
          // POST to Spring Boot Backend API
          return fetch(`${window.SEUSL_CONNECT_CONFIG.apiBaseUrl}/bookings`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(bookingPayload)
          })
          .then(async res => {
            if (!res.ok) {
              const text = await res.text();
              throw new Error(`Failed to save booking: ${text}`);
            }
            return res.json();
          })
          .then(savedBooking => {
            // Save to local cache
            const bookings = db.getBookings();
            bookings.push(savedBooking);
            localStorage.setItem("seusl_bookings", JSON.stringify(bookings));
            return savedBooking;
          });
        } else {
          // Local storage simulation
          const savedBooking = db.addBooking(bookingPayload);
          return Promise.resolve(savedBooking);
        }
      })
      .then(saved => {
        submitBtn.innerHTML = originalBtnText;
        submitBtn.disabled = false;
        
        const modalEl = document.getElementById("newBookingModal");
        const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
        modal.hide();
        
        renderBookingsView(document.getElementById("content-body"), user);
        
        db.addNotification({
          userId: user.id,
          message: `Your booking request for '${venue}' has been submitted. Letter uploaded successfully!`,
          type: "booking_approved"
        });
      })
      .catch(error => {
        console.error('Error saving booking:', error);
        alert('Operation failed. ' + error.message);
        submitBtn.innerHTML = originalBtnText;
        submitBtn.disabled = false;
      });
    }
    
    // New Menu Item Form
    if (e.target && e.target.id === "new-menu-item-form") {
      e.preventDefault();
      const name = document.getElementById("item-name").value;
      const price = parseInt(document.getElementById("item-price").value);
      const category = document.getElementById("item-category").value;
      const image = document.getElementById("item-image").value;
      const description = document.getElementById("item-desc").value;
      
      const user = db.getCurrentUser();
      db.addMenuItem({
        restaurantId: user.restaurantId,
        name,
        price,
        category,
        image,
        description
      });
      
      // Close modal
      const modalEl = document.getElementById("newMenuItemModal");
      const modal = bootstrap.Modal.getInstance(modalEl);
      modal.hide();
      
      renderVendorMenuView(document.getElementById("content-body"), user);
    }
    
    // New Event Form (Admin)
    if (e.target && e.target.id === "new-event-form") {
      e.preventDefault();
      const title = document.getElementById("ev-title").value;
      const campus = document.getElementById("ev-campus").value;
      const venue = document.getElementById("ev-venue").value;
      const date = document.getElementById("ev-date").value;
      const timeSlot = document.getElementById("ev-time").value;
      const capacity = parseInt(document.getElementById("ev-capacity").value);
      const organizer = document.getElementById("ev-organizer").value;
      const banner = document.getElementById("ev-banner").value;
      const description = document.getElementById("ev-desc").value;
      
      const eventPayload = {
        title, campus, venue, date, timeSlot, capacity, organizer, banner, description, rsvps: []
      };

      if (window.SEUSL_CONNECT_CONFIG && window.SEUSL_CONNECT_CONFIG.useApiMode) {
        fetch(`${window.SEUSL_CONNECT_CONFIG.apiBaseUrl}/events`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(eventPayload)
        })
        .then(res => {
          if (!res.ok) throw new Error("Failed to create event");
          return res.json();
        })
        .then(savedEvent => {
          const events = db.getEvents();
          events.push(savedEvent);
          localStorage.setItem("seusl_events", JSON.stringify(events));
          
          // Close modal
          const modalEl = document.getElementById("newEventModal");
          const modal = bootstrap.Modal.getInstance(modalEl);
          modal.hide();
          
          renderAdminEventsView(document.getElementById("content-body"), db.getCurrentUser());
        })
        .catch(err => {
          alert("Error creating event: " + err.message);
        });
      } else {
        db.addEvent(eventPayload);
        
        // Close modal
        const modalEl = document.getElementById("newEventModal");
        const modal = bootstrap.Modal.getInstance(modalEl);
        modal.hide();
        
        renderAdminEventsView(document.getElementById("content-body"), db.getCurrentUser());
      }
    }
    
    // Profile form
    if (e.target && e.target.id === "profile-form") {
      e.preventDefault();
      const user = db.getCurrentUser();
      const name = document.getElementById("prof-name").value;
      const phone = document.getElementById("prof-phone").value;
      const profilePic = document.getElementById("prof-pic").value;
      
      let updates = { name, phone, profilePic };
      if (user.role === 'student') {
        updates.faculty = document.getElementById("prof-faculty").value;
        updates.department = document.getElementById("prof-dept").value;
      }
      
      db.updateUser({ id: user.id, ...updates });
      alert("Profile updated successfully!");
      renderHeaderWidgets();
      renderSidebar();
      renderProfileView(document.getElementById("content-body"), db.getCurrentUser());
    }
  });
  
  // Logout triggers
  document.addEventListener("click", e => {
    const logoutBtn = e.target.closest("#btn-logout") || e.target.closest("#dropdown-logout");
    if (logoutBtn) {
      e.preventDefault();
      sessionStorage.removeItem("seusl_current_user");
      window.location.hash = "#login";
      renderSidebar();
    }
  });
}

// 5. Cart Logic
function addToCart(itemId, name, price, image, restId, restName) {
  // If cart already has item from another restaurant, warn and clear
  if (activeCart.length > 0 && activeCart[0].restaurantId !== restId) {
    if (!confirm("Your cart contains items from another restaurant. Clear cart and add from " + restName + "?")) {
      return;
    }
    activeCart = [];
  }
  
  const existing = activeCart.find(i => i.id === itemId);
  if (existing) {
    existing.quantity += 1;
  } else {
    activeCart.push({ id: itemId, name, price, image, restaurantId: restId, restaurantName: restName, quantity: 1 });
  }
  
  updateCartCount();
  renderCartDrawer();
  toggleCartDrawer(true);
}

function updateCartCount() {
  const count = activeCart.reduce((acc, curr) => acc + curr.quantity, 0);
  const countBadge = document.getElementById("nav-cart-count");
  if (countBadge) countBadge.innerText = count;
}

function toggleCartDrawer(forceOpen = null) {
  const drawer = document.getElementById("cart-drawer");
  if (!drawer) return;
  
  if (forceOpen === true) {
    drawer.classList.add("open");
  } else if (forceOpen === false) {
    drawer.classList.remove("open");
  } else {
    drawer.classList.toggle("open");
  }
  
  if (drawer.classList.contains("open")) {
    renderCartDrawer();
  }
}

function closeCart() {
  toggleCartDrawer(false);
}

function renderCartDrawer() {
  const body = document.getElementById("cart-body");
  const footer = document.getElementById("cart-footer");
  if (!body || !footer) return;
  
  if (activeCart.length === 0) {
    body.innerHTML = `<div class="text-center text-muted py-5"><i class="fas fa-shopping-cart fa-3x mb-3 text-light"></i><p>Your cart is empty</p></div>`;
    footer.style.display = "none";
    return;
  }
  
  footer.style.display = "block";
  
  body.innerHTML = activeCart.map(item => `
    <div class="cart-item">
      <img src="${item.image}" alt="${item.name}" class="cart-item-img">
      <div class="cart-item-info">
        <div class="cart-item-name text-dark">${item.name}</div>
        <div class="cart-item-price">Rs. ${item.price}</div>
        <div class="d-flex align-items-center justify-content-between mt-2">
          <div class="btn-group btn-group-sm">
            <button class="btn btn-light border px-2 py-0" onclick="adjustCartQty('${item.id}', -1)">-</button>
            <span class="btn btn-light disabled border px-3 py-0 text-dark">${item.quantity}</span>
            <button class="btn btn-light border px-2 py-0" onclick="adjustCartQty('${item.id}', 1)">+</button>
          </div>
          <button class="btn btn-link text-danger text-decoration-none small p-0" onclick="adjustCartQty('${item.id}', -99)"><i class="fas fa-trash-alt"></i></button>
        </div>
      </div>
    </div>
  `).join("");
  
  const subtotal = activeCart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  footer.innerHTML = `
    <div class="mb-3">
      <label for="order-hostel" class="form-label small fw-semibold text-muted mb-1">Hostel Delivery Gate Address</label>
      <input type="text" class="form-control form-control-sm" id="order-hostel" placeholder="e.g. Block B, Oluvil Girls Hostel" required value="Room 104, Block B, Oluvil Girls Hostel">
    </div>
    <div class="d-flex justify-content-between align-items-center mb-3">
      <span class="fw-semibold text-muted">Subtotal:</span>
      <span class="h5 fw-bold text-dark mb-0">Rs. ${subtotal}</span>
    </div>
    <button class="btn btn-primary w-100 rounded-pill py-2 fw-semibold" onclick="submitFoodOrder()">Place Hostel Order</button>
  `;
}

function adjustCartQty(itemId, delta) {
  const itemIdx = activeCart.findIndex(i => i.id === itemId);
  if (itemIdx === -1) return;
  
  activeCart[itemIdx].quantity += delta;
  
  if (activeCart[itemIdx].quantity <= 0) {
    activeCart.splice(itemIdx, 1);
  }
  
  updateCartCount();
  renderCartDrawer();
}

function submitFoodOrder() {
  const hostel = document.getElementById("order-hostel").value;
  if (!hostel) {
    alert("Please specify your hostel building and room number for delivery.");
    return;
  }
  
  const student = db.getCurrentUser();
  const subtotal = activeCart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  db.addOrder({
    studentId: student.id,
    studentName: student.name,
    hostelAddress: hostel,
    restaurantId: activeCart[0].restaurantId,
    restaurantName: activeCart[0].restaurantName,
    items: [...activeCart],
    total: subtotal
  });
  
  activeCart = [];
  updateCartCount();
  closeCart();
  
  alert("Food order submitted successfully! You can track the progress on your Student Dashboard.");
  window.location.hash = "#dashboard";
  renderDashboardView(document.getElementById("content-body"), student);
}

function markOrderCollected(orderId) {
  db.updateOrderStatus(orderId, "COLLECTED");
  alert("Thank you! Order has been collected.");
  renderDashboardView(document.getElementById("content-body"), db.getCurrentUser());
}

// 6. Vendor orders flow
function updateVendorOrderStatus(orderId, status) {
  db.updateOrderStatus(orderId, status);
  renderVendorOrdersView(document.getElementById("content-body"), db.getCurrentUser());
}

function deleteMenuItem(itemId) {
  if (confirm("Are you sure you want to delete this menu item?")) {
    db.deleteMenuItem(itemId);
    renderVendorMenuView(document.getElementById("content-body"), db.getCurrentUser());
  }
}

// 7. Student ID Verification trigger (Mocks uploading to Azure Blob Storage)
function triggerProfileIdUpload() {
  const user = db.getCurrentUser();
  
  // Prompt user to select/confirm file upload
  const fileUrl = prompt("Enter the URL of your Student ID Card photo to mock Azure Blob Storage upload:\n(Default holds a valid student card mockup)", "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&q=80&w=600");
  
  if (fileUrl) {
    db.updateUser({
      id: user.id,
      studentIdCard: fileUrl,
      studentIdStatus: "PENDING"
    });
    
    // Add Notification
    db.addNotification({
      userId: user.id,
      message: "Student ID Card uploaded to Azure Blob Storage. Welfare Office has been notified for verification.",
      type: "id_verification"
    });
    
    alert("Student ID uploaded to Azure Blob Storage successfully! Current status: PENDING VERIFICATION.");
    renderDashboardView(document.getElementById("content-body"), db.getCurrentUser());
  }
}

function verifyStudentId(userId, newStatus) {
  const users = db.getUsers();
  const u = users.find(x => x.id === userId);
  if (u) {
    u.studentIdStatus = newStatus;
    db.updateUser(u);
    
    // Add Notification
    db.addNotification({
      userId: userId,
      message: `Your Student ID Card verification status has been updated to: ${newStatus}.`,
      type: "id_verification"
    });
    
    renderAdminUsersView(document.getElementById("content-body"), db.getCurrentUser());
  }
}

// Delete Event (Admin)
function deleteEvent(id) {
  if (confirm("Are you sure you want to delete this event?")) {
    if (window.SEUSL_CONNECT_CONFIG && window.SEUSL_CONNECT_CONFIG.useApiMode) {
      fetch(`${window.SEUSL_CONNECT_CONFIG.apiBaseUrl}/events/${id}`, {
        method: 'DELETE'
      })
      .then(res => {
        if (!res.ok) throw new Error("Failed to delete event");
        db.deleteEvent(id);
        renderAdminEventsView(document.getElementById("content-body"), db.getCurrentUser());
      })
      .catch(err => {
        alert("Error deleting event: " + err.message);
      });
    } else {
      db.deleteEvent(id);
      renderAdminEventsView(document.getElementById("content-body"), db.getCurrentUser());
    }
  }
}

// 8. Event RSVPs
function rsvpEvent(eventId) {
  const user = db.getCurrentUser();
  if (window.SEUSL_CONNECT_CONFIG && window.SEUSL_CONNECT_CONFIG.useApiMode) {
    fetch(`${window.SEUSL_CONNECT_CONFIG.apiBaseUrl}/events/${eventId}/rsvp?studentId=${user.id}`, {
      method: 'POST'
    })
    .then(res => {
      if (!res.ok) throw new Error("Failed to RSVP");
      return res.json();
    })
    .then(updatedEvent => {
      const events = db.getEvents();
      const idx = events.findIndex(e => e.id === eventId);
      if (idx !== -1) {
        events[idx] = updatedEvent;
        localStorage.setItem("seusl_events", JSON.stringify(events));
      }
      filterEvents(document.querySelector(".event-filter-btn.active") ? (document.querySelector(".event-filter-btn.active").innerText.includes("Registered") ? 'my' : 'all') : 'all');
      
      // Update notifications
      apiSync.fetchNotifications(user.id).then(() => {
        renderHeaderWidgets();
      });
    })
    .catch(err => {
      alert("Error RSVPing: " + err.message);
    });
  } else {
    db.rsvpEvent(eventId, user.id);
    filterEvents(document.querySelector(".event-filter-btn.active") ? (document.querySelector(".event-filter-btn.active").innerText.includes("Registered") ? 'my' : 'all') : 'all');
  }
}

function cancelRsvp(eventId) {
  const user = db.getCurrentUser();
  if (confirm("Cancel your registration for this event?")) {
    if (window.SEUSL_CONNECT_CONFIG && window.SEUSL_CONNECT_CONFIG.useApiMode) {
      fetch(`${window.SEUSL_CONNECT_CONFIG.apiBaseUrl}/events/${eventId}/rsvp/cancel?studentId=${user.id}`, {
        method: 'POST'
      })
      .then(res => {
        if (!res.ok) throw new Error("Failed to cancel RSVP");
        return res.json();
      })
      .then(updatedEvent => {
        const events = db.getEvents();
        const idx = events.findIndex(e => e.id === eventId);
        if (idx !== -1) {
          events[idx] = updatedEvent;
          localStorage.setItem("seusl_events", JSON.stringify(events));
        }
        filterEvents(document.querySelector(".event-filter-btn.active") ? (document.querySelector(".event-filter-btn.active").innerText.includes("Registered") ? 'my' : 'all') : 'all');
      })
      .catch(err => {
        alert("Error canceling RSVP: " + err.message);
      });
    } else {
      db.cancelRsvpEvent(eventId, user.id);
      filterEvents(document.querySelector(".event-filter-btn.active") ? (document.querySelector(".event-filter-btn.active").innerText.includes("Registered") ? 'my' : 'all') : 'all');
    }
  }
}

// 9. QR PASS MODAL RENDERING
// Generates a dynamic SVG QR code representation containing reference information
function generateQRPassSVG(payload) {
  // Return a beautiful vector mockup of a QR code
  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="w-100 h-100">
      <rect width="100" height="100" fill="none"/>
      <!-- Quiet zone border -->
      <rect x="4" y="4" width="92" height="92" fill="none" stroke="#e2e8f0" stroke-width="2" rx="4"/>
      
      <!-- Top Left Finder Pattern -->
      <rect x="10" y="10" width="28" height="28" fill="#1e40af" rx="2"/>
      <rect x="14" y="14" width="20" height="20" fill="#ffffff" rx="1"/>
      <rect x="18" y="18" width="12" height="12" fill="#1e40af" rx="1"/>
      
      <!-- Top Right Finder Pattern -->
      <rect x="62" y="10" width="28" height="28" fill="#1e40af" rx="2"/>
      <rect x="66" y="14" width="20" height="20" fill="#ffffff" rx="1"/>
      <rect x="70" y="18" width="12" height="12" fill="#1e40af" rx="1"/>
      
      <!-- Bottom Left Finder Pattern -->
      <rect x="10" y="62" width="28" height="28" fill="#1e40af" rx="2"/>
      <rect x="14" y="66" width="20" height="20" fill="#ffffff" rx="1"/>
      <rect x="18" y="70" width="12" height="12" fill="#1e40af" rx="1"/>
      
      <!-- Alignment Pattern / Center Logo representation -->
      <rect x="44" y="44" width="12" height="12" fill="#0f172a" rx="1"/>
      
      <!-- Generated pixel grid simulation -->
      <rect x="44" y="10" width="4" height="8" fill="#0f172a"/>
      <rect x="52" y="14" width="4" height="4" fill="#0f172a"/>
      <rect x="48" y="24" width="8" height="4" fill="#0f172a"/>
      
      <rect x="10" y="44" width="8" height="4" fill="#0f172a"/>
      <rect x="22" y="48" width="4" height="8" fill="#0f172a"/>
      <rect x="30" y="44" width="8" height="4" fill="#0f172a"/>
      
      <rect x="62" y="44" width="8" height="4" fill="#0f172a"/>
      <rect x="74" y="48" width="4" height="8" fill="#0f172a"/>
      <rect x="82" y="44" width="8" height="4" fill="#0f172a"/>
      
      <rect x="44" y="62" width="4" height="8" fill="#0f172a"/>
      <rect x="52" y="66" width="4" height="4" fill="#0f172a"/>
      <rect x="48" y="76" width="8" height="4" fill="#0f172a"/>
      
      <rect x="62" y="74" width="12" height="4" fill="#0f172a"/>
      <rect x="82" y="62" width="8" height="8" fill="#0f172a"/>
      <rect x="74" y="82" width="16" height="8" fill="#0f172a"/>
    </svg>
  `;
}

function showBookingPassModal(bookingId) {
  const b = db.getBookings().find(x => x.id === bookingId);
  if (!b) return;
  
  // Create modular modal on the fly
  let modalEl = document.getElementById("qrPassModal");
  if (modalEl) modalEl.remove();
  
  const modalHtml = `
    <div class="modal fade" id="qrPassModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered" style="max-width: 420px;">
        <div class="modal-content border-0 bg-transparent">
          <div class="ticket-pass">
            <div class="ticket-header">
              <h5 class="mb-0 text-white-50 small text-uppercase fw-bold">SEUSL CONNECT VENUE PASS</h5>
              <h4 class="text-white mt-1 fw-bold">${b.venue}</h4>
              <small class="badge bg-light text-dark mt-1">${b.campus} Campus</small>
            </div>
            <div class="ticket-body text-center">
              <div class="ticket-qr">
                <div class="qr-code-placeholder mb-2">
                  ${generateQRPassSVG(b.qrCode)}
                </div>
                <div class="text-muted small">Pass Code: <strong>${b.referenceId}</strong></div>
                <div class="mt-1"><span class="badge ${getBookingBadgeClass(b.status)}">${getBookingStatusLabel(b.status)}</span></div>
              </div>
              
              <div class="ticket-divider"></div>
              
              <div class="row text-start ticket-meta">
                <div class="col-6">
                  <div class="ticket-meta-label">REQUESTER</div>
                  <div class="ticket-meta-value">${b.studentName}</div>
                </div>
                <div class="col-6">
                  <div class="ticket-meta-label">DATE</div>
                  <div class="ticket-meta-value">${formatDateString(b.date)}</div>
                </div>
                <div class="col-6">
                  <div class="ticket-meta-label">TIME SLOT</div>
                  <div class="ticket-meta-value text-truncate" title="${b.timeSlot}">${b.timeSlot}</div>
                </div>
                <div class="col-6">
                  <div class="ticket-meta-label">PARTICIPANTS</div>
                  <div class="ticket-meta-value">${b.expectedParticipants} Guests</div>
                </div>
              </div>
              
              ${b.status === 'APPROVED' ? `
                <div class="alert alert-success border-0 py-2 text-center small mb-3">
                  <i class="fas fa-check-circle me-1"></i> Scan at the facility gate to open doors.
                </div>
              ` : `
                <div class="alert alert-warning border-0 py-2 text-center small mb-3">
                  <i class="fas fa-clock me-1"></i> Pending active approval sequence.
                </div>
              `}
              
              <div class="d-flex gap-2">
                <button class="btn btn-primary btn-sm w-100 rounded-pill" onclick="window.print()"><i class="fas fa-download me-1"></i> Save Pass</button>
                <button class="btn btn-light btn-sm w-100 rounded-pill border" data-bs-dismiss="modal">Close</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML("beforeend", modalHtml);
  const modal = new bootstrap.Modal(document.getElementById("qrPassModal"));
  modal.show();
}

function showEventPassModal(eventId) {
  const e = db.getEvents().find(x => x.id === eventId);
  const user = db.getCurrentUser();
  if (!e || !user) return;
  
  let modalEl = document.getElementById("qrPassModal");
  if (modalEl) modalEl.remove();
  
  const modalHtml = `
    <div class="modal fade" id="qrPassModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered" style="max-width: 420px;">
        <div class="modal-content border-0 bg-transparent">
          <div class="ticket-pass">
            <div class="ticket-header" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%)">
              <h5 class="mb-0 text-white-50 small text-uppercase fw-bold">SEUSL CAMPUS EVENT PASS</h5>
              <h4 class="text-white mt-1 fw-bold text-truncate" title="${e.title}">${e.title}</h4>
              <small class="badge bg-light text-dark mt-1">${e.campus} Campus</small>
            </div>
            <div class="ticket-body text-center">
              <div class="ticket-qr">
                <div class="qr-code-placeholder mb-2">
                  ${generateQRPassSVG(e.qrCode)}
                </div>
                <div class="text-muted small">Ticket Reference: <strong>${e.referenceId}</strong></div>
                <div class="mt-1"><span class="badge bg-success">RSVP CONFIRMED</span></div>
              </div>
              
              <div class="ticket-divider"></div>
              
              <div class="row text-start ticket-meta">
                <div class="col-6">
                  <div class="ticket-meta-label">ATTENDEE</div>
                  <div class="ticket-meta-value">${user.name}</div>
                </div>
                <div class="col-6">
                  <div class="ticket-meta-label">DATE</div>
                  <div class="ticket-meta-value">${formatDateString(e.date)}</div>
                </div>
                <div class="col-6">
                  <div class="ticket-meta-label">TIME</div>
                  <div class="ticket-meta-value text-truncate" title="${e.timeSlot}">${e.timeSlot}</div>
                </div>
                <div class="col-6">
                  <div class="ticket-meta-label">VENUE</div>
                  <div class="ticket-meta-value">${e.venue}</div>
                </div>
              </div>
              
              <div class="alert alert-success border-0 py-2 text-center small mb-3">
                <i class="fas fa-check-circle me-1"></i> Scan ticket at registration desk upon arrival.
              </div>
              
              <div class="d-flex gap-2">
                <button class="btn btn-success btn-sm w-100 rounded-pill" onclick="window.print()"><i class="fas fa-download me-1"></i> Save Pass</button>
                <button class="btn btn-light btn-sm w-100 rounded-pill border" data-bs-dismiss="modal">Close</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML("beforeend", modalHtml);
  const modal = new bootstrap.Modal(document.getElementById("qrPassModal"));
  modal.show();
}

function openEventDetailsModal(eventId) {
  const e = db.getEvents().find(x => x.id === eventId);
  if (!e) return;
  
  let modalEl = document.getElementById("eventDetailsModal");
  if (modalEl) modalEl.remove();
  
  const user = db.getCurrentUser();
  const isRsvped = e.rsvps.includes(user.id);
  
  const modalHtml = `
    <div class="modal fade" id="eventDetailsModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content rounded-4 border-0 shadow overflow-hidden">
          <img src="${e.banner}" alt="${e.title}" class="w-100" style="height: 200px; object-fit: cover;">
          <div class="modal-body p-4">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="badge bg-primary">${e.campus} Campus</span>
              <span class="text-muted small"><i class="fas fa-users"></i> Max Capacity: ${e.capacity}</span>
            </div>
            <h4 class="fw-bold mb-3 text-dark">${e.title}</h4>
            <p class="text-muted">${e.description}</p>
            
            <div class="row bg-light rounded-3 p-3 m-0 mb-4">
              <div class="col-6 mb-2">
                <small class="text-muted d-block">Scheduled Date</small>
                <strong class="text-dark small"><i class="far fa-calendar text-primary me-1"></i> ${formatDateString(e.date)}</strong>
              </div>
              <div class="col-6 mb-2">
                <small class="text-muted d-block">Time duration</small>
                <strong class="text-dark small"><i class="far fa-clock text-primary me-1"></i> ${e.timeSlot}</strong>
              </div>
              <div class="col-6">
                <small class="text-muted d-block">Venue Space</small>
                <strong class="text-dark small"><i class="fas fa-map-marker-alt text-primary me-1"></i> ${e.venue}</strong>
              </div>
              <div class="col-6">
                <small class="text-muted d-block">Organizer</small>
                <strong class="text-dark small"><i class="fas fa-shield-alt text-primary me-1"></i> ${e.organizer}</strong>
              </div>
            </div>
            
            <div class="d-flex gap-2">
              <button class="btn btn-light rounded-pill px-4 flex-grow-1" data-bs-dismiss="modal">Close</button>
              ${isRsvped ? `
                <button class="btn btn-success rounded-pill px-4 flex-grow-1" onclick="showEventPassModal('${e.id}')" data-bs-dismiss="modal"><i class="fas fa-qrcode me-1"></i> View Pass</button>
              ` : `
                <button class="btn btn-primary rounded-pill px-4 flex-grow-1" onclick="rsvpEvent('${e.id}')" data-bs-dismiss="modal">RSVP Now</button>
              `}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML("beforeend", modalHtml);
  const modal = new bootstrap.Modal(document.getElementById("eventDetailsModal"));
  modal.show();
}

function openApprovalModal(bookingId) {
  const b = db.getBookings().find(x => x.id === bookingId);
  if (!b) return;
  
  let modalEl = document.getElementById("approvalModal");
  if (modalEl) modalEl.remove();
  
  const user = db.getCurrentUser();
  const currentActionLabel = user.role === "welfare" ? "Recommend Booking" : "Give Final Approval";
  
  const modalHtml = `
    <div class="modal fade" id="approvalModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content rounded-4 border-0 shadow">
          <div class="modal-header border-0 pb-0">
            <h5 class="modal-title fw-bold">Review Facility Booking</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <table class="table table-sm table-borderless small mb-4">
              <tbody>
                <tr><td class="text-muted w-25">Requester:</td><td class="fw-semibold text-dark">${b.studentName}</td></tr>
                <tr><td class="text-muted">Venue Space:</td><td class="fw-semibold text-dark">${b.venue} (${b.campus} Campus)</td></tr>
                <tr><td class="text-muted">Date & Time:</td><td class="fw-semibold text-dark">${formatDateString(b.date)} | ${b.timeSlot}</td></tr>
                <tr><td class="text-muted">Participants:</td><td class="fw-semibold text-dark">${b.expectedParticipants} expected</td></tr>
                <tr><td class="text-muted">Purpose:</td><td class="fw-semibold text-dark">${b.purpose}</td></tr>
              </tbody>
            </table>
            
            <div class="mb-3">
              <label for="approval-comment" class="form-label small fw-semibold text-muted">Approval/Rejection Comments</label>
              <textarea class="form-control" id="approval-comment" rows="3" placeholder="Enter comments here..."></textarea>
            </div>
          </div>
          <div class="modal-footer border-0 pt-0">
            <button class="btn btn-danger rounded-pill px-4 me-auto" onclick="submitOfficerReview('${b.id}', 'REJECTED')">Reject Request</button>
            <button class="btn btn-light rounded-pill px-3" data-bs-dismiss="modal">Cancel</button>
            <button class="btn btn-success rounded-pill px-4" onclick="submitOfficerReview('${b.id}', 'APPROVED')">${currentActionLabel}</button>
          </div>
        </div>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML("beforeend", modalHtml);
  const modal = new bootstrap.Modal(document.getElementById("approvalModal"));
  modal.show();
}

function submitOfficerReview(bookingId, action) {
  const user = db.getCurrentUser();
  const comment = document.getElementById("approval-comment").value;
  
  let newStatus = "";
  let updates = {};
  
  if (user.role === "welfare") {
    if (action === "APPROVED") {
      newStatus = "PENDING_REGISTRAR";
    } else {
      newStatus = "REJECTED";
    }
    updates = { status: newStatus, welfareComment: comment };
  } else if (user.role === "registrar") {
    if (action === "APPROVED") {
      newStatus = "APPROVED";
    } else {
      newStatus = "REJECTED";
    }
    updates = { status: newStatus, registrarComment: comment };
  }
  
  if (window.SEUSL_CONNECT_CONFIG && window.SEUSL_CONNECT_CONFIG.useApiMode) {
    const isApprove = action === "APPROVED";
    const endpointRole = user.role === "welfare" ? "welfare" : "registrar";
    const url = `${window.SEUSL_CONNECT_CONFIG.apiBaseUrl}/bookings/${bookingId}/${endpointRole}-review?approve=${isApprove}&comment=${encodeURIComponent(comment)}`;
    
    fetch(url, { method: "POST" })
      .then(res => {
        if (!res.ok) throw new Error("Failed to submit review to backend.");
        return res.json();
      })
      .then(updatedBooking => {
        // Cache the updated booking locally
        const bookings = db.getBookings();
        const idx = bookings.findIndex(b => b.id === bookingId);
        if (idx !== -1) {
          bookings[idx] = updatedBooking;
          localStorage.setItem("seusl_bookings", JSON.stringify(bookings));
        }
        
        // Close modal
        const modalEl = document.getElementById("approvalModal");
        const modal = bootstrap.Modal.getInstance(modalEl);
        modal.hide();
        
        // Re-notify student
        db.addNotification({
          userId: updatedBooking.studentId,
          message: `Your booking for '${updatedBooking.venue}' has been updated to: ${getBookingStatusLabel(newStatus)} by the ${user.role === 'welfare' ? 'Welfare Officer' : 'Registrar'}.`,
          type: action === "APPROVED" ? "booking_approved" : "booking_rejected"
        });
        
        // Refresh page
        renderOfficerDashboard(document.getElementById("content-body"), user);
      })
      .catch(err => {
        alert(err.message);
      });
  } else {
    const b = db.updateBooking(bookingId, updates);
    
    // Close modal
    const modalEl = document.getElementById("approvalModal");
    const modal = bootstrap.Modal.getInstance(modalEl);
    modal.hide();
    
    // Re-notify student
    db.addNotification({
      userId: b.studentId,
      message: `Your booking for '${b.venue}' has been updated to: ${getBookingStatusLabel(newStatus)} by the ${user.role === 'welfare' ? 'Welfare Officer' : 'Registrar'}.`,
      type: action === "APPROVED" ? "booking_approved" : "booking_rejected"
    });
    
    // Refresh page
    renderOfficerDashboard(document.getElementById("content-body"), user);
  }
}

// 10. Background simulation for food delivery flow
// Periodically updates placed food orders so the student gets alerts automatically
function startBackgroundSimulation() {
  setInterval(() => {
    const orders = db.getOrders();
    const activeStudentOrder = orders.find(o => o.studentId === "usr_student" && o.status !== "COLLECTED");
    
    if (activeStudentOrder) {
      const statuses = ["PLACED", "PREPARING", "OUT_FOR_DELIVERY", "ARRIVED_AT_GATE"];
      const currentIdx = statuses.indexOf(activeStudentOrder.status);
      
      // Gradually transition statuses automatically for demonstration
      if (currentIdx !== -1 && currentIdx < statuses.length - 1) {
        const nextStatus = statuses[currentIdx + 1];
        db.updateOrderStatus(activeStudentOrder.id, nextStatus);
        
        // If student is on dashboard, re-render to update the stepper
        const currentHash = window.location.hash;
        const currentUser = db.getCurrentUser();
        
        if (currentHash === "#dashboard" && currentUser && currentUser.role === "student") {
          renderDashboardView(document.getElementById("content-body"), currentUser);
        }
        
        // Re-render header to update notifications list
        renderHeaderWidgets();
      }
    }
  }, 45000); // Transitions status every 45s
}

// 11. Role Switcher demo controls render
function renderDemoControls() {
  let panel = document.getElementById("demo-controls-panel");
  if (panel) return;
  
  const html = `
    <div class="demo-control-panel" id="demo-controls-panel">
      <button class="demo-btn" onclick="toggleDemoPanel()" title="Quick Switch Role Workspace"><i class="fas fa-users-cog"></i></button>
      <div class="demo-panel-card card" id="demo-panel-card">
        <h6 class="fw-bold text-dark border-bottom pb-2 mb-3"><i class="fas fa-user-shield text-primary"></i> Demo Role Switcher</h6>
        <button class="role-select-btn" id="role-btn-student" onclick="switchRole('usr_student')">Student View <small class="text-muted">(Nuha)</small></button>
        <button class="role-select-btn" id="role-btn-welfare" onclick="switchRole('usr_welfare')">Welfare Officer</button>
        <button class="role-select-btn" id="role-btn-registrar" onclick="switchRole('usr_registrar')">Registrar Workspace</button>
        <button class="role-select-btn" id="role-btn-vendor" onclick="switchRole('usr_vendor')">Food Vendor</button>
        <button class="role-select-btn" id="role-btn-admin" onclick="switchRole('usr_admin')">System Administrator</button>
        
        <!-- API Mode Switcher Toggle -->
        <div class="border-top pt-2.5 mt-2">
          <div class="d-flex justify-content-between align-items-center">
            <span class="small fw-semibold text-dark"><i class="fas fa-network-wired text-primary me-1"></i> Spring Boot API</span>
            <div class="form-check form-switch m-0">
              <input class="form-check-input" type="checkbox" role="switch" id="demo-api-toggle" onchange="toggleApiMode(this.checked)">
            </div>
          </div>
          <small class="text-muted d-block mt-1" style="font-size: 0.7rem;" id="api-mode-status-text">Simulating via LocalStorage</small>
        </div>
        
        <div class="mt-2 text-center text-muted" style="font-size: 0.75rem;">Simulates role logins without credentials.</div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML("beforeend", html);
  updateActiveDemoRoleButton();
}

function toggleDemoPanel() {
  const panel = document.getElementById("demo-panel-card");
  if (panel.style.display === "block") {
    panel.style.display = "none";
  } else {
    panel.style.display = "block";
    updateActiveDemoRoleButton();
    // Load config value into toggle button
    const apiToggle = document.getElementById("demo-api-toggle");
    if (apiToggle && window.SEUSL_CONNECT_CONFIG) {
      apiToggle.checked = window.SEUSL_CONNECT_CONFIG.useApiMode;
      const txt = document.getElementById("api-mode-status-text");
      if (txt) {
        txt.innerText = window.SEUSL_CONNECT_CONFIG.useApiMode ? "Connecting to Spring Boot REST API" : "Simulating via LocalStorage";
        txt.className = window.SEUSL_CONNECT_CONFIG.useApiMode ? "text-success fw-medium d-block mt-1" : "text-muted d-block mt-1";
      }
    }
  }
}

// Switches toggle and triggers background sync with backend if enabled
function toggleApiMode(enabled) {
  if (window.SEUSL_CONNECT_CONFIG) {
    window.SEUSL_CONNECT_CONFIG.useApiMode = enabled;
    const txt = document.getElementById("api-mode-status-text");
    if (txt) {
      txt.innerText = enabled ? "Connecting to Spring Boot REST API" : "Simulating via LocalStorage";
      txt.className = enabled ? "text-success fw-medium d-block mt-1" : "text-muted d-block mt-1";
    }
    if (enabled) {
      alert("SEUSL Connect is now operating in Production API Mode. Synchronizing views with Spring Boot backend endpoints...");
      refreshActiveViewData();
    } else {
      alert("SEUSL Connect is now operating in Local Simulation Mode. Changes are stored locally in the browser.");
    }
  }
}

// Silent UI Refresher that polls local cache state after API sync
function refreshActiveViewData() {
  const currentUser = db.getCurrentUser();
  if (!currentUser) return;
  
  const contentBody = document.getElementById("content-body");
  if (!contentBody) return;
  
  // Sync background collections if API is on
  if (window.SEUSL_CONNECT_CONFIG && window.SEUSL_CONNECT_CONFIG.useApiMode && typeof apiSync !== "undefined") {
    Promise.all([
      apiSync.fetchBookings(currentUser.id, currentUser.role),
      apiSync.fetchEvents(),
      apiSync.fetchOrders(currentUser.id, currentUser.role, currentUser.restaurantId),
      apiSync.fetchNotifications(currentUser.id)
    ]).then(() => {
      // Re-trigger view template renderers after sync resolves
      triggerRenderer();
    });
  } else {
    triggerRenderer();
  }
  
  function triggerRenderer() {
    if (currentView === "dashboard") {
      renderDashboardView(contentBody, currentUser);
    } else if (currentView === "bookings") {
      renderBookingsView(contentBody, currentUser);
    } else if (currentView === "events") {
      filterEvents(document.querySelector(".event-filter-btn.active") ? (document.querySelector(".event-filter-btn.active").innerText.includes("Registered") ? 'my' : 'all') : 'all');
    } else if (currentView === "vendor-orders") {
      renderVendorOrdersView(contentBody, currentUser);
    } else if (currentView === "admin-bookings") {
      renderAdminBookingsView(contentBody, currentUser);
    }
  }
}

window.toggleApiMode = toggleApiMode;
window.refreshActiveViewData = refreshActiveViewData;

function updateActiveDemoRoleButton() {
  const curr = db.getCurrentUser();
  if (!curr) return;
  
  const btns = document.querySelectorAll(".role-select-btn");
  btns.forEach(btn => btn.classList.remove("active"));
  
  const activeBtn = document.getElementById(`role-btn-${curr.role}`);
  if (activeBtn) activeBtn.classList.add("active");
}

function switchRole(userId) {
  const users = db.getUsers();
  const matched = users.find(u => u.id === userId);
  if (matched) {
    db.setCurrentUser(matched);
    updateActiveDemoRoleButton();
    restoreShellLayout();
    renderSidebar();
    
    // Close panel
    document.getElementById("demo-panel-card").style.display = "none";
    
    // Reset path
    window.location.hash = "#dashboard";
    handleRouting();
    
    alert(`Switched workspace to: ${matched.name} (${matched.role.toUpperCase()})`);
  }
}

// 12. Helper Date formatting functions
function formatDateString(dateStr) {
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  return new Date(dateStr).toLocaleDateString(undefined, options);
}

function formatTimeAgo(timestamp) {
  const diff = Date.now() - new Date(timestamp).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return formatDateString(timestamp);
}

// Global functions exposed to window for click events
window.toggleDemoPanel = toggleDemoPanel;
window.switchRole = switchRole;
window.addToCart = addToCart;
window.adjustCartQty = adjustCartQty;
window.submitFoodOrder = submitFoodOrder;
window.markOrderCollected = markOrderCollected;
window.updateCartCount = updateCartCount;
window.toggleCartDrawer = toggleCartDrawer;
window.viewRestaurantDetails = viewRestaurantDetails;
window.updateVendorOrderStatus = updateVendorOrderStatus;
window.deleteMenuItem = deleteMenuItem;
window.showBookingPassModal = showBookingPassModal;
window.showEventPassModal = showEventPassModal;
window.openEventDetailsModal = openEventDetailsModal;
window.rsvpEvent = rsvpEvent;
window.cancelRsvp = cancelRsvp;
window.openApprovalModal = openApprovalModal;
window.submitOfficerReview = submitOfficerReview;
window.triggerProfileIdUpload = triggerProfileIdUpload;
window.verifyStudentId = verifyStudentId;
window.deleteEvent = deleteEvent;
window.filterEvents = filterEvents;
window.markNotificationsAsRead = markNotificationsAsRead;
