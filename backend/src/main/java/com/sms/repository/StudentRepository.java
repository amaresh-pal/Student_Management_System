package com.sms.repository;

import com.sms.model.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StudentRepository extends JpaRepository<Student, Long> {

    // Find by unique fields
    Optional<Student> findByStudentId(String studentId);
    Optional<Student> findByEmail(String email);

    // Check existence
    boolean existsByStudentId(String studentId);
    boolean existsByEmail(String email);

    // Filter by department / status / year
    List<Student> findByDepartment(String department);
    List<Student> findByStatus(String status);
    List<Student> findByYear(Integer year);
    List<Student> findByDepartmentAndStatus(String department, String status);

    // Full-text search across name, email, studentId, department
    @Query("""
        SELECT s FROM Student s
        WHERE LOWER(s.firstName)  LIKE LOWER(CONCAT('%', :keyword, '%'))
           OR LOWER(s.lastName)   LIKE LOWER(CONCAT('%', :keyword, '%'))
           OR LOWER(s.email)      LIKE LOWER(CONCAT('%', :keyword, '%'))
           OR LOWER(s.studentId)  LIKE LOWER(CONCAT('%', :keyword, '%'))
           OR LOWER(s.department) LIKE LOWER(CONCAT('%', :keyword, '%'))
           OR LOWER(s.course)     LIKE LOWER(CONCAT('%', :keyword, '%'))
        """)
    List<Student> searchStudents(@Param("keyword") String keyword);

    // Statistics queries
    @Query("SELECT COUNT(s) FROM Student s WHERE s.status = :status")
    long countByStatus(@Param("status") String status);

    @Query("SELECT s.department, COUNT(s) FROM Student s GROUP BY s.department ORDER BY COUNT(s) DESC")
    List<Object[]> countByDepartment();

    @Query("SELECT AVG(s.gpa) FROM Student s WHERE s.gpa IS NOT NULL")
    Double averageGpa();
}