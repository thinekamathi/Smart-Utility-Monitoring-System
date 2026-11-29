
package com.utility.utilitymonitor.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.utility.utilitymonitor.entity.ResolutionDetails;

public interface ResolutionDetailsRepository
        extends JpaRepository<ResolutionDetails, Long> {

    Optional<ResolutionDetails> findByOutageId(Long outageId);

    boolean existsByOutageId(Long outageId);
}
