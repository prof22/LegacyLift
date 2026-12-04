<?php

namespace App\Services;

use App\Models\Workspace;
use App\Models\WorkspaceActivityLog;
use Illuminate\Support\Facades\DB;

class SampleDatasetService
{
    public static function availableTemplates(): array
    {
        return [
            [
                'id' => 'school_results',
                'name' => 'School Student Results & Grading',
                'category' => 'School',
                'type' => 'Academic Results',
                'description' => 'Compute student results using custom CA/Exam formulas, grades, and class rankings.',
                'rows' => 10,
                'fields' => 7,
            ],
            [
                'id' => 'school_tuition',
                'name' => 'School Tuition Fee Ledger',
                'category' => 'School',
                'type' => 'School Finance',
                'description' => 'Track tuition fee, amount paid, outstanding balance, and guardian payment status.',
                'rows' => 10,
                'fields' => 7,
            ],
            [
                'id' => 'business_inventory',
                'name' => 'Retail Inventory & Stock',
                'category' => 'Small Business',
                'type' => 'Inventory',
                'description' => 'Track stock quantities, unit prices, total valuation, and low-stock reorder alerts.',
                'rows' => 10,
                'fields' => 6,
            ],
            [
                'id' => 'business_sales',
                'name' => 'Sales & Revenue Ledger',
                'category' => 'Small Business',
                'type' => 'Sales & Revenue',
                'description' => 'Record customer invoices, quantities sold, unit prices, and payment status.',
                'rows' => 10,
                'fields' => 6,
            ],
            [
                'id' => 'cooperative_agm',
                'name' => 'Cooperative Credit/Debit & AGM Ledger',
                'category' => 'Cooperative',
                'type' => 'Audit & AGM',
                'description' => 'Audit member credits, debits, net balance, and prepare AGM financial summaries.',
                'rows' => 10,
                'fields' => 7,
            ],
            [
                'id' => 'health_patients',
                'name' => 'Hospital Patient & Ward Roster',
                'category' => 'Healthcare',
                'type' => 'Clinical Operations',
                'description' => 'Manage admissions, assigned wards, care status, and estimated billing.',
                'rows' => 10,
                'fields' => 6,
            ],
            [
                'id' => 'hospitality_bookings',
                'name' => 'Hotel Room & Guest Bookings',
                'category' => 'Hospitality',
                'type' => 'Reservations',
                'description' => 'Coordinate room types, nights stayed, nightly rates, and check-in status.',
                'rows' => 10,
                'fields' => 7,
            ],
            [
                'id' => 'realestate_leases',
                'name' => 'Property Rent & Tenant Ledger',
                'category' => 'Real Estate',
                'type' => 'Rent & Leases',
                'description' => 'Track monthly rent, payments collected, arrears, and tenant lease status.',
                'rows' => 10,
                'fields' => 7,
            ],
        ];
    }

    public function createFromTemplate(int $userId, string $templateId): Workspace
    {
        $definition = $this->getTemplateDefinition($templateId);

        return DB::transaction(function () use ($userId, $definition) {
            $workspace = Workspace::create([
                'user_id' => $userId,
                'name' => $definition['name'],
                'description' => $definition['description'],
                'source_filename' => $definition['source_filename'],
                'status' => 'active',
                'domain' => $definition['domain'] ?? 'general',
                'domain_config' => $definition['domain_config'] ?? null,
            ]);

            foreach ($definition['fields'] as $index => $field) {
                $workspace->fields()->create([
                    'key' => $field['key'],
                    'label' => $field['label'],
                    'data_type' => $field['data_type'],
                    'is_required' => $field['is_required'],
                    'is_display' => $field['is_display'],
                    'position' => $index,
                ]);
            }

            foreach ($definition['rows'] as $row) {
                $workspace->records()->create(['data' => $row]);
            }

            WorkspaceActivityLog::create([
                'workspace_id' => $workspace->id,
                'user_id' => $userId,
                'action' => 'workspace_created',
                'summary' => "Generated workspace from template ({$definition['source_filename']}) with ".count($definition['rows']).' records.',
                'changes' => ['template' => $definition['id'], 'records_count' => count($definition['rows'])],
            ]);

            return $workspace;
        });
    }

