package com.contacerta.dashboard;

import com.contacerta.common.TransactionType;
import com.contacerta.transaction.Transaction;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface DashboardRepository extends Repository<Transaction, Long> {

    @Query("""
            select new com.contacerta.dashboard.TypeTotal(t.type, sum(t.amount))
            from Transaction t
            where t.userId = :userId and t.date between :start and :end
            group by t.type
            """)
    List<TypeTotal> totalsByType(@Param("userId") Long userId, @Param("start") LocalDate start,
                                 @Param("end") LocalDate end);

    @Query("""
            select new com.contacerta.dashboard.CategoryTotal(c.id, c.name, c.color, sum(t.amount))
            from Transaction t left join t.category c
            where t.userId = :userId and t.type = :type and t.date between :start and :end
            group by c.id, c.name, c.color
            order by sum(t.amount) desc
            """)
    List<CategoryTotal> totalsByCategory(@Param("userId") Long userId, @Param("type") TransactionType type,
                                         @Param("start") LocalDate start, @Param("end") LocalDate end);

    @Query("""
            select new com.contacerta.dashboard.DayTotal(t.date, sum(t.amount))
            from Transaction t
            where t.userId = :userId and t.type = :type and t.date between :start and :end
            group by t.date
            order by t.date
            """)
    List<DayTotal> totalsByDay(@Param("userId") Long userId, @Param("type") TransactionType type,
                               @Param("start") LocalDate start, @Param("end") LocalDate end);

    @Query("""
            select count(t) from Transaction t
            where t.userId = :userId and t.category is null and t.date between :start and :end
            """)
    long countUncategorized(@Param("userId") Long userId, @Param("start") LocalDate start,
                            @Param("end") LocalDate end);
}
