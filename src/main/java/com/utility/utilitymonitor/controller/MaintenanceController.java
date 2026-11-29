
package com.utility.utilitymonitor.controller;

import java.util.List;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.utility.utilitymonitor.entity.Area;
import com.utility.utilitymonitor.entity.Maintenance;
import com.utility.utilitymonitor.repository.AreaRepository;
import com.utility.utilitymonitor.repository.MaintenanceRepository;

@RestController
@RequestMapping("/api/maintenance")
@CrossOrigin(
    origins = {
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    },
    allowCredentials = "true"
)
public class MaintenanceController {

    private final MaintenanceRepository maintenanceRepository;
    private final AreaRepository areaRepository;

    public MaintenanceController(
            MaintenanceRepository maintenanceRepository,
            AreaRepository areaRepository) {
        this.maintenanceRepository = maintenanceRepository;
        this.areaRepository = areaRepository;
    }

    @GetMapping
    public List<Maintenance> getAllMaintenance() {
        return maintenanceRepository.findAll();
    }

    @PostMapping
    public Maintenance addMaintenance(@RequestBody Maintenance maintenance) {

        Long areaId = maintenance.getArea().getId();

        Area area = areaRepository.findById(areaId)
                .orElseThrow(() -> new RuntimeException("Area not found"));

        maintenance.setArea(area);

        return maintenanceRepository.save(maintenance);
    }


     @PutMapping("/{id}")
     public Maintenance updateMaintenance(
        @PathVariable Long id,
        @RequestBody Maintenance updatedMaintenance) {

        Maintenance existing = maintenanceRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Maintenance not found"));

        existing.setUtilityType(updatedMaintenance.getUtilityType());
        existing.setDescription(updatedMaintenance.getDescription());
        existing.setStartTime(updatedMaintenance.getStartTime());
        existing.setEndTime(updatedMaintenance.getEndTime());
        existing.setStatus(updatedMaintenance.getStatus());

        return maintenanceRepository.save(existing);
    }
    
    
    @DeleteMapping("/{id}")
    public String deleteMaintenance(@PathVariable Long id) {

        Maintenance maintenance = maintenanceRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Maintenance not found"));

        maintenanceRepository.delete(maintenance);

        return "Maintenance deleted successfully!";
    }




}

