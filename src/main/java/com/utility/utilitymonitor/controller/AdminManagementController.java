
package com.utility.utilitymonitor.controller;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.utility.utilitymonitor.entity.ComplaintAssignment;
import com.utility.utilitymonitor.entity.MaintenanceTeam;
import com.utility.utilitymonitor.entity.Outage;
import com.utility.utilitymonitor.repository.ComplaintAssignmentRepository;
import com.utility.utilitymonitor.repository.MaintenanceTeamRepository;
import com.utility.utilitymonitor.repository.OutageRepository;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(
    origins = {
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    },
    allowCredentials = "true"
)
public class AdminManagementController {

    private final MaintenanceTeamRepository teamRepository;
    private final ComplaintAssignmentRepository assignmentRepository;
    private final OutageRepository outageRepository;

    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();

    public AdminManagementController(
            MaintenanceTeamRepository teamRepository,
            ComplaintAssignmentRepository assignmentRepository,
            OutageRepository outageRepository) {

        this.teamRepository = teamRepository;
        this.assignmentRepository = assignmentRepository;
        this.outageRepository = outageRepository;
    }

    private boolean isAdmin(HttpSession session) {
        return session.getAttribute("userId") != null
                && "ADMIN".equals(session.getAttribute("role"));
    }

    private ResponseEntity<Map<String, Object>> error(
            HttpStatus status, String message) {

        return ResponseEntity.status(status)
                .body(Map.of("message", message));
    }

