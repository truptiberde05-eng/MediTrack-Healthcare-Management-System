-- =====================================================================
-- MediTrack - sample (FICTIONAL) data
--
-- Every block inserts only when its table is empty, so this file is safe
-- to run repeatedly (Spring Boot runs it on every startup).
-- Appointment/encounter/invoice dates are relative to today's date, so the
-- dashboards always show fresh "today" and "last 7 days" data.
--
-- Login accounts are NOT created here. The Java class DemoUserSeeder creates
-- them on first start with BCrypt-hashed passwords (see README -> Demo accounts).
-- =====================================================================

-- Roles ---------------------------------------------------------------
INSERT INTO roles (name) VALUES ('ADMIN'), ('DOCTOR'), ('RECEPTIONIST')
ON CONFLICT (name) DO NOTHING;

-- Doctors -------------------------------------------------------------
-- doctor@meditrack.com is the demo doctor login (matched to the user by e-mail).
INSERT INTO doctors (full_name, email, phone, specialization, qualification, experience_years, availability, status)
SELECT v.full_name, v.email, v.phone, v.specialization, v.qualification, v.experience_years, v.availability, v.status
FROM (VALUES
    ('Dr. Priya Nair',      'doctor@meditrack.com',          '9000000101', 'General Medicine', 'MBBS, MD (Internal Medicine)', 12, 'Mon-Fri 09:00-17:00',     'ACTIVE'),
    ('Dr. Rahul Deshmukh',  'rahul.deshmukh@meditrack.com',  '9000000102', 'Cardiology',       'MBBS, DM (Cardiology)',        15, 'Mon, Wed, Fri 10:00-16:00', 'ACTIVE'),
    ('Dr. Sunita Rao',      'sunita.rao@meditrack.com',      '9000000103', 'Pediatrics',       'MBBS, MD (Pediatrics)',         9, 'Tue-Sat 09:00-15:00',     'ACTIVE'),
    ('Dr. Amit Kulkarni',   'amit.kulkarni@meditrack.com',   '9000000104', 'Orthopedics',      'MBBS, MS (Orthopedics)',       18, 'Mon-Thu 11:00-18:00',     'ACTIVE'),
    ('Dr. Neha Bansal',     'neha.bansal@meditrack.com',     '9000000105', 'Dermatology',      'MBBS, MD (Dermatology)',        7, 'Mon-Sat 10:00-14:00',     'ON_LEAVE')
) AS v(full_name, email, phone, specialization, qualification, experience_years, availability, status)
WHERE NOT EXISTS (SELECT 1 FROM doctors);

-- Patients ------------------------------------------------------------
INSERT INTO patients (first_name, last_name, date_of_birth, gender, phone, email, blood_group, address,
                      emergency_contact_name, emergency_contact_phone, registration_date, status)
SELECT v.first_name, v.last_name, CAST(v.dob AS DATE), v.gender, v.phone, v.email, v.blood_group, v.address,
       v.ec_name, v.ec_phone, CURRENT_DATE - v.reg_days_ago, v.status
