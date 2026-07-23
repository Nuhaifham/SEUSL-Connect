// SEUSL Connect - Platform Configuration
const SEUSL_CONNECT_CONFIG = {
  useApiMode: true, // Toggle: true = Connect to Spring Boot backend API; false = local simulation
  apiBaseUrl: "http://localhost:8080/api"
};
window.SEUSL_CONNECT_CONFIG = SEUSL_CONNECT_CONFIG;

// Background API synchronizer to keep LocalStorage in sync when API Mode is active
const apiSync = {
  async fetchBookings(userId, role) {
    if (!SEUSL_CONNECT_CONFIG.useApiMode) return;
    try {
      let url = `${SEUSL_CONNECT_CONFIG.apiBaseUrl}/bookings/student/${userId}`;
      if (role === 'welfare' || role === 'registrar') {
        url = `${SEUSL_CONNECT_CONFIG.apiBaseUrl}/bookings/pending/${role}`;
      }
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem("seusl_bookings", JSON.stringify(data));
      }
    } catch (e) {
      console.warn("Spring Boot sync connection failed. Fallback to LocalStorage cache.", e);
    }
  },
  
  async fetchEvents() {
    if (!SEUSL_CONNECT_CONFIG.useApiMode) return;
    try {
      const res = await fetch(`${SEUSL_CONNECT_CONFIG.apiBaseUrl}/events`);
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem("seusl_events", JSON.stringify(data));
      }
    } catch (e) {
      console.warn("Spring Boot sync connection failed. Fallback to LocalStorage cache.", e);
    }
  },

  async fetchOrders(userId, role, restId) {
    if (!SEUSL_CONNECT_CONFIG.useApiMode) return;
    try {
      let url = `${SEUSL_CONNECT_CONFIG.apiBaseUrl}/orders/student/${userId}`;
      if (role === 'vendor') {
        url = `${SEUSL_CONNECT_CONFIG.apiBaseUrl}/orders/vendor/${restId}`;
      }
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem("seusl_orders", JSON.stringify(data));
      }
    } catch (e) {
      console.warn("Spring Boot sync connection failed. Fallback to LocalStorage cache.", e);
    }
  },

  async fetchNotifications(userId) {
    if (!SEUSL_CONNECT_CONFIG.useApiMode) return;
    try {
      const res = await fetch(`${SEUSL_CONNECT_CONFIG.apiBaseUrl}/notifications/user/${userId}`);
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem("seusl_notifications", JSON.stringify(data));
      }
    } catch (e) {
      console.warn("Spring Boot sync connection failed. Fallback to LocalStorage cache.", e);
    }
  }
};
window.apiSync = apiSync;

// SEUSL Connect - Mock Database & LocalStorage State Manager

const DEFAULT_USERS = [
  {
    id: "usr_student",
    email: "student@seusl.ac.lk",
    password: "password123",
    name: "Nuha Mohamed",
    registrationNumber: "SEU/IS/2021/045",
    faculty: "Faculty of Applied Sciences",
    department: "Department of Physical Sciences",
    phone: "+94 77 123 4567",
    profilePic: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
    role: "student",
    studentIdCard: "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&q=80&w=600",
    studentIdStatus: "VERIFIED" // VERIFIED, PENDING, REJECTED, NOT_UPLOADED
  },
  {
    id: "usr_welfare",
    email: "welfare@seusl.ac.lk",
    password: "password123",
    name: "Mr. A.M. Perera",
    faculty: "Welfare Division",
    department: "Student Accommodations & Facilities",
    phone: "+94 67 222 1122",
    profilePic: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200",
    role: "welfare"
  },
  {
    id: "usr_registrar",
    email: "registrar@seusl.ac.lk",
    password: "password123",
    name: "Dr. K.L. Rahuman",
    faculty: "Administration",
    department: "Office of the Registrar",
    phone: "+94 67 222 3344",
    profilePic: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200",
    role: "registrar"
  },
  {
    id: "usr_vendor",
    email: "vendor@seusl.ac.lk",
    password: "password123",
    name: "Mohamed Rizan",
    faculty: "Campus Services",
    department: "Lakeside Food Court",
    phone: "+94 77 987 6543",
    profilePic: "https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&q=80&w=200",
    role: "vendor",
    restaurantId: "rest_lakeside"
  },
  {
    id: "usr_admin",
    email: "admin@seusl.ac.lk",
    password: "password123",
    name: "System Administrator",
    faculty: "IT Center",
    department: "Network & Systems Division",
    phone: "+94 67 222 5566",
    profilePic: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=200",
    role: "admin"
  }
];

