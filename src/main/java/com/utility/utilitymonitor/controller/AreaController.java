
package com.utility.utilitymonitor.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import com.utility.utilitymonitor.entity.Area;
import com.utility.utilitymonitor.entity.User;
import com.utility.utilitymonitor.repository.AreaRepository;
import com.utility.utilitymonitor.repository.UserRepository;

import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/areas")
@CrossOrigin(
    origins = {
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    },
    allowCredentials = "true"
)
public class AreaController {

    private final AreaRepository areaRepository;
    private final UserRepository userRepository;

    public AreaController(
            AreaRepository areaRepository,
            UserRepository userRepository) {

        this.areaRepository = areaRepository;
        this.userRepository = userRepository;
    }

    // VIEW AREAS - USER AND ADMIN
    @GetMapping
    public List<Area> getAllAreas(HttpSession session) {

        getLoggedInUser(session);

        return areaRepository.findAll();
    }

    // VIEW SINGLE AREA
    @GetMapping("/{id}")
    public Area getAreaById(
            @PathVariable Long id,
            HttpSession session) {

        getLoggedInUser(session);

        return areaRepository.findById(id)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Area not found"
                    )
                );
    }

    // ADD AREA - ADMIN ONLY
    @PostMapping
    public Area addArea(
            @Valid @RequestBody Area area,
            HttpSession session) {

        requireAdmin(session);

        return areaRepository.save(area);
    }

    // UPDATE AREA - ADMIN ONLY
    @PutMapping("/{id}")
    public Area updateArea(
            @PathVariable Long id,
            @RequestBody Area updatedArea,
            HttpSession session) {

        requireAdmin(session);

        Area existingArea = areaRepository.findById(id)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Area not found"
                    )
                );

        existingArea.setAreaName(updatedArea.getAreaName());
        existingArea.setDistrict(updatedArea.getDistrict());
        existingArea.setAddress(updatedArea.getAddress());
        existingArea.setLatitude(updatedArea.getLatitude());
        existingArea.setLongitude(updatedArea.getLongitude());

        existingArea.setWaterAvailable(
            updatedArea.isWaterAvailable()
        );

        existingArea.setElectricityAvailable(
            updatedArea.isElectricityAvailable()
        );

        return areaRepository.save(existingArea);
    }

    // DELETE AREA - ADMIN ONLY
    @DeleteMapping("/{id}")
    public String deleteArea(
            @PathVariable Long id,
            HttpSession session) {

        requireAdmin(session);

        Area existingArea = areaRepository.findById(id)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Area not found"
                    )
                );

        areaRepository.delete(existingArea);

        return "Area deleted successfully!";
    }

    // GET LOGGED-IN USER
    private User getLoggedInUser(HttpSession session) {

        Object userId = session.getAttribute("userId");

        if (!(userId instanceof Number)) {
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "Please login first"
            );
        }

        return userRepository.findById(((Number) userId).longValue())
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Invalid session"
                    )
                );
    }

    // ADMIN CHECK
    private void requireAdmin(HttpSession session) {

        User user = getLoggedInUser(session);

        if (!"ADMIN".equals(user.getRole())) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN, "Admin access required"
            );
        }
    }
}
