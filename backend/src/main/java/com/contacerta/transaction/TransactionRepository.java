package com.contacerta.transaction;

import com.contacerta.common.TransactionType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface TransactionRepository extends JpaRepository<Transaction, Long>, JpaSpecificationExecutor<Transaction> {

    @Override
    @EntityGraph(attributePaths = "category")
    Page<Transaction> findAll(Specification<Transaction> spec, Pageable pageable);

    @EntityGraph(attributePaths = "category")
    Optional<Transaction> findByIdAndUserId(Long id, Long userId);

    boolean existsByUserIdAndCategoryId(Long userId, Long categoryId);

    long countByUserIdAndCategoryId(Long userId, Long categoryId);

    boolean existsByUserIdAndFingerprint(Long userId, String fingerprint);

    boolean existsByUserIdAndFingerprintAndIdNot(Long userId, String fingerprint, Long id);

    @Query("select t.fingerprint from Transaction t where t.userId = :userId and t.fingerprint in :fingerprints")
    Set<String> findExistingFingerprints(@Param("userId") Long userId,
                                         @Param("fingerprints") Collection<String> fingerprints);

    List<Transaction> findByUserIdAndTypeAndCategoryIsNull(Long userId, TransactionType type);
}
