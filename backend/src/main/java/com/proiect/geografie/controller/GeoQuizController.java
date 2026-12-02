package com.proiect.geografie.controller;

import com.proiect.geografie.model.GeoQuiz;
import com.proiect.geografie.service.GeoQuizService;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/quizzes")
@CrossOrigin(origins = "*")
public class GeoQuizController {

    private final GeoQuizService geoQuizService;
    private final SimpMessagingTemplate messagingTemplate;

    public GeoQuizController(GeoQuizService geoQuizService,
                             SimpMessagingTemplate messagingTemplate) {
        this.geoQuizService = geoQuizService;
        this.messagingTemplate = messagingTemplate;
    }

    @GetMapping
    public List<GeoQuiz> getAllQuizzes() {
        return geoQuizService.getAllQuizzes();
    }

    @PostMapping
    public GeoQuiz createQuiz(@RequestBody GeoQuiz quiz) {
        GeoQuiz saved = geoQuizService.saveQuiz(quiz);
        messagingTemplate.convertAndSend("/topic/quizzes", Map.of("type", "CREATED", "id", saved.getId()));
        return saved;
    }

    @PutMapping("/{id}")
    public ResponseEntity<GeoQuiz> updateQuiz(@PathVariable Long id, @RequestBody GeoQuiz updatedQuiz) {
        return geoQuizService.updateQuiz(id, updatedQuiz)
                .map(saved -> {
                    messagingTemplate.convertAndSend("/topic/quizzes", Map.of("type", "UPDATED", "id", saved.getId()));
                    return ResponseEntity.ok(saved);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteQuiz(@PathVariable Long id) {
        geoQuizService.deleteQuiz(id);
        messagingTemplate.convertAndSend("/topic/quizzes", Map.of("type", "DELETED", "id", id));
        return ResponseEntity.noContent().build();
    }
}