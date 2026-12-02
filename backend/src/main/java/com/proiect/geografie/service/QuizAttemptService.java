package com.proiect.geografie.service;

import com.proiect.geografie.model.QuizAttempt;
import com.proiect.geografie.repository.QuizAttemptRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class QuizAttemptService {

    private final QuizAttemptRepository attemptRepository;

    public QuizAttemptService(QuizAttemptRepository attemptRepository) {
        this.attemptRepository = attemptRepository;
    }

    public QuizAttempt saveAttempt(String username, int score, int totalQuestions, int durationSeconds) {
        double percentage = totalQuestions > 0
                ? Math.round((score * 10000.0) / totalQuestions) / 100.0
                : 0.0;

        QuizAttempt attempt = new QuizAttempt(
                username,
                score,
                totalQuestions,
                percentage,
                Math.max(0, durationSeconds),
                LocalDateTime.now()
        );
        return attemptRepository.save(attempt);
    }

    public List<QuizAttempt> getAttemptsForUser(String username) {
        return attemptRepository.findByUsernameOrderBySubmittedAtDesc(username);
    }

    public List<QuizAttempt> getAllAttempts() {
        return attemptRepository.findAllByOrderBySubmittedAtDesc();
    }
}