import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
import Vendor from './models/Vendor.js';
import RFQ from './models/RFQ.js';
import Quotation from './models/Quotation.js';
import ApprovalRequest from './models/ApprovalRequest.js';
import PurchaseOrder from './models/PurchaseOrder.js';
import Invoice from './models/Invoice.js';
import ActivityLog from './models/ActivityLog.js';
import Notification from './models/Notification.js';

const MONGODB_URI = process.env.MONGODB_URI;
const PASSWORD = 'Password123!';

async function seed() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // ───────────────────────────────────────────────
    // Drop all collections
    // ───────────────────────────────────────────────
    const collectionsToDrop = [
      'users', 'vendors', 'rfqs', 'quotations', 'approvalrequests',
      'purchaseorders', 'invoices', 'activitylogs', 'notifications'
    ];

    for (const col of collectionsToDrop) {
      try {
        await mongoose.connection.db.dropCollection(col);
        console.log(`  🗑  Dropped collection: ${col}`);
      } catch {
        // Collection might not exist yet — ignore
      }
    }
    console.log('');

    // ───────────────────────────────────────────────
    // Hash password once
    // ───────────────────────────────────────────────
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(PASSWORD, salt);

    // ───────────────────────────────────────────────
    // Create Users (password pre-hashed — bypass pre-save hook)
    // ───────────────────────────────────────────────
    const usersData = [
      { name: 'System Admin', email: 'admin@vendorbridge.com', password: hashedPassword, role: 'Admin' },
      { name: 'James Wilson', email: 'procurement@vendorbridge.com', password: hashedPassword, role: 'Procurement Officer' },
      { name: 'Sarah Chen', email: 'manager@vendorbridge.com', password: hashedPassword, role: 'Manager' },
      { name: 'Rajesh Kumar', email: 'vendor1@vendorbridge.com', password: hashedPassword, role: 'Vendor' },
      { name: 'Maria Garcia', email: 'vendor2@vendorbridge.com', password: hashedPassword, role: 'Vendor' },
      { name: 'David Thompson', email: 'vendor3@vendorbridge.com', password: hashedPassword, role: 'Vendor' },
    ];

    // Insert directly to skip the pre-save password hash hook (already hashed)
    const users = await User.insertMany(usersData);
    const [admin, procurement, manager, vendor1User, vendor2User, vendor3User] = users;
    console.log(`👤 Created ${users.length} users`);

    // ───────────────────────────────────────────────
    // Create Vendors
    // ───────────────────────────────────────────────
    const vendorsData = [
      {
        name: 'TechPrime Solutions',
        gstNumber: '29AABCT1234F1ZP',
        email: 'contact@techprime.com',
        phone: '+91-9876543210',
        address: '42 Tech Park, Bengaluru, Karnataka 560001',
        category: 'IT Infrastructure',
        status: 'Active',
        rating: 4.5,
        completedOrders: 28,
        onTimeDeliveries: 25,
        totalOrders: 30,
        associatedUser: vendor1User._id,
      },
      {
        name: 'BuildWell Industries',
        gstNumber: '27AABCB5678G1ZQ',
        email: 'info@buildwell.com',
        phone: '+91-9123456780',
        address: '15 Industrial Area, Pune, Maharashtra 411001',
        category: 'Construction',
        status: 'Active',
        rating: 4.2,
        completedOrders: 15,
        onTimeDeliveries: 13,
        totalOrders: 17,
        associatedUser: vendor2User._id,
      },
      {
        name: 'SwiftLogix Transport',
        gstNumber: '07AABCS9012H1ZR',
        email: 'ops@swiftlogix.com',
        phone: '+91-9988776655',
        address: '8 Logistics Hub, New Delhi, Delhi 110001',
        category: 'Logistics',
        status: 'Active',
        rating: 3.8,
        completedOrders: 22,
        onTimeDeliveries: 18,
        totalOrders: 25,
        associatedUser: vendor3User._id,
      },
    ];

    const vendors = await Vendor.insertMany(vendorsData);
    const [vendor1, vendor2, vendor3] = vendors;
    console.log(`🏢 Created ${vendors.length} vendors`);

    // ───────────────────────────────────────────────
    // Link vendor users → vendor docs via vendorId
    // ───────────────────────────────────────────────
    await User.updateOne({ _id: vendor1User._id }, { vendorId: vendor1._id });
    await User.updateOne({ _id: vendor2User._id }, { vendorId: vendor2._id });
    await User.updateOne({ _id: vendor3User._id }, { vendorId: vendor3._id });
    console.log('🔗 Linked vendor users to vendor documents');

    // ───────────────────────────────────────────────
    // Create RFQs
    // ───────────────────────────────────────────────
    const futureDate = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    const pastDate = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const rfqsData = [
      {
        title: 'Server Infrastructure Upgrade',
        description: 'Complete server room upgrade including new rack servers, network switches, and UPS systems for the main data center.',
        productItems: [
          { name: 'Dell PowerEdge R750 Server', quantity: 10, unit: 'pcs' },
          { name: 'Cisco Catalyst 9300 Switch', quantity: 5, unit: 'pcs' },
          { name: 'APC Smart-UPS 3000VA', quantity: 8, unit: 'pcs' },
        ],
        quantity: 23,
        deadline: futureDate(30),
        status: 'Draft',
        assignedVendors: [],
        createdBy: procurement._id,
      },
      {
        title: 'Office Building Renovation',
        description: 'Renovation of the 3rd and 4th floors including structural modifications, electrical rewiring, and interior finishing.',
        productItems: [
          { name: 'Structural Steel Beams (6m)', quantity: 50, unit: 'pcs' },
          { name: 'Electrical Wiring Kit', quantity: 200, unit: 'meters' },
          { name: 'Gypsum Ceiling Panels', quantity: 500, unit: 'sqft' },
          { name: 'LED Panel Lights 40W', quantity: 120, unit: 'pcs' },
        ],
        quantity: 870,
        deadline: futureDate(45),
        status: 'Published',
        assignedVendors: [vendor1._id, vendor2._id],
        createdBy: procurement._id,
      },
      {
        title: 'Fleet Management System',
        description: 'GPS-based fleet management system with real-time tracking, fuel monitoring, and driver management modules.',
        productItems: [
          { name: 'GPS Tracking Device (4G LTE)', quantity: 100, unit: 'pcs' },
          { name: 'Fleet Management Software License', quantity: 1, unit: 'license' },
          { name: 'Dashboard Cameras (Dual-lens)', quantity: 100, unit: 'pcs' },
          { name: 'Fuel Sensor Module', quantity: 100, unit: 'pcs' },
        ],
        quantity: 301,
        deadline: futureDate(20),
        status: 'Quotation Received',
        assignedVendors: [vendor1._id, vendor2._id, vendor3._id],
        createdBy: procurement._id,
      },
      {
        title: 'Data Center Cooling Equipment',
        description: 'Precision cooling units and environmental monitoring for the expanded data center wing.',
        productItems: [
          { name: 'Precision Air Conditioning Unit 20kW', quantity: 4, unit: 'pcs' },
          { name: 'Environmental Monitoring Sensor Kit', quantity: 10, unit: 'sets' },
          { name: 'Raised Floor Tiles (600mm)', quantity: 200, unit: 'pcs' },
        ],
        quantity: 214,
        deadline: pastDate(5),
        status: 'Approved',
        assignedVendors: [vendor1._id],
        createdBy: procurement._id,
      },
      {
        title: 'Annual Logistics Contract',
        description: 'Year-long logistics and warehousing contract covering inter-city freight, last-mile delivery, and cold chain storage.',
        productItems: [
          { name: 'Inter-city Freight Service (per trip)', quantity: 500, unit: 'trips' },
          { name: 'Last-mile Delivery (per package)', quantity: 10000, unit: 'packages' },
          { name: 'Cold Chain Storage (per month)', quantity: 12, unit: 'months' },
        ],
        quantity: 10512,
        deadline: pastDate(15),
        status: 'Invoice Generated',
        assignedVendors: [vendor3._id],
        createdBy: procurement._id,
      },
    ];

    const rfqs = await RFQ.insertMany(rfqsData);
    const [rfq1, rfq2, rfq3, rfq4, rfq5] = rfqs;
    console.log(`📋 Created ${rfqs.length} RFQs`);

    // ───────────────────────────────────────────────
    // Create Quotations
    // ───────────────────────────────────────────────
    const quotationsData = [
      // RFQ-3: Each vendor submitted a quotation
      {
        rfq: rfq3._id, vendor: vendor1._id, pricePerUnit: 4500, quantity: 301,
        deliveryDays: 30, taxAmount: 243810, totalAmount: 1598310,
        notes: 'Includes 2-year warranty on GPS devices. Bulk discount applied.',
        status: 'submitted', submittedBy: vendor1User._id, submittedAt: pastDate(3),
      },
      {
        rfq: rfq3._id, vendor: vendor2._id, pricePerUnit: 5200, quantity: 301,
        deliveryDays: 25, taxAmount: 281664, totalAmount: 1846864,
        notes: 'Premium Teltonika GPS units. Includes installation.',
        status: 'submitted', submittedBy: vendor2User._id, submittedAt: pastDate(2),
      },
      {
        rfq: rfq3._id, vendor: vendor3._id, pricePerUnit: 3800, quantity: 301,
        deliveryDays: 40, taxAmount: 205884, totalAmount: 1349684,
        notes: 'Budget-friendly option. 1-year warranty included.',
        status: 'submitted', submittedBy: vendor3User._id, submittedAt: pastDate(1),
      },
      // RFQ-4: Vendor1 quotation approved
      {
        rfq: rfq4._id, vendor: vendor1._id, pricePerUnit: 185000, quantity: 214,
        deliveryDays: 15, taxAmount: 7131600, totalAmount: 46721600,
        notes: 'Schneider InRow cooling units. Includes installation and 3-year AMC.',
        status: 'approved', submittedBy: vendor1User._id, submittedAt: pastDate(20),
      },
      // RFQ-5: Vendor3 quotation approved
      {
        rfq: rfq5._id, vendor: vendor3._id, pricePerUnit: 850, quantity: 10512,
        deliveryDays: 365, taxAmount: 1608336, totalAmount: 10543536,
        notes: 'Annual contract rate. Includes dedicated fleet and warehouse manager.',
        status: 'approved', submittedBy: vendor3User._id, submittedAt: pastDate(30),
      },
    ];

    const quotations = await Quotation.insertMany(quotationsData);
    const quotRfq4 = quotations[3]; // vendor1 for RFQ-4
    const quotRfq5 = quotations[4]; // vendor3 for RFQ-5
    console.log(`💰 Created ${quotations.length} quotations`);

    // ───────────────────────────────────────────────
    // Create Approval Requests
    // ───────────────────────────────────────────────
    const approvalsData = [
      {
        rfqId: rfq4._id,
        quotationId: quotRfq4._id,
        requestedBy: procurement._id,
        status: 'Approved',
        remarks: 'Best technical fit with excellent warranty terms.',
        approvedBy: manager._id,
        approvedAt: pastDate(8),
      },
      {
        rfqId: rfq5._id,
        quotationId: quotRfq5._id,
        requestedBy: procurement._id,
        status: 'Approved',
        remarks: 'Most competitive annual rate. Good track record with SwiftLogix.',
        approvedBy: manager._id,
        approvedAt: pastDate(18),
      },
    ];

    const approvals = await ApprovalRequest.insertMany(approvalsData);
    const [approvalRfq4, approvalRfq5] = approvals;
    console.log(`✅ Created ${approvals.length} approval requests`);

    // ───────────────────────────────────────────────
    // Create Purchase Orders
    // ───────────────────────────────────────────────
    const purchaseOrdersData = [
      {
        poNumber: 'PO-2026-0001',
        rfqId: rfq4._id,
        quotationId: quotRfq4._id,
        vendorId: vendor1._id,
        approvalId: approvalRfq4._id,
        items: [
          { name: 'Precision Air Conditioning Unit 20kW', quantity: 4, price: 185000 },
          { name: 'Environmental Monitoring Sensor Kit', quantity: 10, price: 185000 },
          { name: 'Raised Floor Tiles (600mm)', quantity: 200, price: 185000 },
        ],
        totalAmount: 46721600,
        status: 'Sent',
        createdBy: procurement._id,
      },
      {
        poNumber: 'PO-2026-0002',
        rfqId: rfq5._id,
        quotationId: quotRfq5._id,
        vendorId: vendor3._id,
        approvalId: approvalRfq5._id,
        items: [
          { name: 'Inter-city Freight Service (per trip)', quantity: 500, price: 850 },
          { name: 'Last-mile Delivery (per package)', quantity: 10000, price: 850 },
          { name: 'Cold Chain Storage (per month)', quantity: 12, price: 850 },
        ],
        totalAmount: 10543536,
        status: 'Completed',
        createdBy: procurement._id,
      },
    ];

    const purchaseOrders = await PurchaseOrder.insertMany(purchaseOrdersData);
    const poRfq5 = purchaseOrders[1];
    console.log(`📦 Created ${purchaseOrders.length} purchase orders`);

    // ───────────────────────────────────────────────
    // Create Invoice
    // ───────────────────────────────────────────────
    const invoicesData = [
      {
        invoiceNumber: 'INV-2026-0001',
        purchaseOrderId: poRfq5._id,
        vendorId: vendor3._id,
        products: [
          { name: 'Inter-city Freight Service (per trip)', quantity: 500, price: 850 },
          { name: 'Last-mile Delivery (per package)', quantity: 10000, price: 850 },
          { name: 'Cold Chain Storage (per month)', quantity: 12, price: 850 },
        ],
        subtotal: 8935200,
        taxAmount: 1608336,
        totalAmount: 10543536,
        status: 'Paid',
        emailSent: true,
        generatedAt: pastDate(5),
      },
    ];

    const invoices = await Invoice.insertMany(invoicesData);
    console.log(`🧾 Created ${invoices.length} invoices`);

    // ───────────────────────────────────────────────
    // Create Activity Logs
    // ───────────────────────────────────────────────
    const activityLogsData = [
      { userId: procurement._id, action: 'Created RFQ', entityType: 'RFQ', entityId: rfq1._id.toString(), timestamp: pastDate(35) },
      { userId: procurement._id, action: 'Created RFQ', entityType: 'RFQ', entityId: rfq2._id.toString(), timestamp: pastDate(32) },
      { userId: procurement._id, action: 'Published RFQ', entityType: 'RFQ', entityId: rfq2._id.toString(), timestamp: pastDate(31) },
      { userId: procurement._id, action: 'Created RFQ', entityType: 'RFQ', entityId: rfq3._id.toString(), timestamp: pastDate(28) },
      { userId: vendor1User._id, action: 'Submitted Quotation', entityType: 'Quotation', entityId: quotations[0]._id.toString(), timestamp: pastDate(3) },
      { userId: vendor2User._id, action: 'Submitted Quotation', entityType: 'Quotation', entityId: quotations[1]._id.toString(), timestamp: pastDate(2) },
      { userId: procurement._id, action: 'Requested Approval', entityType: 'ApprovalRequest', entityId: approvalRfq4._id.toString(), timestamp: pastDate(12) },
      { userId: manager._id, action: 'Approved Quotation', entityType: 'ApprovalRequest', entityId: approvalRfq4._id.toString(), timestamp: pastDate(8) },
      { userId: procurement._id, action: 'Generated Purchase Order', entityType: 'PurchaseOrder', entityId: purchaseOrders[0]._id.toString(), timestamp: pastDate(7) },
      { userId: procurement._id, action: 'Generated Invoice', entityType: 'Invoice', entityId: invoices[0]._id.toString(), timestamp: pastDate(5) },
    ];

    const activityLogs = await ActivityLog.insertMany(activityLogsData);
    console.log(`📝 Created ${activityLogs.length} activity logs`);

    // ───────────────────────────────────────────────
    // Create Notifications
    // ───────────────────────────────────────────────
    const notificationsData = [
      // Admin
      { userId: admin._id, title: 'System Initialized', message: 'VendorBridge ERP system has been set up successfully.', type: 'System' },
      { userId: admin._id, title: 'New Users Registered', message: '5 new users have been registered in the system.', type: 'System' },
      // Procurement
      { userId: procurement._id, title: 'Quotation Received', message: 'TechPrime Solutions submitted a quotation for Fleet Management System.', type: 'RFQ' },
      { userId: procurement._id, title: 'Approval Granted', message: 'Manager Sarah Chen approved the quotation for Data Center Cooling Equipment.', type: 'Approval' },
      { userId: procurement._id, title: 'Invoice Paid', message: 'Invoice INV-2026-0001 for Annual Logistics Contract has been marked as paid.', type: 'Invoice' },
      // Manager
      { userId: manager._id, title: 'Approval Pending', message: 'A quotation for Data Center Cooling Equipment requires your approval.', type: 'Approval' },
      { userId: manager._id, title: 'PO Generated', message: 'Purchase Order PO-2026-0001 has been generated for TechPrime Solutions.', type: 'PurchaseOrder' },
      // Vendor 1
      { userId: vendor1User._id, title: 'New RFQ Available', message: 'You have been assigned to RFQ: Office Building Renovation.', type: 'RFQ' },
      { userId: vendor1User._id, title: 'PO Received', message: 'Purchase Order PO-2026-0001 has been sent to you for Data Center Cooling Equipment.', type: 'PurchaseOrder' },
      // Vendor 2
      { userId: vendor2User._id, title: 'New RFQ Available', message: 'You have been assigned to RFQ: Fleet Management System.', type: 'RFQ' },
      { userId: vendor2User._id, title: 'New RFQ Available', message: 'You have been assigned to RFQ: Office Building Renovation.', type: 'RFQ' },
      // Vendor 3
      { userId: vendor3User._id, title: 'PO Completed', message: 'Purchase Order PO-2026-0002 for Annual Logistics Contract is now complete.', type: 'PurchaseOrder' },
      { userId: vendor3User._id, title: 'Invoice Generated', message: 'Invoice INV-2026-0001 has been generated for Annual Logistics Contract.', type: 'Invoice' },
    ];

    const notifications = await Notification.insertMany(notificationsData);
    console.log(`🔔 Created ${notifications.length} notifications`);

    // ───────────────────────────────────────────────
    // Summary
    // ───────────────────────────────────────────────
    console.log('\n══════════════════════════════════════════');
    console.log('  🌱 SEED DATA SUMMARY');
    console.log('══════════════════════════════════════════');
    console.log(`  Users:             ${users.length}`);
    console.log(`  Vendors:           ${vendors.length}`);
    console.log(`  RFQs:              ${rfqs.length}`);
    console.log(`  Quotations:        ${quotations.length}`);
    console.log(`  Approval Requests: ${approvals.length}`);
    console.log(`  Purchase Orders:   ${purchaseOrders.length}`);
    console.log(`  Invoices:          ${invoices.length}`);
    console.log(`  Activity Logs:     ${activityLogs.length}`);
    console.log(`  Notifications:     ${notifications.length}`);
    console.log('══════════════════════════════════════════');
    console.log('  🔑 Login credentials (all users):');
    console.log(`     Password: ${PASSWORD}`);
    console.log('══════════════════════════════════════════');
    console.log('\n✅ Seeding complete!');

  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

seed();
