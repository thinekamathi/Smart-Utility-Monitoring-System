
package com.utility.utilitymonitor.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.utility.utilitymonitor.entity.Outage;

public interface OutageRepository extends JpaRepository<Outage, Long> {

    List<Outage> findByStatus(String status);

    List<Outage> findByUtilityType(String utilityType);

    long countByAreaId(Long areaId);

    // Get complaints reported by a particular user
    List<Outage> findByUserId(Long userId);

    long countByStatus(String status);

    long countByUserIdAndStatus(Long userId, String status);

}
