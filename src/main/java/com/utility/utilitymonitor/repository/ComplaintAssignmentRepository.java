
package com.utility.utilitymonitor.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.utility.utilitymonitor.entity.ComplaintAssignment;

public interface ComplaintAssignmentRepository
        extends JpaRepository<ComplaintAssignment, Long> {

    Optional<ComplaintAssignment> findByOutageId(Long outageId);

    boolean existsByOutageId(Long outageId);

    List<ComplaintAssignment> findByTeamIdOrderByAssignedAtDesc(Long teamId);
}