const DEFAULT_RESTAURANTS = [
  {
    id: "rest_lakeside",
    name: "Lakeside Food Court",
    rating: "4.7",
    categories: ["Sri Lankan", "Rice & Curry", "Short Eats"],
    image: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=500",
    ownerId: "usr_vendor"
  },
  {
    id: "rest_oluvil_cafe",
    name: "Oluvil Campus Cafe",
    rating: "4.3",
    categories: ["Fast Food", "Burgers", "Beverages"],
    image: "https://images.unsplash.com/photo-1498654896293-37aacf113fd9?auto=format&fit=crop&q=80&w=500",
    ownerId: null
  },
  {
    id: "rest_sammanthurai",
    name: "FAS Juice Bar & Snacks",
    rating: "4.5",
    categories: ["Juices", "Snacks", "Desserts"],
    image: "https://images.unsplash.com/photo-1543007630-9710e4a00a20?auto=format&fit=crop&q=80&w=500",
    ownerId: null
  }
];

const DEFAULT_MENU_ITEMS = [
  {
    id: "menu_1",
    restaurantId: "rest_lakeside",
    name: "Special Chicken Kothu Rotti",
    price: 650,
    description: "Shredded parotta flatbread stir-fried with eggs, vegetables, tender chicken slices, and local spices.",
    image: "https://images.unsplash.com/photo-1627308595229-7830a5c91f9f?auto=format&fit=crop&q=80&w=300",
    category: "Dinner"
  },
  {
    id: "menu_2",
    restaurantId: "rest_lakeside",
    name: "Sri Lankan Rice & Curry (Fish)",
    price: 450,
    description: "Steamed red/white rice served with traditional fish ambul thiyal, dhal, gotukola sambol, and papadum.",
    image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=300",
    category: "Lunch"
  },
  {
    id: "menu_3",
    restaurantId: "rest_lakeside",
    name: "Egg Hopper Set (3 Pcs)",
    price: 250,
    description: "Crispy-edged bowl-shaped rice flour pancakes, served with 1 egg hopper, 2 plain hoppers, and spicy lunu miris.",
    image: "https://images.unsplash.com/photo-1601050690597-df056fb4ce78?auto=format&fit=crop&q=80&w=300",
    category: "Breakfast"
  },
  {
    id: "menu_4",
    restaurantId: "rest_oluvil_cafe",
    name: "Classic Crispy Chicken Burger",
    price: 550,
    description: "Crispy fried chicken breast fillet topped with fresh lettuce, sliced tomatoes, and creamy mayonnaise on a toasted sesame bun.",
    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=300",
    category: "Fast Food"
  },
  {
    id: "menu_5",
    restaurantId: "rest_oluvil_cafe",
    name: "Loaded Cheese Fries",
    price: 380,
    description: "Golden French fries smothered in melted cheddar cheese sauce and garnished with green onions.",
    image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&q=80&w=300",
    category: "Snacks"
  },
  {
    id: "menu_6",
    restaurantId: "rest_sammanthurai",
    name: "Fresh Avocado Shake",
    price: 320,
    description: "Rich and creamy blended fresh avocado with condensed milk, honey, and ice cubes.",
    image: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&q=80&w=300",
    category: "Drinks"
  }
];

const DEFAULT_BOOKINGS = [
  {
    id: "bk_1",
    venue: "Main Auditorium",
    campus: "Oluvil",
    date: "2026-06-20",
    timeSlot: "09:00 AM - 04:00 PM",
    purpose: "IEEE Student Branch Annual General Meeting and Guest Lectures",
    expectedParticipants: 250,
    studentId: "usr_student",
    studentName: "Nuha Mohamed",
    status: "APPROVED",
    welfareComment: "Recommended. Venue is free on this date.",
    registrarComment: "Approved for IEEE student activities.",
    referenceId: "REF-BK-98213",
    qrCode: "SEUSL-CONNECT:BK:98213:APPROVED"
  },
  {
    id: "bk_2",
    venue: "Seminar Hall A",
    campus: "Oluvil",
    date: "2026-06-25",
    timeSlot: "01:00 PM - 03:00 PM",
    purpose: "AI & Machine Learning Workshop by Faculty of Technology",
    expectedParticipants: 80,
    studentId: "usr_student",
    studentName: "Nuha Mohamed",
    status: "PENDING_REGISTRAR",
    welfareComment: "Verified. Sound system setup is available.",
    registrarComment: "",
    referenceId: "REF-BK-54210",
    qrCode: "SEUSL-CONNECT:BK:54210:PENDING"
  },
  {
    id: "bk_3",
    venue: "Lecture Room 102",
    campus: "Sammanthurai",
    date: "2026-06-18",
    timeSlot: "10:00 AM - 12:00 PM",
    purpose: "Departmental Quiz Prep Session",
    expectedParticipants: 35,
    studentId: "usr_student",
    studentName: "Nuha Mohamed",
    status: "PENDING_WELFARE",
    welfareComment: "",
    registrarComment: "",
    referenceId: "REF-BK-33291",
    qrCode: "SEUSL-CONNECT:BK:33291:PENDING"
  }
];

