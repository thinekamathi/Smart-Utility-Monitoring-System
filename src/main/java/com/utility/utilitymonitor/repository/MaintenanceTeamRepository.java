
package com.utility.utilitymonitor.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.utility.utilitymonitor.entity.MaintenanceTeam;

public interface MaintenanceTeamRepository
        extends JpaRepository<MaintenanceTeam, Long> {

    boolean existsByTeamCodeIgnoreCase(String teamCode);

    List<MaintenanceTeam> findAllByOrderByTeamNameAsc();

    Optional<MaintenanceTeam> findByLoginEmailIgnoreCase(String loginEmail);
}