FROM (VALUES
    ('Aarav',  'Sharma',   '1990-04-12', 'MALE',   '9000000001', 'aarav.sharma@example.com',  'A+',  '12 Lake View Road, Pune',          'Neha Sharma',     '9000000201', 120, 'ACTIVE'),
    ('Diya',   'Patel',    '1985-09-23', 'FEMALE', '9000000002', 'diya.patel@example.com',    'B+',  '45 Green Park, Pune',              'Kiran Patel',     '9000000202', 200, 'ACTIVE'),
    ('Rohan',  'Mehta',    '1978-01-30', 'MALE',   '9000000003', 'rohan.mehta@example.com',   'O+',  '7 Station Road, Mumbai',           'Anita Mehta',     '9000000203',  90, 'ACTIVE'),
    ('Ananya', 'Iyer',     '1995-06-18', 'FEMALE', '9000000004', 'ananya.iyer@example.com',   'AB+', '23 Hill Street, Nashik',           'Ramesh Iyer',     '9000000204',  60, 'ACTIVE'),
    ('Vikram', 'Singh',    '1968-11-05', 'MALE',   '9000000005', 'vikram.singh@example.com',  'O-',  '88 Civil Lines, Nagpur',           'Seema Singh',     '9000000205', 300, 'ACTIVE'),
    ('Sneha',  'Kulkarni', '2001-03-27', 'FEMALE', '9000000006', 'sneha.kulkarni@example.com','A-',  '5 Garden Colony, Kolhapur',        'Mahesh Kulkarni', '9000000206',  45, 'ACTIVE'),
    ('Arjun',  'Reddy',    '1982-07-14', 'MALE',   '9000000007', 'arjun.reddy@example.com',   'B-',  '19 Tech Park Road, Hyderabad',     'Lakshmi Reddy',   '9000000207',  75, 'ACTIVE'),
    ('Meera',  'Joshi',    '1973-12-09', 'FEMALE', '9000000008', 'meera.joshi@example.com',   'O+',  '31 Temple Street, Satara',         'Vivek Joshi',     '9000000208', 150, 'ACTIVE'),
    ('Kabir',  'Khan',     '2010-02-21', 'MALE',   '9000000009', 'kabir.khan@example.com',    'A+',  '64 Market Lane, Pune',             'Zoya Khan',       '9000000209',  30, 'ACTIVE'),
    ('Ishita', 'Desai',    '1999-08-02', 'FEMALE', '9000000010', 'ishita.desai@example.com',  'B+',  '2 Riverside Apartments, Surat',    'Hardik Desai',    '9000000210',  20, 'ACTIVE'),
    ('Nikhil', 'Verma',    '1991-05-16', 'MALE',   '9000000011', 'nikhil.verma@example.com',  'AB-', '90 Sunrise Avenue, Indore',        'Pooja Verma',     '9000000211',  10, 'ACTIVE'),
    ('Pooja',  'Nair',     '1987-10-29', 'FEMALE', '9000000012', 'pooja.nair@example.com',    'O+',  '14 Palm Grove, Kochi',             'Sanjay Nair',     '9000000212', 400, 'INACTIVE')
) AS v(first_name, last_name, dob, gender, phone, email, blood_group, address, ec_name, ec_phone, reg_days_ago, status)
WHERE NOT EXISTS (SELECT 1 FROM patients);

-- Appointments (day_offset: 0 = today, -1 = yesterday, 2 = in two days ...) -----
INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, reason, notes, status)
SELECT p.id, d.id, CURRENT_DATE + v.day_offset, CAST(v.appt_time AS TIME), v.reason, v.notes, v.status
FROM (VALUES
    -- today
    ('aarav.sharma@example.com',   'doctor@meditrack.com',         0, '09:00', 'Fever and body ache',        NULL,                      'COMPLETED'),
    ('diya.patel@example.com',     'doctor@meditrack.com',         0, '09:30', 'Hypertension follow-up',     'Bring BP diary',          'COMPLETED'),
    ('rohan.mehta@example.com',    'doctor@meditrack.com',         0, '10:00', 'Persistent cough',           NULL,                      'CONFIRMED'),
    ('ananya.iyer@example.com',    'doctor@meditrack.com',         0, '11:30', 'Routine check-up',           NULL,                      'SCHEDULED'),
    ('sneha.kulkarni@example.com', 'doctor@meditrack.com',         0, '15:00', 'Headache for three days',    NULL,                      'SCHEDULED'),
    ('vikram.singh@example.com',   'rahul.deshmukh@meditrack.com', 0, '10:30', 'Chest discomfort',           'Review ECG reports',      'CONFIRMED'),
    -- past
    ('arjun.reddy@example.com',    'doctor@meditrack.com',        -1, '10:00', 'Lower back pain',            NULL,                      'COMPLETED'),
    ('meera.joshi@example.com',    'rahul.deshmukh@meditrack.com',-2, '11:00', 'Palpitations',               NULL,                      'COMPLETED'),
    ('kabir.khan@example.com',     'sunita.rao@meditrack.com',    -3, '09:30', 'Cold and fever',             NULL,                      'COMPLETED'),
    ('nikhil.verma@example.com',   'doctor@meditrack.com',        -5, '09:00', 'Seasonal allergy',           'Patient did not attend',  'NO_SHOW'),
    ('arjun.reddy@example.com',    'amit.kulkarni@meditrack.com', -7, '12:00', 'Knee pain',                  NULL,                      'COMPLETED'),
    ('ishita.desai@example.com',   'doctor@meditrack.com',       -10, '14:00', 'General consultation',       'Cancelled by patient',    'CANCELLED'),
    -- upcoming
    ('aarav.sharma@example.com',   'doctor@meditrack.com',         1, '09:30', 'Follow-up visit',            NULL,                      'SCHEDULED'),
    ('kabir.khan@example.com',     'sunita.rao@meditrack.com',     2, '10:00', 'Fever review',               NULL,                      'CONFIRMED'),
    ('vikram.singh@example.com',   'amit.kulkarni@meditrack.com',  3, '14:00', 'Shoulder pain',              NULL,                      'SCHEDULED'),
    ('meera.joshi@example.com',    'rahul.deshmukh@meditrack.com', 5, '11:00', 'Holter monitor results',     NULL,                      'SCHEDULED')
) AS v(patient_email, doctor_email, day_offset, appt_time, reason, notes, status)
JOIN patients p ON p.email = v.patient_email
JOIN doctors  d ON d.email = v.doctor_email
WHERE NOT EXISTS (SELECT 1 FROM appointments);

