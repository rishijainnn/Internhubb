CREATE DATABASE IF NOT EXISTS interntrack;
USE interntrack;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS skill_gap_analysis;
DROP TABLE IF EXISTS applications;
DROP TABLE IF EXISTS internship_skills;
DROP TABLE IF EXISTS internships;
DROP TABLE IF EXISTS companies;
DROP TABLE IF EXISTS student_skills;
DROP TABLE IF EXISTS skills;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS admins;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE admins (
  admin_id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('super_admin','recruiter','admin') NOT NULL DEFAULT 'admin',
  last_login DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE students (
  student_id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  college VARCHAR(160) NULL,
  branch VARCHAR(80) NULL,
  year_of_study VARCHAR(20) NULL,
  cgpa DECIMAL(3,2) NULL,
  github_url VARCHAR(255) NULL,
  linkedin_url VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE skills (
  skill_id INT AUTO_INCREMENT PRIMARY KEY,
  skill_name VARCHAR(120) NOT NULL UNIQUE,
  category VARCHAR(80) NOT NULL
);

CREATE TABLE student_skills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  skill_id INT NOT NULL,
  proficiency ENUM('beginner','intermediate','advanced','expert') NOT NULL DEFAULT 'beginner',
  years_exp DECIMAL(4,1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_student_skill (student_id, skill_id),
  CONSTRAINT fk_student_skills_student FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
  CONSTRAINT fk_student_skills_skill FOREIGN KEY (skill_id) REFERENCES skills(skill_id) ON DELETE CASCADE
);

CREATE TABLE companies (
  company_id INT AUTO_INCREMENT PRIMARY KEY,
  company_name VARCHAR(160) NOT NULL UNIQUE,
  industry VARCHAR(120) NULL,
  website VARCHAR(255) NULL,
  location VARCHAR(120) NULL,
  description TEXT NULL,
  logo_url VARCHAR(255) NULL,
  added_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_companies_added_by FOREIGN KEY (added_by) REFERENCES admins(admin_id) ON DELETE SET NULL
);

CREATE TABLE internships (
  internship_id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  company_id INT NOT NULL,
  description TEXT NULL,
  location VARCHAR(120) NULL,
  mode ENUM('remote','on-site','hybrid') NOT NULL DEFAULT 'remote',
  duration VARCHAR(60) NULL,
  stipend_min DECIMAL(10,2) NOT NULL DEFAULT 0,
  stipend_max DECIMAL(10,2) NOT NULL DEFAULT 0,
  stipend_type ENUM('paid','unpaid','performance_based') NOT NULL DEFAULT 'paid',
  openings INT NOT NULL DEFAULT 1,
  deadline DATE NOT NULL,
  start_date DATE NULL,
  min_cgpa DECIMAL(3,2) NOT NULL DEFAULT 0,
  eligible_years VARCHAR(80) NULL,
  eligible_branches VARCHAR(160) NULL,
  status ENUM('open','closed','upcoming') NOT NULL DEFAULT 'open',
  posted_by INT NULL,
  posted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_internships_company FOREIGN KEY (company_id) REFERENCES companies(company_id) ON DELETE CASCADE,
  CONSTRAINT fk_internships_posted_by FOREIGN KEY (posted_by) REFERENCES admins(admin_id) ON DELETE SET NULL
);

CREATE TABLE internship_skills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  internship_id INT NOT NULL,
  skill_id INT NOT NULL,
  priority ENUM('mandatory','preferred','bonus') NOT NULL DEFAULT 'preferred',
  min_proficiency ENUM('beginner','intermediate','advanced','expert') NOT NULL DEFAULT 'beginner',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_internship_skill (internship_id, skill_id),
  CONSTRAINT fk_internship_skills_internship FOREIGN KEY (internship_id) REFERENCES internships(internship_id) ON DELETE CASCADE,
  CONSTRAINT fk_internship_skills_skill FOREIGN KEY (skill_id) REFERENCES skills(skill_id) ON DELETE CASCADE
);

CREATE TABLE applications (
  application_id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  internship_id INT NOT NULL,
  cover_letter TEXT NULL,
  gap_score INT NOT NULL DEFAULT 0,
  status ENUM('applied','under_review','shortlisted','rejected','selected') NOT NULL DEFAULT 'applied',
  admin_remarks TEXT NULL,
  reviewed_at DATETIME NULL,
  reviewed_by INT NULL,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_application (student_id, internship_id),
  CONSTRAINT fk_applications_student FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
  CONSTRAINT fk_applications_internship FOREIGN KEY (internship_id) REFERENCES internships(internship_id) ON DELETE CASCADE,
  CONSTRAINT fk_applications_reviewed_by FOREIGN KEY (reviewed_by) REFERENCES admins(admin_id) ON DELETE SET NULL
);

CREATE TABLE skill_gap_analysis (
  analysis_id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  internship_id INT NOT NULL,
  match_score INT NOT NULL DEFAULT 0,
  matched_skills LONGTEXT NULL,
  missing_skills LONGTEXT NULL,
  partial_skills LONGTEXT NULL,
  analysis_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_analysis (student_id, internship_id),
  CONSTRAINT fk_gap_student FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
  CONSTRAINT fk_gap_internship FOREIGN KEY (internship_id) REFERENCES internships(internship_id) ON DELETE CASCADE
);

DELIMITER //
CREATE PROCEDURE compute_gap_score(
  IN p_student_id INT,
  IN p_internship_id INT,
  OUT p_score INT
)
BEGIN
  DECLARE total_required INT DEFAULT 0;
  DECLARE matched_count INT DEFAULT 0;

  SELECT COUNT(*) INTO total_required
  FROM internship_skills
  WHERE internship_id = p_internship_id;

  IF total_required = 0 THEN
    SET p_score = 100;
  ELSE
    SELECT COUNT(DISTINCT ist.skill_id) INTO matched_count
    FROM internship_skills ist
    INNER JOIN student_skills ss
      ON ss.skill_id = ist.skill_id
     AND ss.student_id = p_student_id
    WHERE ist.internship_id = p_internship_id;

    SET p_score = ROUND((matched_count / total_required) * 100);
  END IF;
END//
DELIMITER ;

INSERT INTO skills (skill_name, category) VALUES
('JavaScript', 'Programming'),
('Python', 'Programming'),
('Java', 'Programming'),
('HTML', 'Frontend'),
('CSS', 'Frontend'),
('React', 'Frontend'),
('Node.js', 'Backend'),
('MySQL', 'Database'),
('SQL', 'Database'),
('Git', 'Tools'),
('Data Structures', 'Computer Science'),
('Communication', 'Soft Skills')
ON DUPLICATE KEY UPDATE category = VALUES(category);
