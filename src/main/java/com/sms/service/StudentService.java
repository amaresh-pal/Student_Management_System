package com.sms.service;

import com.sms.model.Student;
import com.sms.repository.StudentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@Transactional
public class StudentService {

    @Autowired
    private StudentRepository studentRepository;

    // ─── CREATE ────────────────────────────────────────────────────────────────

    public Student createStudent(Student student) {
        if (studentRepository.existsByStudentId(student.getStudentId())) {
            throw new RuntimeException("Student ID already exists: " + student.getStudentId());
        }
        if (studentRepository.existsByEmail(student.getEmail())) {
            throw new RuntimeException("Email already registered: " + student.getEmail());
        }
        return studentRepository.save(student);
    }

    // ─── READ ──────────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<Student> getAllStudents() {
        return studentRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Student getStudentById(Long id) {
        return studentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Student not found with id: " + id));
    }

    @Transactional(readOnly = true)
    public Student getStudentByStudentId(String studentId) {
        return studentRepository.findByStudentId(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found: " + studentId));
    }

    @Transactional(readOnly = true)
    public List<Student> searchStudents(String keyword) {
        if (keyword == null || keyword.isBlank()) return getAllStudents();
        return studentRepository.searchStudents(keyword.trim());
    }

    @Transactional(readOnly = true)
    public List<Student> getStudentsByDepartment(String department) {
        return studentRepository.findByDepartment(department);
    }

    @Transactional(readOnly = true)
    public List<Student> getStudentsByStatus(String status) {
        return studentRepository.findByStatus(status);
    }

    // ─── UPDATE ────────────────────────────────────────────────────────────────

    public Student updateStudent(Long id, Student updatedStudent) {
        Student existing = getStudentById(id);

        // Check email uniqueness (allow same email for same student)
        if (!existing.getEmail().equals(updatedStudent.getEmail())
                && studentRepository.existsByEmail(updatedStudent.getEmail())) {
            throw new RuntimeException("Email already in use: " + updatedStudent.getEmail());
        }

        existing.setFirstName(updatedStudent.getFirstName());
        existing.setLastName(updatedStudent.getLastName());
        existing.setEmail(updatedStudent.getEmail());
        existing.setPhone(updatedStudent.getPhone());
        existing.setDateOfBirth(updatedStudent.getDateOfBirth());
        existing.setGender(updatedStudent.getGender());
        existing.setAddress(updatedStudent.getAddress());
        existing.setDepartment(updatedStudent.getDepartment());
        existing.setCourse(updatedStudent.getCourse());
        existing.setYear(updatedStudent.getYear());
        existing.setGpa(updatedStudent.getGpa());
        existing.setStatus(updatedStudent.getStatus());
        existing.setEnrolledDate(updatedStudent.getEnrolledDate());

        return studentRepository.save(existing);
    }

    // ─── DELETE ────────────────────────────────────────────────────────────────

    public void deleteStudent(Long id) {
        if (!studentRepository.existsById(id)) {
            throw new RuntimeException("Student not found with id: " + id);
        }
        studentRepository.deleteById(id);
    }

    // ─── STATISTICS ────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public Map<String, Object> getStatistics() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalStudents",    studentRepository.count());
        stats.put("activeStudents",   studentRepository.countByStatus("ACTIVE"));
        stats.put("inactiveStudents", studentRepository.countByStatus("INACTIVE"));
        stats.put("graduated",        studentRepository.countByStatus("GRADUATED"));
        stats.put("suspended",        studentRepository.countByStatus("SUSPENDED"));
        stats.put("averageGpa",       studentRepository.averageGpa());

        // Department breakdown
        List<Object[]> deptCounts = studentRepository.countByDepartment();
        Map<String, Long> deptMap = new LinkedHashMap<>();
        for (Object[] row : deptCounts) {
            deptMap.put((String) row[0], (Long) row[1]);
        }
        stats.put("byDepartment", deptMap);
        return stats;
    }
}