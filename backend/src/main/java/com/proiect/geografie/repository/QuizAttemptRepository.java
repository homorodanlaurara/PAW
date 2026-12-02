package com.proiect.geografie.repository;

import com.proiect.geografie.model.QuizAttempt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuizAttemptRepository extends JpaRepository<QuizAttempt, Long> {
    List<QuizAttempt> findByUsernameOrderBySubmittedAtDesc(String username);
    List<QuizAttempt> findAllByOrderBySubmittedAtDesc();
}