const DEFAULT_EVENTS = [
  {
    id: "ev_1",
    title: "Annual Tech Symposium 2026",
    description: "Join the largest university technology gathering featuring guest speakers from top tech firms, student prototype presentations, and interactive gaming zones. Food and beverages will be provided.",
    banner: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80&w=800",
    campus: "Oluvil",
    date: "2026-06-28",
    timeSlot: "08:30 AM - 05:00 PM",
    venue: "Main Auditorium",
    organizer: "Computer Society of SEUSL",
    capacity: 300,
    rsvps: ["usr_student"],
    referenceId: "REF-EV-7721",
    qrCode: "SEUSL-CONNECT:EV:7721:REGISTERED"
  },
  {
    id: "ev_2",
    title: "Lankan Cultural Night 2026",
    description: "An evening celebrating the rich diversity of traditional Sri Lankan music, dance, and drama. Showcasing performances by all student unions and departments.",
    banner: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&q=80&w=800",
    campus: "Oluvil",
    date: "2026-07-05",
    timeSlot: "06:00 PM - 10:00 PM",
    venue: "Main Auditorium",
    organizer: "Cultural Club SEUSL",
    capacity: 500,
    rsvps: [],
    referenceId: "REF-EV-1029",
    qrCode: "SEUSL-CONNECT:EV:1029:PENDING"
  },
  {
    id: "ev_3",
    title: "Inter-Faculty Cricket Championship",
    description: "The grand finale of the annual cricket tournament. Faculty of Applied Sciences vs. Faculty of Engineering. Come cheer on your teams!",
    banner: "https://images.unsplash.com/photo-1531415080290-bc9b161a016b?auto=format&fit=crop&q=80&w=800",
    campus: "Sammanthurai",
    date: "2026-06-22",
    timeSlot: "09:00 AM - 05:00 PM",
    venue: "Playground",
    organizer: "Physical Education Unit",
    capacity: 1000,
    rsvps: ["usr_student"],
    referenceId: "REF-EV-8820",
    qrCode: "SEUSL-CONNECT:EV:8820:REGISTERED"
  }
];

const DEFAULT_ORDERS = [
  {
    id: "ord_1",
    studentId: "usr_student",
    studentName: "Nuha Mohamed",
    hostelAddress: "Room 104, Block B, Oluvil Girls Hostel",
    restaurantId: "rest_lakeside",
    restaurantName: "Lakeside Food Court",
    items: [
      { id: "menu_1", name: "Special Chicken Kothu Rotti", price: 650, quantity: 1 },
      { id: "menu_3", name: "Egg Hopper Set (3 Pcs)", price: 250, quantity: 2 }
    ],
    total: 1150,
    status: "ARRIVED_AT_GATE", // PLACED, PREPARING, OUT_FOR_DELIVERY, ARRIVED_AT_GATE, COLLECTED
    timestamp: "2026-06-14T14:20:00.000Z"
  }
];

const DEFAULT_NOTIFICATIONS = [
  {
    id: "nt_1",
    userId: "usr_student",
    message: "Your booking request for 'Main Auditorium' has been approved by the Welfare Officer and is now pending Registrar approval.",
    type: "booking_approved",
    timestamp: "2026-06-14T11:00:00.000Z",
    read: false
  },
  {
    id: "nt_2",
    userId: "usr_student",
    message: "Registration Confirmed! Your pass for 'Annual Tech Symposium 2026' is ready to download.",
    type: "event_rsvp",
    timestamp: "2026-06-14T12:15:00.000Z",
    read: true
  },
  {
    id: "nt_3",
    userId: "usr_student",
    message: "Your food order from Lakeside Food Court has arrived at the hostel gate! Please collect it.",
    type: "food_arrival",
    timestamp: "2026-06-14T15:05:00.000Z",
    read: false
  }
];

