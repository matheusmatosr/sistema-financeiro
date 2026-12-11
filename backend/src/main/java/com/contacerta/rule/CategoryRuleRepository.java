package com.contacerta.rule;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CategoryRuleRepository extends JpaRepository<CategoryRule, Long> {

    @EntityGraph(attributePaths = "category")
    List<CategoryRule> findByUserIdOrderByPatternAsc(Long userId);

    Optional<CategoryRule> findByUserIdAndPattern(Long userId, String pattern);

    Optional<CategoryRule> findByIdAndUserId(Long id, Long userId);
}
