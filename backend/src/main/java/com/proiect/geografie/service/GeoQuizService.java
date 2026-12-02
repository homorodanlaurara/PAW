package com.proiect.geografie.service;

import com.proiect.geografie.model.GeoQuiz;
import com.proiect.geografie.repository.GeoQuizRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class GeoQuizService {

    private final GeoQuizRepository geoQuizRepository;

    public GeoQuizService(GeoQuizRepository geoQuizRepository) {
        this.geoQuizRepository = geoQuizRepository;
    }

    public List<GeoQuiz> getAllQuizzes() {
        return geoQuizRepository.findAll();
    }

    public GeoQuiz saveQuiz(GeoQuiz quiz) {
        return geoQuizRepository.save(quiz);
    }

    public Optional<GeoQuiz> updateQuiz(Long id, GeoQuiz updatedQuiz) {
        return geoQuizRepository.findById(id)
                .map(existing -> {
                    existing.setIntrebare(updatedQuiz.getIntrebare());
                    existing.setOptiuneA(updatedQuiz.getOptiuneA());
                    existing.setOptiuneB(updatedQuiz.getOptiuneB());
                    existing.setOptiuneC(updatedQuiz.getOptiuneC());
                    existing.setOptiuneD(updatedQuiz.getOptiuneD());
                    existing.setRaspunsCorect(updatedQuiz.getRaspunsCorect());
                    existing.setDomeniu(updatedQuiz.getDomeniu());
                    return geoQuizRepository.save(existing);
                });
    }

    public void deleteQuiz(Long id) {
        geoQuizRepository.deleteById(id);
    }
}