// Helper to seed localStorage
function initializeDatabase() {
  if (!localStorage.getItem("seusl_users")) {
    localStorage.setItem("seusl_users", JSON.stringify(DEFAULT_USERS));
  }
  if (!localStorage.getItem("seusl_restaurants")) {
    localStorage.setItem("seusl_restaurants", JSON.stringify(DEFAULT_RESTAURANTS));
  }
  if (!localStorage.getItem("seusl_menu_items")) {
    localStorage.setItem("seusl_menu_items", JSON.stringify(DEFAULT_MENU_ITEMS));
  }
  if (!localStorage.getItem("seusl_bookings")) {
    localStorage.setItem("seusl_bookings", JSON.stringify(DEFAULT_BOOKINGS));
  }
  if (!localStorage.getItem("seusl_events")) {
    localStorage.setItem("seusl_events", JSON.stringify(DEFAULT_EVENTS));
  }
  if (!localStorage.getItem("seusl_orders")) {
    localStorage.setItem("seusl_orders", JSON.stringify(DEFAULT_ORDERS));
  }
  if (!localStorage.getItem("seusl_notifications")) {
    localStorage.setItem("seusl_notifications", JSON.stringify(DEFAULT_NOTIFICATIONS));
  }
  
  // Set active user session if none exists
  if (!sessionStorage.getItem("seusl_current_user")) {
    sessionStorage.setItem("seusl_current_user", JSON.stringify(DEFAULT_USERS[0]));
  }
}