-- Encounters (clinical records) ---------------------------------------
INSERT INTO encounters (patient_id, doctor_id, encounter_date, chief_complaint, symptoms, diagnosis,
                        clinical_notes, treatment_plan, prescription_notes, follow_up_date)
SELECT p.id, d.id, CURRENT_DATE + v.day_offset, v.complaint, v.symptoms, v.diagnosis, v.notes, v.plan, v.rx,
       CASE WHEN v.follow_up_offset IS NULL THEN NULL ELSE CURRENT_DATE + v.follow_up_offset END
FROM (VALUES
    ('aarav.sharma@example.com',   'doctor@meditrack.com',         0, 'Fever and body ache',
        'Fever (38.5 C), body ache and mild headache for two days', 'Viral fever',
        'Vitals stable. No signs of bacterial infection.', 'Rest, plenty of fluids, monitor temperature.',
        'Paracetamol as advised (sample note)', 1),
    ('diya.patel@example.com',     'doctor@meditrack.com',         0, 'Hypertension follow-up',
        'No new complaints. Occasional morning headache.', 'Essential hypertension - controlled',
        'BP 126/82. Adherent to medication.', 'Continue current plan, low-salt diet, review in four weeks.',
        'Continue existing medication (sample note)', 28),
    ('arjun.reddy@example.com',    'doctor@meditrack.com',        -1, 'Lower back pain',
        'Dull lower back pain after long hours of sitting', 'Lumbar muscle strain',
        'No neurological deficit. Mild tenderness over lumbar region.', 'Physiotherapy referral, posture correction.',
        'Pain relief as advised (sample note)', 14),
    ('meera.joshi@example.com',    'rahul.deshmukh@meditrack.com',-2, 'Palpitations',
        'Occasional palpitations, no chest pain or breathlessness', 'Benign palpitations - ECG normal',
        'ECG shows normal sinus rhythm.', 'Reduce caffeine. 24-hour Holter monitoring.',
        'None', 5),
    ('kabir.khan@example.com',     'sunita.rao@meditrack.com',    -3, 'Cold and fever',
        'Runny nose and low-grade fever for two days', 'Upper respiratory tract infection',
        'Lungs clear. Throat mildly congested.', 'Fluids, rest, steam inhalation.',
        'Paracetamol syrup as advised (sample note)', 2),
    ('arjun.reddy@example.com',    'amit.kulkarni@meditrack.com', -7, 'Knee pain',
        'Right knee pain while climbing stairs', 'Mild osteoarthritis (right knee)',
        'X-ray shows early joint space narrowing.', 'Strengthening exercises and weight management.',
        'Topical pain relief as advised (sample note)', 30),
    ('vikram.singh@example.com',   'rahul.deshmukh@meditrack.com',-20,'Chest tightness on exertion',
        'Tightness on climbing stairs, relieved by rest', 'Suspected stable angina - under evaluation',
        'Resting ECG normal. Stress test advised.', 'Treadmill stress test, lifestyle changes.',
        'Medication as advised (sample note)', -10)
) AS v(patient_email, doctor_email, day_offset, complaint, symptoms, diagnosis, notes, plan, rx, follow_up_offset)
JOIN patients p ON p.email = v.patient_email
JOIN doctors  d ON d.email = v.doctor_email
WHERE NOT EXISTS (SELECT 1 FROM encounters);

