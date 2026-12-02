package com.proiect.geografie.controller;

import com.proiect.geografie.model.QuizAttempt;
import com.proiect.geografie.service.QuizAttemptService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/attempts")
public class QuizAttemptController {

    private final QuizAttemptService attemptService;

    public QuizAttemptController(QuizAttemptService attemptService) {
        this.attemptService = attemptService;
    }

    public record AttemptRequest(int score, int totalQuestions, int durationSeconds) {}

    @PostMapping
    public ResponseEntity<QuizAttempt> createAttempt(@RequestBody AttemptRequest request, Authentication auth) {
        String username = auth != null ? auth.getName() : "anonim";
        QuizAttempt saved = attemptService.saveAttempt(
                username,
                request.score(),
                request.totalQuestions(),
                request.durationSeconds()
        );
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/me")
    public ResponseEntity<List<QuizAttempt>> getMyAttempts(Authentication auth) {
        String username = auth != null ? auth.getName() : "anonim";
        return ResponseEntity.ok(attemptService.getAttemptsForUser(username));
    }

    @GetMapping
    public ResponseEntity<?> getAllAttempts(Authentication auth) {
        boolean isAdmin = auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        if (!isAdmin) {
            return ResponseEntity.status(403).body(Map.of("message", "Acces permis doar profesorului (ADMIN)."));
        }
        return ResponseEntity.ok(attemptService.getAllAttempts());
    }
}