// Database Getters & Setters
const db = {
  // Get active session
  getCurrentUser() {
    return JSON.parse(sessionStorage.getItem("seusl_current_user"));
  },
  
  setCurrentUser(user) {
    sessionStorage.setItem("seusl_current_user", JSON.stringify(user));
    // Also update in users collection
    const users = this.getUsers();
    const idx = users.findIndex(u => u.id === user.id);
    if (idx !== -1) {
      users[idx] = user;
      localStorage.setItem("seusl_users", JSON.stringify(users));
    }
  },

  getUsers() {
    return JSON.parse(localStorage.getItem("seusl_users")) || [];
  },

  updateUser(user) {
    const users = this.getUsers();
    const idx = users.findIndex(u => u.id === user.id);
    if (idx !== -1) {
      users[idx] = { ...users[idx], ...user };
      localStorage.setItem("seusl_users", JSON.stringify(users));
      // If updating logged in user
      const curr = this.getCurrentUser();
      if (curr && curr.id === user.id) {
        sessionStorage.setItem("seusl_current_user", JSON.stringify(users[idx]));
      }
      return users[idx];
    }
    return null;
  },

  getBookings() {
    return JSON.parse(localStorage.getItem("seusl_bookings")) || [];
  },

  addBooking(booking) {
    const bookings = this.getBookings();
    const refId = "REF-BK-" + Math.floor(10000 + Math.random() * 90000);
    const newBooking = {
      id: "bk_" + Date.now(),
      status: "PENDING_WELFARE",
      welfareComment: "",
      registrarComment: "",
      referenceId: refId,
      qrCode: `SEUSL-CONNECT:BK:${refId.replace("REF-BK-", "")}:PENDING`,
      ...booking
    };
    bookings.push(newBooking);
    localStorage.setItem("seusl_bookings", JSON.stringify(bookings));
    return newBooking;
  },

  updateBooking(id, updates) {
    const bookings = this.getBookings();
    const idx = bookings.findIndex(b => b.id === id);
    if (idx !== -1) {
      bookings[idx] = { ...bookings[idx], ...updates };
      
      // Update QR Code status if status changed
      if (updates.status) {
        const refSuffix = bookings[idx].referenceId.replace("REF-BK-", "");
        bookings[idx].qrCode = `SEUSL-CONNECT:BK:${refSuffix}:${updates.status}`;
      }
      
      localStorage.setItem("seusl_bookings", JSON.stringify(bookings));
      return bookings[idx];
    }
    return null;
  },

  getEvents() {
    return JSON.parse(localStorage.getItem("seusl_events")) || [];
  },

  addEvent(event) {
    const events = this.getEvents();
    const refId = "REF-EV-" + Math.floor(1000 + Math.random() * 9000);
    const newEvent = {
      id: "ev_" + Date.now(),
      rsvps: [],
      referenceId: refId,
      qrCode: `SEUSL-CONNECT:EV:${refId.replace("REF-EV-", "")}:ACTIVE`,
      ...event
    };
    events.push(newEvent);
    localStorage.setItem("seusl_events", JSON.stringify(events));
    return newEvent;
  },

  deleteEvent(id) {
    let events = this.getEvents();
    events = events.filter(e => e.id !== id);
    localStorage.setItem("seusl_events", JSON.stringify(events));
  },

  rsvpEvent(eventId, userId) {
    const events = this.getEvents();
    const idx = events.findIndex(e => e.id === eventId);
    if (idx !== -1) {
      if (!events[idx].rsvps.includes(userId)) {
        events[idx].rsvps.push(userId);
        localStorage.setItem("seusl_events", JSON.stringify(events));
        
        // Add notification
        this.addNotification({
          userId: userId,
          message: `Registration Confirmed! Your pass for '${events[idx].title}' has been generated. (Ticket: ${events[idx].referenceId})`,
          type: "event_rsvp"
        });
      }
      return events[idx];
    }
    return null;
  },

  cancelRsvpEvent(eventId, userId) {
    const events = this.getEvents();
    const idx = events.findIndex(e => e.id === eventId);
    if (idx !== -1) {
      events[idx].rsvps = events[idx].rsvps.filter(id => id !== userId);
      localStorage.setItem("seusl_events", JSON.stringify(events));
      return events[idx];
    }
    return null;
  },

  getRestaurants() {
    return JSON.parse(localStorage.getItem("seusl_restaurants")) || [];
  },

  getMenuItems(restaurantId) {
    const items = JSON.parse(localStorage.getItem("seusl_menu_items")) || [];
    if (restaurantId) {
      return items.filter(item => item.restaurantId === restaurantId);
    }
    return items;
  },

  addMenuItem(item) {
    const items = JSON.parse(localStorage.getItem("seusl_menu_items")) || [];
    const newItem = {
      id: "menu_" + Date.now(),
      ...item
    };
    items.push(newItem);
    localStorage.setItem("seusl_menu_items", JSON.stringify(items));
    return newItem;
  },

  deleteMenuItem(itemId) {
    let items = JSON.parse(localStorage.getItem("seusl_menu_items")) || [];
    items = items.filter(item => item.id !== itemId);
    localStorage.setItem("seusl_menu_items", JSON.stringify(items));
  },

  getOrders(restaurantId = null) {
    const orders = JSON.parse(localStorage.getItem("seusl_orders")) || [];
    if (restaurantId) {
      return orders.filter(o => o.restaurantId === restaurantId);
    }
    return orders;
  },

  addOrder(order) {
    const orders = this.getOrders();
    const newOrder = {
      id: "ord_" + Math.floor(1000 + Math.random() * 9000),
      status: "PLACED",
      timestamp: new Date().toISOString(),
      ...order
    };
    orders.push(newOrder);
    localStorage.setItem("seusl_orders", JSON.stringify(orders));
    return newOrder;
  },

  updateOrderStatus(orderId, status) {
    const orders = this.getOrders();
    const idx = orders.findIndex(o => o.id === orderId || o.id === String(orderId));
    if (idx !== -1) {
      orders[idx].status = status;
      localStorage.setItem("seusl_orders", JSON.stringify(orders));
      
      // Trigger notification if food arrived at gate
      if (status === "ARRIVED_AT_GATE") {
        this.addNotification({
          userId: orders[idx].studentId,
          message: `Your food order from ${orders[idx].restaurantName} has arrived at the gate! Please collect it.`,
          type: "food_arrival"
        });
      } else if (status === "PREPARING") {
        this.addNotification({
          userId: orders[idx].studentId,
          message: `Lakeside Food Court is now preparing your food order.`,
          type: "food_arrival"
        });
      } else if (status === "OUT_FOR_DELIVERY") {
        this.addNotification({
          userId: orders[idx].studentId,
          message: `Your food order is out for delivery! A rider is heading to your hostel gate.`,
          type: "food_arrival"
        });
      }
      return orders[idx];
    }
    return null;
  },

  getNotifications(userId) {
    const all = JSON.parse(localStorage.getItem("seusl_notifications")) || [];
    if (userId) {
      return all.filter(n => n.userId === userId).sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));
    }
    return all.sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));
  },

  addNotification(notification) {
    const all = JSON.parse(localStorage.getItem("seusl_notifications")) || [];
    const newNotif = {
      id: "nt_" + Date.now(),
      timestamp: new Date().toISOString(),
      read: false,
      ...notification
    };
    all.push(newNotif);
    localStorage.setItem("seusl_notifications", JSON.stringify(all));
    return newNotif;
  },

  markNotificationsAsRead(userId) {
    const all = JSON.parse(localStorage.getItem("seusl_notifications")) || [];
    all.forEach(n => {
      if (n.userId === userId) n.read = true;
    });
    localStorage.setItem("seusl_notifications", JSON.stringify(all));
  }
};

// Initialize DB immediately
initializeDatabase();
window.db = db;
