
package com.utility.utilitymonitor.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.utility.utilitymonitor.repository.AreaRepository;
import com.utility.utilitymonitor.repository.OutageRepository;
import com.utility.utilitymonitor.repository.MaintenanceRepository;

import jakarta.servlet.http.HttpSession;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
@CrossOrigin(
    origins = {
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    },
    allowCredentials = "true"
)
public class DashboardController {

    private final AreaRepository areaRepository;
    private final OutageRepository outageRepository;
    private final MaintenanceRepository maintenanceRepository;

    public DashboardController(
            AreaRepository areaRepository,
            OutageRepository outageRepository,
            MaintenanceRepository maintenanceRepository) {

        this.areaRepository = areaRepository;
        this.outageRepository = outageRepository;
        this.maintenanceRepository = maintenanceRepository;
    }

    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getDashboardSummary(
            HttpSession session) {

        Map<String, Object> summary = new HashMap<>();

        Object userIdObject = session.getAttribute("userId");
        Object roleObject = session.getAttribute("role");

        if (roleObject == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(summary);
        }

        String role = roleObject.toString();

        summary.put("totalAreas", areaRepository.count());

        if ("ADMIN".equalsIgnoreCase(role)) {

            summary.put("totalOutages", outageRepository.count());
            summary.put("pendingOutages",
                    outageRepository.countByStatus("Pending"));
            summary.put("assignedOutages",
                    outageRepository.countByStatus("Assigned"));
            summary.put("inProgressOutages",
                    outageRepository.countByStatus("In Progress"));
            summary.put("resolvedOutages",
                    outageRepository.countByStatus("Resolved"));

            summary.put("totalMaintenance",
                    maintenanceRepository.count());

        } else if ("USER".equalsIgnoreCase(role)
                && userIdObject instanceof Number) {

            Long userId = ((Number) userIdObject).longValue();

            summary.put("totalOutages",
                    outageRepository.findByUserId(userId).size());

            summary.put("pendingOutages",
                    outageRepository.countByUserIdAndStatus(
                            userId, "Pending"));

            summary.put("assignedOutages",
                    outageRepository.countByUserIdAndStatus(
                            userId, "Assigned"));

            summary.put("inProgressOutages",
                    outageRepository.countByUserIdAndStatus(
                            userId, "In Progress"));

            summary.put("resolvedOutages",
                    outageRepository.countByUserIdAndStatus(
                            userId, "Resolved"));

            summary.put("totalMaintenance", 0L);

        } else {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(summary);
        }

        return ResponseEntity.ok(summary);
    }

    @GetMapping("/area/{areaId}/outages")
    public Map<String, Long> getAreaOutageSummary(
            @PathVariable Long areaId) {

        Map<String, Long> result = new HashMap<>();

        result.put("areaId", areaId);
        result.put("totalOutages",
                outageRepository.countByAreaId(areaId));

        return result;
    }
}
