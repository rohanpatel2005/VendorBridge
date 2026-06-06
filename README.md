# VendorBridge - Procurement & Vendor Management ERP

VendorBridge is a full-stack Procurement & Vendor Management ERP system built using the MERN Stack (MongoDB, Express.js, React.js, Node.js). The platform streamlines procurement workflows by enabling organizations to manage vendors, create RFQs, receive quotations, compare bids, process approvals, generate purchase orders, create invoices, and monitor procurement activities through role-based dashboards.

---

## Features

### Authentication & Authorization

* JWT Authentication
* Secure Login & Signup
* Forgot Password Support
* Role-Based Access Control (RBAC)
* Protected Routes
* Role-Based Dashboards

---

## User Roles

### Admin

* Manage Users
* Manage Vendors
* View Procurement Analytics
* Access Reports
* View Activity Logs
* Manage System Settings

### Procurement Officer

* Create RFQs
* Assign Vendors
* Publish RFQs
* Compare Quotations
* Recommend Vendors
* Generate Purchase Orders
* Generate Invoices
* Monitor Procurement Activities

### Manager / Approver

* Review Procurement Requests
* Approve / Reject Requests
* Add Approval Remarks
* Monitor Procurement Workflow
* View Reports

### Vendor

* View Assigned RFQs
* Submit Quotations
* Update Quotations Before Deadline
* Track RFQ Status
* View Purchase Orders
* View Invoices

---

## Procurement Workflow

RFQ Creation
↓
Vendor Assignment
↓
RFQ Publication
↓
Vendor Quotation Submission
↓
Quotation Comparison
↓
Vendor Recommendation
↓
Manager Approval
↓
Purchase Order Generation
↓
Invoice Generation
↓
Procurement Completion

---

## Core Modules

### Vendor Management

* Vendor Registration
* Vendor Categories
* GST Information
* Contact Management
* Status Tracking

### RFQ Management

* Create RFQs
* Assign Vendors
* Set Deadlines
* Upload Attachments
* Track RFQ Status

### Quotation Management

* Vendor Bidding System
* Draft Quotations
* Quotation Submission
* Price Comparison
* Delivery Timeline Comparison

### Approval Workflow

* Approval Requests
* Approval Remarks
* Workflow Tracking
* Status Updates

### Purchase Orders

* Auto Generated PO Numbers
* PDF Generation
* Print Support

### Invoices

* Invoice Generation
* Tax Calculations
* PDF Download
* Print Support
* Email Invoice

### Activity Logs

* User Activity Tracking
* Procurement Audit Trail
* Workflow History

### Notifications

* RFQ Notifications
* Approval Alerts
* Invoice Updates
* Real-Time Status Notifications

### Analytics & Reports

* Vendor Performance
* Procurement Statistics
* Spending Trends
* Monthly Reports

---

## Tech Stack

### Frontend

* React.js
* React Router
* Axios
* Material UI / Tailwind CSS
* Recharts

### Backend

* Node.js
* Express.js
* JWT Authentication
* REST API

### Database

* MongoDB
* Mongoose ODM

### Additional Tools

* PDF Generation
* Email Services
* Activity Logging
* Notification System

---

## Project Structure

```text
VendorBridge/
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── services/
│   │   ├── layouts/
│   │   └── routes/
│
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── utils/
│   │   └── config/
│
├── README.md
└── .gitignore
```

---

## Installation

### Clone Repository

```bash
git clone <repository-url>
cd VendorBridge
```

### Install Backend Dependencies

```bash
cd backend
npm install
```

### Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

---

## Environment Variables

Create a `.env` file inside the backend folder:

```env
PORT=5000

MONGO_URI=your_mongodb_connection_string

JWT_SECRET=your_jwt_secret
```

---

## Running the Project

### Start Backend

```bash
cd backend
npm run dev
```

### Start Frontend

```bash
cd frontend
npm run dev
```

---

## Database Seeding

Run:

```bash
npm run seed
```

This will generate:

* Admin Account
* Procurement Officer Account
* Manager Account
* Vendor Accounts
* Sample RFQs
* Sample Quotations
* Sample Purchase Orders
* Sample Invoices

---

## Security Features

* JWT Authentication
* Password Hashing
* Role-Based Authorization
* Protected APIs
* Data-Level Access Control
* Secure Workflow Validation

---

## Future Enhancements

* Cloud File Uploads
* Multi-Level Approval Workflow
* Real-Time Notifications
* Vendor Performance Scoring
* Advanced Procurement Analytics
* Mobile Application

---

## Team

Developed as part of the Odoo VendorBridge Procurement & Vendor Management ERP Hackathon.

---

## License

This project is developed for educational and hackathon purposes.
