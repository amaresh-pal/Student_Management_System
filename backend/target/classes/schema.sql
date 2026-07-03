-- Student Management System - PostgreSQL Schema
-- Run this script to initialize the database

-- Create database (run as superuser)
-- CREATE DATABASE student_management_db;

-- Connect to the database and run:

-- Students Table
CREATE TABLE IF NOT EXISTS students (
    id          BIGSERIAL PRIMARY KEY,
    student_id  VARCHAR(20)  UNIQUE NOT NULL,
    first_name  VARCHAR(50)  NOT NULL,
    last_name   VARCHAR(50)  NOT NULL,
    email       VARCHAR(100) UNIQUE NOT NULL,
    phone       VARCHAR(20),
    date_of_birth DATE,
    gender      VARCHAR(10),
    address     TEXT,
    department  VARCHAR(100),
    course      VARCHAR(100),
    year        INTEGER CHECK (year BETWEEN 1 AND 6),
    gpa         NUMERIC(3,2) CHECK (gpa BETWEEN 0.00 AND 10.00),
    status      VARCHAR(20)  DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE','GRADUATED','SUSPENDED')),
    enrolled_date DATE DEFAULT CURRENT_DATE,
    created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

-- Trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_students_updated_at
    BEFORE UPDATE ON students
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Sample Data
INSERT INTO students (student_id, first_name, last_name, email, phone, date_of_birth, gender, department, course, year, gpa, status) VALUES
('STU001', 'Arjun',    'Sharma',    'arjun.sharma@edu.in',    '9876543210', '2002-05-15', 'Male',   'Computer Science', 'B.Tech CSE', 3, 8.75, 'ACTIVE'),
('STU002', 'Priya',    'Patel',     'priya.patel@edu.in',     '9876543211', '2003-08-22', 'Female', 'Electronics',      'B.Tech ECE', 2, 9.10, 'ACTIVE'),
('STU003', 'Rahul',    'Verma',     'rahul.verma@edu.in',     '9876543212', '2001-11-30', 'Male',   'Mechanical',       'B.Tech ME',  4, 7.50, 'ACTIVE'),
('STU004', 'Sneha',    'Reddy',     'sneha.reddy@edu.in',     '9876543213', '2002-03-18', 'Female', 'Computer Science', 'B.Tech CSE', 3, 9.40, 'ACTIVE'),
('STU005', 'Vikram',   'Singh',     'vikram.singh@edu.in',    '9876543214', '2000-07-04', 'Male',   'Civil',            'B.Tech CE',  4, 6.80, 'INACTIVE'),
('STU006', 'Ananya',   'Krishnan',  'ananya.k@edu.in',        '9876543215', '2003-01-25', 'Female', 'Computer Science', 'M.Tech CSE', 1, 8.20, 'ACTIVE'),
('STU007', 'Rohan',    'Gupta',     'rohan.gupta@edu.in',     '9876543216', '2001-09-12', 'Male',   'Electronics',      'B.Tech ECE', 4, 7.90, 'GRADUATED'),
('STU008', 'Deepika',  'Nair',      'deepika.nair@edu.in',    '9876543217', '2002-06-08', 'Female', 'Mechanical',       'B.Tech ME',  3, 8.00, 'ACTIVE');