    private function getTemplateDefinition(string $templateId): array
    {
        $normalized = match ($templateId) {
            'school' => 'school_results',
            'inventory' => 'business_inventory',
            'hotel' => 'business_sales',
            'cooperative' => 'cooperative_agm',
            'hospital' => 'health_patients',
            default => $templateId,
        };

        return match ($normalized) {
            'school_results' => [
                'id' => 'school_results',
                'domain' => 'school',
                'domain_config' => [
                    'formula' => 'ca_score * 0.3 + exam_score * 0.7',
                    'grade_scale' => 'A:70, B:60, C:50, D:40, E:30, F:0',
                    'pass_mark' => 40,
                ],
                'name' => 'School Student Results & Grading',
                'description' => 'Academic result sheet with CA and Exam scores ready for custom formula computation and grading.',
                'source_filename' => 'student_results_term1.xlsx',
                'fields' => [
                    ['key' => 'student_id', 'label' => 'Student ID', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'student_name', 'label' => 'Student Name', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'class_level', 'label' => 'Class', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'subject', 'label' => 'Subject', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'ca_score', 'label' => 'CA Score', 'data_type' => 'number', 'is_required' => true, 'is_display' => true],
                    ['key' => 'exam_score', 'label' => 'Exam Score', 'data_type' => 'number', 'is_required' => true, 'is_display' => true],
                    ['key' => 'remarks', 'label' => 'Remarks', 'data_type' => 'text', 'is_required' => false, 'is_display' => true],
                ],
                'rows' => [
                    ['student_id' => 'STU-201', 'student_name' => 'Chidi Nwosu', 'class_level' => 'SS 2', 'subject' => 'Mathematics', 'ca_score' => '82', 'exam_score' => '78', 'remarks' => 'Consistent'],
                    ['student_id' => 'STU-202', 'student_name' => 'Maya Lin', 'class_level' => 'SS 2', 'subject' => 'Mathematics', 'ca_score' => '90', 'exam_score' => '88', 'remarks' => 'Excellent'],
                    ['student_id' => 'STU-203', 'student_name' => 'Liam OConnor', 'class_level' => 'SS 1', 'subject' => 'Mathematics', 'ca_score' => '55', 'exam_score' => '62', 'remarks' => 'Good'],
                    ['student_id' => 'STU-204', 'student_name' => 'Aisha Patel', 'class_level' => 'SS 3', 'subject' => 'Mathematics', 'ca_score' => '94', 'exam_score' => '91', 'remarks' => 'Top Performer'],
                    ['student_id' => 'STU-205', 'student_name' => 'Noah Brooks', 'class_level' => 'SS 1', 'subject' => 'Mathematics', 'ca_score' => '38', 'exam_score' => '41', 'remarks' => 'Needs Support'],
                    ['student_id' => 'STU-206', 'student_name' => 'Sofia Morales', 'class_level' => 'SS 2', 'subject' => 'Mathematics', 'ca_score' => '76', 'exam_score' => '72', 'remarks' => 'Very Good'],
                    ['student_id' => 'STU-207', 'student_name' => 'Ethan Wright', 'class_level' => 'SS 1', 'subject' => 'Mathematics', 'ca_score' => '64', 'exam_score' => '58', 'remarks' => 'Fair'],
                    ['student_id' => 'STU-208', 'student_name' => 'Zainab Ibrahim', 'class_level' => 'SS 3', 'subject' => 'Mathematics', 'ca_score' => '85', 'exam_score' => '89', 'remarks' => 'Distinction'],
                    ['student_id' => 'STU-209', 'student_name' => 'Oliver Grant', 'class_level' => 'SS 2', 'subject' => 'Mathematics', 'ca_score' => '48', 'exam_score' => '49', 'remarks' => 'Pass'],
                    ['student_id' => 'STU-210', 'student_name' => 'Hannah Park', 'class_level' => 'SS 3', 'subject' => 'Mathematics', 'ca_score' => '72', 'exam_score' => '68', 'remarks' => 'Very Good'],
                ],
            ],
            'school_tuition' => [
                'id' => 'school_tuition',
                'domain' => 'school',
                'domain_config' => [
                    'formula' => 'tuition_fee - amount_paid',
                ],
                'name' => 'School Tuition Fee Ledger',
                'description' => 'Track school tuition fee, payments received, and outstanding balances.',
                'source_filename' => 'school_tuition_fee_ledger.csv',
                'fields' => [
                    ['key' => 'student_id', 'label' => 'Student ID', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'student_name', 'label' => 'Student Name', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'class_level', 'label' => 'Class', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'guardian_email', 'label' => 'Guardian Email', 'data_type' => 'email', 'is_required' => true, 'is_display' => false],
                    ['key' => 'tuition_fee', 'label' => 'Tuition Fee', 'data_type' => 'currency', 'is_required' => true, 'is_display' => true],
                    ['key' => 'amount_paid', 'label' => 'Amount Paid', 'data_type' => 'currency', 'is_required' => true, 'is_display' => true],
                    ['key' => 'payment_status', 'label' => 'Payment Status', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                ],
                'rows' => [
                    ['student_id' => 'STU-201', 'student_name' => 'Chidi Nwosu', 'class_level' => 'SS 2', 'guardian_email' => 'nwosu.family@example.com', 'tuition_fee' => '1500.00', 'amount_paid' => '1500.00', 'payment_status' => 'Paid'],
                    ['student_id' => 'STU-202', 'student_name' => 'Maya Lin', 'class_level' => 'SS 2', 'guardian_email' => 'lin.parent@example.com', 'tuition_fee' => '1500.00', 'amount_paid' => '1050.00', 'payment_status' => 'Partial'],
                    ['student_id' => 'STU-203', 'student_name' => 'Liam OConnor', 'class_level' => 'SS 1', 'guardian_email' => 'oconnor@example.com', 'tuition_fee' => '1200.00', 'amount_paid' => '0.00', 'payment_status' => 'Pending'],
                    ['student_id' => 'STU-204', 'student_name' => 'Aisha Patel', 'class_level' => 'SS 3', 'guardian_email' => 'patel.home@example.com', 'tuition_fee' => '1800.00', 'amount_paid' => '1800.00', 'payment_status' => 'Paid'],
                    ['student_id' => 'STU-205', 'student_name' => 'Noah Brooks', 'class_level' => 'SS 1', 'guardian_email' => 'brooks.m@example.com', 'tuition_fee' => '1200.00', 'amount_paid' => '600.00', 'payment_status' => 'Overdue'],
                    ['student_id' => 'STU-206', 'student_name' => 'Sofia Morales', 'class_level' => 'SS 2', 'guardian_email' => 'morales.s@example.com', 'tuition_fee' => '1500.00', 'amount_paid' => '1500.00', 'payment_status' => 'Paid'],
                    ['student_id' => 'STU-207', 'student_name' => 'Ethan Wright', 'class_level' => 'SS 1', 'guardian_email' => 'wright.e@example.com', 'tuition_fee' => '1200.00', 'amount_paid' => '900.00', 'payment_status' => 'Partial'],
                    ['student_id' => 'STU-208', 'student_name' => 'Zainab Ibrahim', 'class_level' => 'SS 3', 'guardian_email' => 'ibrahim.z@example.com', 'tuition_fee' => '1800.00', 'amount_paid' => '1800.00', 'payment_status' => 'Paid'],
                    ['student_id' => 'STU-209', 'student_name' => 'Oliver Grant', 'class_level' => 'SS 2', 'guardian_email' => 'grant.o@example.com', 'tuition_fee' => '1500.00', 'amount_paid' => '300.00', 'payment_status' => 'Overdue'],
                    ['student_id' => 'STU-210', 'student_name' => 'Hannah Park', 'class_level' => 'SS 3', 'guardian_email' => 'park.h@example.com', 'tuition_fee' => '1800.00', 'amount_paid' => '1800.00', 'payment_status' => 'Paid'],
                ],
            ],
            'business_inventory' => [
                'id' => 'business_inventory',
                'domain' => 'business',
                'domain_config' => ['formula' => 'stock_qty * unit_price', 'low_stock_threshold' => 15],
                'name' => 'Retail Inventory & Stock',
                'description' => 'Track stock quantities, unit prices, valuation, and low-stock reorder alerts.',
                'source_filename' => 'retail_inventory_2026.xlsx',
                'fields' => [
                    ['key' => 'sku', 'label' => 'SKU', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'item_name', 'label' => 'Item Name', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'category', 'label' => 'Category', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'stock_qty', 'label' => 'Stock Qty', 'data_type' => 'number', 'is_required' => true, 'is_display' => true],
                    ['key' => 'unit_price', 'label' => 'Unit Price', 'data_type' => 'currency', 'is_required' => true, 'is_display' => true],
                    ['key' => 'status', 'label' => 'Stock Status', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                ],
                'rows' => [
                    ['sku' => 'INV-1001', 'item_name' => 'Wireless Barcode Scanner', 'category' => 'Hardware', 'stock_qty' => '42', 'unit_price' => '89.50', 'status' => 'In Stock'],
                    ['sku' => 'INV-1002', 'item_name' => 'Thermal Receipt Paper (50pk)', 'category' => 'Supplies', 'stock_qty' => '8', 'unit_price' => '24.00', 'status' => 'Low Stock'],
                    ['sku' => 'INV-1003', 'item_name' => 'POS Touch Terminal 15"', 'category' => 'Hardware', 'stock_qty' => '14', 'unit_price' => '499.00', 'status' => 'In Stock'],
                    ['sku' => 'INV-1004', 'item_name' => 'USB-C Label Printer', 'category' => 'Hardware', 'stock_qty' => '0', 'unit_price' => '145.00', 'status' => 'Reorder'],
                    ['sku' => 'INV-1005', 'item_name' => 'Kraft Shipping Boxes (M)', 'category' => 'Packaging', 'stock_qty' => '180', 'unit_price' => '1.75', 'status' => 'In Stock'],
                    ['sku' => 'INV-1006', 'item_name' => 'Tamper-Evident Seals', 'category' => 'Packaging', 'stock_qty' => '12', 'unit_price' => '19.90', 'status' => 'Low Stock'],
                    ['sku' => 'INV-1007', 'item_name' => 'NFC Payment Reader', 'category' => 'Hardware', 'stock_qty' => '27', 'unit_price' => '79.00', 'status' => 'In Stock'],
                    ['sku' => 'INV-1008', 'item_name' => 'Inventory Audit Clipboard', 'category' => 'Supplies', 'stock_qty' => '35', 'unit_price' => '12.50', 'status' => 'In Stock'],
                    ['sku' => 'INV-1009', 'item_name' => 'Heavy Duty Pallet Wrap', 'category' => 'Packaging', 'stock_qty' => '4', 'unit_price' => '34.00', 'status' => 'Reorder'],
                    ['sku' => 'INV-1010', 'item_name' => 'RFID Asset Tags (100pk)', 'category' => 'Supplies', 'stock_qty' => '64', 'unit_price' => '45.00', 'status' => 'In Stock'],
                ],
            ],
            'business_sales' => [
                'id' => 'business_sales',
                'domain' => 'business',
                'domain_config' => ['formula' => 'qty_sold * unit_price'],
                'name' => 'Sales & Revenue Ledger',
                'description' => 'Customer sales invoices, unit quantities, revenue calculation, and payment status.',
                'source_filename' => 'sales_revenue_2026.xlsx',
                'fields' => [
                    ['key' => 'invoice_no', 'label' => 'Invoice #', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'customer_name', 'label' => 'Customer', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'product', 'label' => 'Product', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'qty_sold', 'label' => 'Qty Sold', 'data_type' => 'number', 'is_required' => true, 'is_display' => true],
                    ['key' => 'unit_price', 'label' => 'Unit Price', 'data_type' => 'currency', 'is_required' => true, 'is_display' => true],
                    ['key' => 'payment_status', 'label' => 'Payment Status', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                ],
                'rows' => [
                    ['invoice_no' => 'INV-501', 'customer_name' => 'Apex Mart', 'product' => 'POS Touch Terminal', 'qty_sold' => '3', 'unit_price' => '499.00', 'payment_status' => 'Paid'],
                    ['invoice_no' => 'INV-502', 'customer_name' => 'GreenGrocer Ltd', 'product' => 'Barcode Scanner', 'qty_sold' => '6', 'unit_price' => '89.50', 'payment_status' => 'Paid'],
                    ['invoice_no' => 'INV-503', 'customer_name' => 'Metro Pharmacy', 'product' => 'Label Printer', 'qty_sold' => '2', 'unit_price' => '145.00', 'payment_status' => 'Pending'],
                    ['invoice_no' => 'INV-504', 'customer_name' => 'Swift Logistics', 'product' => 'Shipping Boxes', 'qty_sold' => '50', 'unit_price' => '1.75', 'payment_status' => 'Paid'],
                    ['invoice_no' => 'INV-505', 'customer_name' => 'City Bakery', 'product' => 'Receipt Paper', 'qty_sold' => '10', 'unit_price' => '24.00', 'payment_status' => 'Overdue'],
                    ['invoice_no' => 'INV-506', 'customer_name' => 'Nova Boutique', 'product' => 'NFC Reader', 'qty_sold' => '4', 'unit_price' => '79.00', 'payment_status' => 'Paid'],
                    ['invoice_no' => 'INV-507', 'customer_name' => 'Prime Hardware', 'product' => 'RFID Asset Tags', 'qty_sold' => '5', 'unit_price' => '45.00', 'payment_status' => 'Partial'],
                    ['invoice_no' => 'INV-508', 'customer_name' => 'Atlas Books', 'product' => 'Barcode Scanner', 'qty_sold' => '2', 'unit_price' => '89.50', 'payment_status' => 'Paid'],
                    ['invoice_no' => 'INV-509', 'customer_name' => 'Summit Cafe', 'product' => 'POS Touch Terminal', 'qty_sold' => '1', 'unit_price' => '499.00', 'payment_status' => 'Pending'],
                    ['invoice_no' => 'INV-510', 'customer_name' => 'Valley Fresh', 'product' => 'Pallet Wrap', 'qty_sold' => '8', 'unit_price' => '34.00', 'payment_status' => 'Paid'],
                ],
            ],
            'cooperative_agm' => [
                'id' => 'cooperative_agm',
                'domain' => 'cooperative',
                'domain_config' => ['formula' => 'credit - debit', 'credit_field' => 'credit', 'debit_field' => 'debit'],
                'name' => 'Cooperative Credit/Debit & AGM Ledger',
                'description' => 'Member contributions, loan disbursements, audit verification, and AGM financial reporting.',
                'source_filename' => 'cooperative_agm_ledger_2026.xlsx',
                'fields' => [
                    ['key' => 'member_id', 'label' => 'Member ID', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'member_name', 'label' => 'Member Name', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'tx_type', 'label' => 'Transaction Type', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'credit', 'label' => 'Credit (Inflow)', 'data_type' => 'currency', 'is_required' => true, 'is_display' => true],
                    ['key' => 'debit', 'label' => 'Debit (Outflow)', 'data_type' => 'currency', 'is_required' => true, 'is_display' => true],
                    ['key' => 'tx_date', 'label' => 'Date', 'data_type' => 'date', 'is_required' => true, 'is_display' => true],
                    ['key' => 'audit_status', 'label' => 'Audit Status', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                ],
                'rows' => [
                    ['member_id' => 'MEM-001', 'member_name' => 'Adebayo Ogunleye', 'tx_type' => 'Monthly Savings', 'credit' => '500.00', 'debit' => '0.00', 'tx_date' => '2026-11-01', 'audit_status' => 'Verified'],
                    ['member_id' => 'MEM-002', 'member_name' => 'Ngozi Eze', 'tx_type' => 'Share Capital', 'credit' => '1200.00', 'debit' => '0.00', 'tx_date' => '2026-11-03', 'audit_status' => 'Verified'],
                    ['member_id' => 'MEM-003', 'member_name' => 'Ibrahim Musa', 'tx_type' => 'Loan Disbursement', 'credit' => '0.00', 'debit' => '2500.00', 'tx_date' => '2026-11-05', 'audit_status' => 'Verified'],
                    ['member_id' => 'MEM-004', 'member_name' => 'Folake Adewale', 'tx_type' => 'Loan Repayment', 'credit' => '650.00', 'debit' => '0.00', 'tx_date' => '2026-11-10', 'audit_status' => 'Verified'],
                    ['member_id' => 'MEM-005', 'member_name' => 'Samuel Okon', 'tx_type' => 'Monthly Savings', 'credit' => '500.00', 'debit' => '0.00', 'tx_date' => '2026-11-12', 'audit_status' => 'Pending Audit'],
                    ['member_id' => 'MEM-006', 'member_name' => 'Grace Mensah', 'tx_type' => 'Dividend Payout', 'credit' => '0.00', 'debit' => '320.00', 'tx_date' => '2026-11-15', 'audit_status' => 'Verified'],
                    ['member_id' => 'MEM-007', 'member_name' => 'Kemi Balogun', 'tx_type' => 'Share Capital', 'credit' => '1500.00', 'debit' => '0.00', 'tx_date' => '2026-11-18', 'audit_status' => 'Verified'],
                    ['member_id' => 'MEM-008', 'member_name' => 'Tunde Bakare', 'tx_type' => 'Emergency Withdrawal', 'credit' => '0.00', 'debit' => '450.00', 'tx_date' => '2026-11-20', 'audit_status' => 'Flagged'],
                    ['member_id' => 'MEM-009', 'member_name' => 'Amina Yusuf', 'tx_type' => 'Loan Repayment', 'credit' => '800.00', 'debit' => '0.00', 'tx_date' => '2026-11-22', 'audit_status' => 'Verified'],
                    ['member_id' => 'MEM-010', 'member_name' => 'Peter Obioma', 'tx_type' => 'Monthly Savings', 'credit' => '750.00', 'debit' => '0.00', 'tx_date' => '2026-11-25', 'audit_status' => 'Pending Audit'],
                ],
            ],
            'health_patients' => [
                'id' => 'health_patients',
                'domain' => 'health',
                'domain_config' => ['status_field' => 'status', 'ward_field' => 'ward'],
                'name' => 'Hospital Patient & Ward Roster',
                'description' => 'Centralized ward admissions and patient status tracker replacing shared spreadsheets.',
                'source_filename' => 'ward_admissions_q4.xlsx',
                'fields' => [
                    ['key' => 'patient_id', 'label' => 'Patient ID', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'full_name', 'label' => 'Patient Name', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'ward', 'label' => 'Ward', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'admitted_on', 'label' => 'Admitted Date', 'data_type' => 'date', 'is_required' => true, 'is_display' => true],
                    ['key' => 'bill_estimate', 'label' => 'Est. Bill', 'data_type' => 'currency', 'is_required' => false, 'is_display' => true],
                    ['key' => 'status', 'label' => 'Care Status', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                ],
                'rows' => [
                    ['patient_id' => 'PT-0401', 'full_name' => 'Amara Okafor', 'ward' => 'Cardiology', 'admitted_on' => '2026-11-28', 'bill_estimate' => '1850.00', 'status' => 'Under Observation'],
                    ['patient_id' => 'PT-0402', 'full_name' => 'Daniel Mensah', 'ward' => 'Orthopedics', 'admitted_on' => '2026-11-29', 'bill_estimate' => '2400.00', 'status' => 'In Treatment'],
                    ['patient_id' => 'PT-0403', 'full_name' => 'Elena Rostova', 'ward' => 'General', 'admitted_on' => '2026-11-30', 'bill_estimate' => '620.00', 'status' => 'Ready for Discharge'],
                    ['patient_id' => 'PT-0404', 'full_name' => 'Samuel Adeyemi', 'ward' => 'Pediatrics', 'admitted_on' => '2026-12-01', 'bill_estimate' => '940.00', 'status' => 'In Treatment'],
                    ['patient_id' => 'PT-0405', 'full_name' => 'Grace Chen', 'ward' => 'Cardiology', 'admitted_on' => '2026-12-01', 'bill_estimate' => '3100.00', 'status' => 'Under Observation'],
                    ['patient_id' => 'PT-0406', 'full_name' => 'Marcus Vance', 'ward' => 'General', 'admitted_on' => '2026-12-02', 'bill_estimate' => '510.00', 'status' => 'Discharged'],
                    ['patient_id' => 'PT-0407', 'full_name' => 'Fatima Al-Mansoor', 'ward' => 'Maternity', 'admitted_on' => '2026-12-02', 'bill_estimate' => '1450.00', 'status' => 'In Treatment'],
                    ['patient_id' => 'PT-0408', 'full_name' => 'Lucas Pereira', 'ward' => 'Orthopedics', 'admitted_on' => '2026-12-03', 'bill_estimate' => '2750.00', 'status' => 'Ready for Discharge'],
                    ['patient_id' => 'PT-0409', 'full_name' => 'Nadia Bello', 'ward' => 'Maternity', 'admitted_on' => '2026-12-03', 'bill_estimate' => '1280.00', 'status' => 'Discharged'],
                    ['patient_id' => 'PT-0410', 'full_name' => 'David Kim', 'ward' => 'Pediatrics', 'admitted_on' => '2026-12-04', 'bill_estimate' => '790.00', 'status' => 'Under Observation'],
                ],
            ],
            'hospitality_bookings' => [
                'id' => 'hospitality_bookings',
                'domain' => 'hospitality',
                'domain_config' => ['formula' => 'nights * nightly_rate'],
                'name' => 'Hotel Room & Guest Bookings',
                'description' => 'Live front-desk reservation tracker with stay revenue calculation and check-in status.',
                'source_filename' => 'hotel_bookings_2026.xlsx',
                'fields' => [
                    ['key' => 'booking_ref', 'label' => 'Booking Ref', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'guest_name', 'label' => 'Guest Name', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'room_type', 'label' => 'Room Type', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'nights', 'label' => 'Nights', 'data_type' => 'number', 'is_required' => true, 'is_display' => true],
                    ['key' => 'nightly_rate', 'label' => 'Nightly Rate', 'data_type' => 'currency', 'is_required' => true, 'is_display' => true],
                    ['key' => 'check_in', 'label' => 'Check-In', 'data_type' => 'date', 'is_required' => true, 'is_display' => true],
                    ['key' => 'status', 'label' => 'Booking Status', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                ],
                'rows' => [
                    ['booking_ref' => 'HTL-801', 'guest_name' => 'Clara Dupont', 'room_type' => 'Deluxe Suite', 'nights' => '3', 'nightly_rate' => '220.00', 'check_in' => '2026-12-03', 'status' => 'Checked In'],
                    ['booking_ref' => 'HTL-802', 'guest_name' => 'Tunde Bakare', 'room_type' => 'Standard King', 'nights' => '2', 'nightly_rate' => '140.00', 'check_in' => '2026-12-04', 'status' => 'Confirmed'],
                    ['booking_ref' => 'HTL-803', 'guest_name' => 'Mei-Ling Zhou', 'room_type' => 'Executive Twin', 'nights' => '4', 'nightly_rate' => '175.00', 'check_in' => '2026-12-01', 'status' => 'Checked Out'],
                    ['booking_ref' => 'HTL-804', 'guest_name' => 'Robert Sterling', 'room_type' => 'Deluxe Suite', 'nights' => '5', 'nightly_rate' => '220.00', 'check_in' => '2026-12-04', 'status' => 'Confirmed'],
                    ['booking_ref' => 'HTL-805', 'guest_name' => 'Kofi Boateng', 'room_type' => 'Standard King', 'nights' => '2', 'nightly_rate' => '140.00', 'check_in' => '2026-12-03', 'status' => 'Checked In'],
                    ['booking_ref' => 'HTL-806', 'guest_name' => 'Anna Lindqvist', 'room_type' => 'Executive Twin', 'nights' => '3', 'nightly_rate' => '175.00', 'check_in' => '2026-12-05', 'status' => 'Pending'],
                    ['booking_ref' => 'HTL-807', 'guest_name' => 'Tariq Hassan', 'room_type' => 'Standard King', 'nights' => '1', 'nightly_rate' => '140.00', 'check_in' => '2026-12-02', 'status' => 'Checked Out'],
                    ['booking_ref' => 'HTL-808', 'guest_name' => 'Sophie Martin', 'room_type' => 'Deluxe Suite', 'nights' => '4', 'nightly_rate' => '220.00', 'check_in' => '2026-12-04', 'status' => 'Checked In'],
                    ['booking_ref' => 'HTL-809', 'guest_name' => 'Victor Hugo', 'room_type' => 'Executive Twin', 'nights' => '2', 'nightly_rate' => '175.00', 'check_in' => '2026-12-06', 'status' => 'Pending'],
                    ['booking_ref' => 'HTL-810', 'guest_name' => 'Grace Kelly', 'room_type' => 'Standard King', 'nights' => '3', 'nightly_rate' => '140.00', 'check_in' => '2026-12-04', 'status' => 'Confirmed'],
                ],
            ],
            'realestate_leases' => [
                'id' => 'realestate_leases',
                'domain' => 'realestate',
                'domain_config' => ['formula' => 'monthly_rent - amount_paid'],
                'name' => 'Property Rent & Tenant Ledger',
                'description' => 'Manage tenant units, monthly rent, payments collected, and overdue arrears.',
                'source_filename' => 'property_rent_roll_2026.csv',
                'fields' => [
                    ['key' => 'unit_no', 'label' => 'Unit #', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'tenant_name', 'label' => 'Tenant Name', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'property_name', 'label' => 'Property', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                    ['key' => 'monthly_rent', 'label' => 'Monthly Rent', 'data_type' => 'currency', 'is_required' => true, 'is_display' => true],
                    ['key' => 'amount_paid', 'label' => 'Amount Paid', 'data_type' => 'currency', 'is_required' => true, 'is_display' => true],
                    ['key' => 'due_date', 'label' => 'Due Date', 'data_type' => 'date', 'is_required' => true, 'is_display' => true],
                    ['key' => 'status', 'label' => 'Lease Status', 'data_type' => 'text', 'is_required' => true, 'is_display' => true],
                ],
                'rows' => [
                    ['unit_no' => 'APT-101', 'tenant_name' => 'Chinedu Okafor', 'property_name' => 'Oakwood Heights', 'monthly_rent' => '1200.00', 'amount_paid' => '1200.00', 'due_date' => '2026-12-01', 'status' => 'Paid'],
                    ['unit_no' => 'APT-102', 'tenant_name' => 'Sarah Jenkins', 'property_name' => 'Oakwood Heights', 'monthly_rent' => '1200.00', 'amount_paid' => '600.00', 'due_date' => '2026-12-01', 'status' => 'Partial'],
                    ['unit_no' => 'APT-201', 'tenant_name' => 'Musa Abdullahi', 'property_name' => 'Palm Court', 'monthly_rent' => '1500.00', 'amount_paid' => '1500.00', 'due_date' => '2026-12-01', 'status' => 'Paid'],
                    ['unit_no' => 'APT-202', 'tenant_name' => 'Lilian Chen', 'property_name' => 'Palm Court', 'monthly_rent' => '1500.00', 'amount_paid' => '0.00', 'due_date' => '2026-12-01', 'status' => 'Overdue'],
                    ['unit_no' => 'SHP-01', 'tenant_name' => 'Bistro Express', 'property_name' => 'Central Plaza', 'monthly_rent' => '2400.00', 'amount_paid' => '2400.00', 'due_date' => '2026-12-01', 'status' => 'Paid'],
                    ['unit_no' => 'SHP-02', 'tenant_name' => 'TechFix Studio', 'property_name' => 'Central Plaza', 'monthly_rent' => '2000.00', 'amount_paid' => '1000.00', 'due_date' => '2026-12-01', 'status' => 'Partial'],
                    ['unit_no' => 'APT-103', 'tenant_name' => 'David Morales', 'property_name' => 'Oakwood Heights', 'monthly_rent' => '1200.00', 'amount_paid' => '1200.00', 'due_date' => '2026-12-01', 'status' => 'Paid'],
                    ['unit_no' => 'APT-203', 'tenant_name' => 'Amaka Eze', 'property_name' => 'Palm Court', 'monthly_rent' => '1500.00', 'amount_paid' => '0.00', 'due_date' => '2026-12-01', 'status' => 'Overdue'],
                    ['unit_no' => 'SHP-03', 'tenant_name' => 'City Dental', 'property_name' => 'Central Plaza', 'monthly_rent' => '2600.00', 'amount_paid' => '2600.00', 'due_date' => '2026-12-01', 'status' => 'Paid'],
                    ['unit_no' => 'APT-104', 'tenant_name' => 'Kevin Park', 'property_name' => 'Oakwood Heights', 'monthly_rent' => '1200.00', 'amount_paid' => '1200.00', 'due_date' => '2026-12-01', 'status' => 'Paid'],
                ],
            ],
            default => abort(404, 'Sample template not found.'),
        };
    }
}