    @GetMapping("/maintenance-teams")
    public ResponseEntity<?> getTeams(HttpSession session) {

        if (!isAdmin(session)) {
            return error(HttpStatus.FORBIDDEN, "Admin access required.");
        }

        return ResponseEntity.ok(
                teamRepository.findAllByOrderByTeamNameAsc()
        );
    }

    
    @PutMapping("/maintenance-teams/{teamId}/reset-password")
    public ResponseEntity<?> resetTeamPassword(
        @PathVariable Long teamId,
        @RequestBody Map<String, String> request,
        HttpSession session) {

    if (!isAdmin(session)) {
        return error(HttpStatus.FORBIDDEN, "Admin access required.");
    }

    String newPassword = request.get("newPassword");

    if (newPassword == null || newPassword.isBlank()
            || newPassword.length() < 8) {
        return error(HttpStatus.BAD_REQUEST,
                "Password must contain at least 8 characters.");
    }

    MaintenanceTeam team = teamRepository.findById(teamId)
            .orElse(null);

    if (team == null) {
        return error(HttpStatus.NOT_FOUND, "Maintenance team not found.");
    }

    team.setPassword(passwordEncoder.encode(newPassword));
    teamRepository.save(team);

    return ResponseEntity.ok(
            Map.of("message", "Team password reset successfully.")
    );
   }


    
    @PostMapping("/maintenance-teams")
    public ResponseEntity<?> createTeam(
            @RequestBody Map<String, String> request,
            HttpSession session) {

        if (!isAdmin(session)) {
            return error(HttpStatus.FORBIDDEN, "Admin access required.");
        }

        String teamName = request.get("teamName");
        String teamCode = request.get("teamCode");
        String utilityType = request.get("utilityType");
        String phoneNumber = request.get("phoneNumber");
        String loginEmail = request.get("loginEmail");
        String password = request.get("password");

        if (teamName == null || teamName.isBlank()
                || teamCode == null || teamCode.isBlank()
                || utilityType == null || utilityType.isBlank()
                || phoneNumber == null || phoneNumber.isBlank()
                || loginEmail == null || loginEmail.isBlank()
                || password == null || password.isBlank()) {

            return error(HttpStatus.BAD_REQUEST,
                    "Please provide all team and login details.");
        }

        teamName = teamName.trim();
        teamCode = teamCode.trim().toUpperCase();
        utilityType = utilityType.trim();
        phoneNumber = phoneNumber.trim();
        loginEmail = loginEmail.trim().toLowerCase();

        if (!utilityType.equals("Water")
                && !utilityType.equals("Electricity")) {
            return error(HttpStatus.BAD_REQUEST,
                    "Utility type must be Water or Electricity.");
        }

        if (!phoneNumber.matches("^[0-9]{10}$")) {
            return error(HttpStatus.BAD_REQUEST,
                    "Enter a valid 10-digit team phone number.");
        }

        if (!loginEmail.matches("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$")) {
            return error(HttpStatus.BAD_REQUEST,
                    "Please enter a valid login email.");
        }

        if (password.length() < 8) {
            return error(HttpStatus.BAD_REQUEST,
                    "Password must contain at least 8 characters.");
        }

        if (teamRepository.existsByTeamCodeIgnoreCase(teamCode)) {
            return error(HttpStatus.CONFLICT,
                    "This team code already exists.");
        }

        if (teamRepository.findByLoginEmailIgnoreCase(loginEmail).isPresent()) {
            return error(HttpStatus.CONFLICT,
                    "This login email is already registered.");
        }

        MaintenanceTeam team = new MaintenanceTeam();

        team.setTeamName(teamName);
        team.setTeamCode(teamCode);
        team.setUtilityType(utilityType);
        team.setPhoneNumber(phoneNumber);
        team.setLoginEmail(loginEmail);
        team.setPassword(passwordEncoder.encode(password));
        team.setActive(true);

        MaintenanceTeam savedTeam = teamRepository.save(team);

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("message", "Maintenance team created successfully.");
        result.put("id", savedTeam.getId());
        result.put("teamName", savedTeam.getTeamName());
        result.put("teamCode", savedTeam.getTeamCode());
        result.put("utilityType", savedTeam.getUtilityType());
        result.put("phoneNumber", savedTeam.getPhoneNumber());
        result.put("loginEmail", savedTeam.getLoginEmail());
        result.put("active", savedTeam.isActive());

        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    
    // UPDATE MAINTENANCE TEAM
@PutMapping("/maintenance-teams/{teamId}")
public ResponseEntity<?> updateTeam(
        @PathVariable Long teamId,
        @RequestBody Map<String, String> request,
        HttpSession session) {

    if (!isAdmin(session)) {
        return error(HttpStatus.FORBIDDEN, "Admin access required.");
    }

    MaintenanceTeam team = teamRepository.findById(teamId)
            .orElse(null);

    if (team == null) {
        return error(HttpStatus.NOT_FOUND, "Maintenance team not found.");
    }

    String teamName = request.get("teamName");
    String teamCode = request.get("teamCode");
    String utilityType = request.get("utilityType");
    String phoneNumber = request.get("phoneNumber");
    String loginEmail = request.get("loginEmail");

    if (teamName == null || teamName.isBlank()
            || teamCode == null || teamCode.isBlank()
            || utilityType == null || utilityType.isBlank()
            || phoneNumber == null || phoneNumber.isBlank()
            || loginEmail == null || loginEmail.isBlank()) {

        return error(HttpStatus.BAD_REQUEST,
                "Please provide all team details.");
    }

    teamName = teamName.trim();
    teamCode = teamCode.trim().toUpperCase();
    utilityType = utilityType.trim();
    phoneNumber = phoneNumber.trim();
    loginEmail = loginEmail.trim().toLowerCase();

    if (!utilityType.equals("Water")
            && !utilityType.equals("Electricity")) {
        return error(HttpStatus.BAD_REQUEST,
                "Utility type must be Water or Electricity.");
    }

    if (!phoneNumber.matches("^[6-9][0-9]{9}$")) {
        return error(HttpStatus.BAD_REQUEST,
                "Enter a valid 10-digit mobile number.");
    }

    if (!loginEmail.matches("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$")) {
        return error(HttpStatus.BAD_REQUEST,
                "Please enter a valid login email.");
    }


    boolean duplicateCode = false;
    boolean duplicateEmail = false;

    for (MaintenanceTeam other : teamRepository.findAll()) {

    if (!teamId.equals(other.getId())) {

        if (other.getTeamCode().equalsIgnoreCase(teamCode)) {
            duplicateCode = true;
        }

        if (other.getLoginEmail() != null
                && other.getLoginEmail().equalsIgnoreCase(loginEmail)) {
            duplicateEmail = true;
        }
       }
    }
 
    if (duplicateCode) {
    return error(HttpStatus.CONFLICT,
            "This team code already exists.");
    }

    if (duplicateEmail) {
    return error(HttpStatus.CONFLICT,
            "This login email is already registered.");
    }

    team.setTeamName(teamName);
    team.setTeamCode(teamCode);
    team.setUtilityType(utilityType);
    team.setPhoneNumber(phoneNumber);
    team.setLoginEmail(loginEmail);

    teamRepository.save(team);

    return ResponseEntity.ok(
            Map.of("message", "Maintenance team updated successfully.")
    );
}


    // DELETE MAINTENANCE TEAM - SAFE DEACTIVATION
    @DeleteMapping("/maintenance-teams/{teamId}")
    public ResponseEntity<?> deleteTeam(
        @PathVariable Long teamId,
        HttpSession session) {

    if (!isAdmin(session)) {
        return error(HttpStatus.FORBIDDEN, "Admin access required.");
    }

    MaintenanceTeam team = teamRepository.findById(teamId)
            .orElse(null);

    if (team == null) {
        return error(HttpStatus.NOT_FOUND,
                "Maintenance team not found.");
    }

    team.setActive(false);
    teamRepository.save(team);

    return ResponseEntity.ok(
            Map.of("message",
                    "Team deactivated successfully. Complaint history is preserved.")
        );
    }
    

    @PostMapping("/assignments")
    @Transactional
    public ResponseEntity<?> assignComplaint(
            @RequestBody Map<String, Object> request,
            HttpSession session) {

        if (!isAdmin(session)) {
            return error(HttpStatus.FORBIDDEN, "Admin access required.");
        }

        try {
            Long complaintId =
                    Long.valueOf(request.get("complaintId").toString());

            Long teamId =
                    Long.valueOf(request.get("teamId").toString());

            Outage outage = outageRepository.findById(complaintId)
                    .orElse(null);

            if (outage == null) {
                return error(HttpStatus.NOT_FOUND, "Complaint not found.");
            }

            if (!"Pending".equals(outage.getStatus())) {
                return error(HttpStatus.BAD_REQUEST,
                        "Only pending complaints can be assigned.");
            }

            if (assignmentRepository.existsByOutageId(complaintId)) {
                return error(HttpStatus.CONFLICT,
                        "This complaint has already been assigned.");
            }

            MaintenanceTeam team = teamRepository.findById(teamId)
                    .orElse(null);

            if (team == null || !team.isActive()) {
                return error(HttpStatus.NOT_FOUND,
                        "Selected maintenance team is not available.");
            }

            if (!team.getUtilityType().equals(outage.getUtilityType())) {
                return error(HttpStatus.BAD_REQUEST,
                        "Selected team does not match complaint utility type.");
            }

            ComplaintAssignment assignment = new ComplaintAssignment();

            assignment.setOutage(outage);
            assignment.setTeam(team);
            assignment.setAssignedByEmail(
                    String.valueOf(session.getAttribute("email"))
            );

            assignmentRepository.save(assignment);

            outage.setStatus("Assigned");
            outageRepository.save(outage);

            Map<String, Object> teamDetails = new LinkedHashMap<>();

            teamDetails.put("id", team.getId());
            teamDetails.put("teamName", team.getTeamName());
            teamDetails.put("teamCode", team.getTeamCode());
            teamDetails.put("utilityType", team.getUtilityType());
            teamDetails.put("phoneNumber", team.getPhoneNumber());

            Map<String, Object> result = new LinkedHashMap<>();

            result.put("message", "Complaint assigned successfully.");
            result.put("complaintId", outage.getId());
            result.put("complaintCode", outage.getComplaintCode());
            result.put("status", outage.getStatus());
            result.put("team", teamDetails);

            return ResponseEntity.ok(result);

        } catch (NumberFormatException | NullPointerException exception) {
            return error(HttpStatus.BAD_REQUEST,
                    "Invalid complaint ID or team ID.");
        }
    }

    @GetMapping("/assignments/complaint/{complaintId}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getAssignment(
            @PathVariable Long complaintId,
            HttpSession session) {

        if (!isAdmin(session)) {
            return error(HttpStatus.FORBIDDEN, "Admin access required.");
        }

        return assignmentRepository.findByOutageId(complaintId)
                .map(assignment -> {

                    MaintenanceTeam team = assignment.getTeam();

                    Map<String, Object> teamDetails =
                            new LinkedHashMap<>();

                    teamDetails.put("id", team.getId());
                    teamDetails.put("teamName", team.getTeamName());
                    teamDetails.put("teamCode", team.getTeamCode());
                    teamDetails.put("utilityType", team.getUtilityType());
                    teamDetails.put("phoneNumber", team.getPhoneNumber());

                    Map<String, Object> result =
                            new LinkedHashMap<>();

                    result.put("id", assignment.getId());
                    result.put("team", teamDetails);
                    result.put("assignedAt", assignment.getAssignedAt());
                    result.put("assignedByEmail",
                            assignment.getAssignedByEmail());

                    return ResponseEntity.ok(result);
                })
                .orElseGet(() -> error(
                        HttpStatus.NOT_FOUND,
                        "No assignment found for this complaint."
                ));
    }
}