-- Invoices ------------------------------------------------------------
-- appt_offset links the invoice to that patient's appointment on that day (NULL = none).
INSERT INTO invoices (patient_id, appointment_id, consultation_fee, treatment_charges, additional_charges,
                      total_amount, amount_paid, payment_method, payment_status, invoice_date)
SELECT p.id, a.id, v.consultation, v.treatment, v.additional, v.total, v.paid, v.method, v.status,
       CURRENT_DATE + v.day_offset
FROM (VALUES
    ('aarav.sharma@example.com',  'doctor@meditrack.com',          0, 0,  500.00,    0.00, 0.00,  850.00,  850.00, 'UPI',  'PAID'),
    ('diya.patel@example.com',    'doctor@meditrack.com',          0, 0,  500.00,    0.00, 0.00,  500.00,    0.00, NULL,   'PENDING'),
    ('arjun.reddy@example.com',   'doctor@meditrack.com',         -1, -1, 500.00,  800.00, 0.00, 1900.00, 1000.00, 'CASH', 'PARTIALLY_PAID'),
    ('meera.joshi@example.com',   'rahul.deshmukh@meditrack.com', -2, -2, 900.00, 1200.00, 0.00, 2100.00, 2100.00, 'CARD', 'PAID'),
    ('kabir.khan@example.com',    'sunita.rao@meditrack.com',     -3, -3, 600.00,    0.00, 0.00,  600.00,    0.00, NULL,   'PENDING'),
    ('arjun.reddy@example.com',   'amit.kulkarni@meditrack.com',  -7, -7,1000.00,    0.00, 0.00, 2400.00,    0.00, NULL,   'CANCELLED')
) AS v(patient_email, doctor_email, appt_offset, day_offset, consultation, treatment, additional, total, paid, method, status)
JOIN patients p ON p.email = v.patient_email
JOIN doctors  d ON d.email = v.doctor_email
LEFT JOIN appointments a ON a.patient_id = p.id
                        AND a.doctor_id = d.id
                        AND a.appointment_date = CURRENT_DATE + v.appt_offset
WHERE NOT EXISTS (SELECT 1 FROM invoices);

-- Invoice items (extra line items on top of the fixed charges) -------------
-- Totals above already include these items:
--   Aarav 500 + 350 (CBC) = 850 | Arjun(-1) 500 + 800 + 600 (X-ray) = 1900 | Arjun(-7) 1000 + 2*700 = 2400
INSERT INTO invoice_items (invoice_id, description, quantity, unit_price)
SELECT i.id, v.description, v.quantity, v.unit_price
FROM (VALUES
    ('aarav.sharma@example.com',  0, 'Lab test - complete blood count', 1, 350.00),
    ('arjun.reddy@example.com',  -1, 'X-ray - lumbar spine',            1, 600.00),
    ('arjun.reddy@example.com',  -7, 'X-ray - knee (both views)',       2, 700.00)
) AS v(patient_email, day_offset, description, quantity, unit_price)
JOIN patients p ON p.email = v.patient_email
JOIN invoices i ON i.patient_id = p.id AND i.invoice_date = CURRENT_DATE + v.day_offset
WHERE NOT EXISTS (SELECT 1 FROM invoice_items);
