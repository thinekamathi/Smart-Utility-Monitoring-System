
package com.utility.utilitymonitor.controller;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.utility.utilitymonitor.entity.ComplaintAssignment;
import com.utility.utilitymonitor.entity.Outage;
import com.utility.utilitymonitor.entity.ResolutionDetails;
import com.utility.utilitymonitor.repository.ComplaintAssignmentRepository;
import com.utility.utilitymonitor.repository.OutageRepository;
import com.utility.utilitymonitor.repository.ResolutionDetailsRepository;

import jakarta.servlet.http.HttpSession;

@CrossOrigin(
    origins = {
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    },
    allowCredentials = "true"
)
@RestController
@RequestMapping("/api/team")
public class TeamController {

    private final ComplaintAssignmentRepository assignmentRepository;
    private final OutageRepository outageRepository;
    private final ResolutionDetailsRepository resolutionRepository;

    public TeamController(
            ComplaintAssignmentRepository assignmentRepository,
            OutageRepository outageRepository,
            ResolutionDetailsRepository resolutionRepository) {

        this.assignmentRepository = assignmentRepository;
        this.outageRepository = outageRepository;
        this.resolutionRepository = resolutionRepository;
    }

    @GetMapping("/complaints")
    public ResponseEntity<?> getAssignedComplaints(HttpSession session) {

        Long teamId = getTeamId(session);

        if (teamId == null) {
            return unauthorized();
        }

        try {
            List<ComplaintAssignment> assignments =
                    assignmentRepository
                    .findByTeamIdOrderByAssignedAtDesc(teamId);

            List<Map<String, Object>> complaints = new ArrayList<>();

            for (ComplaintAssignment assignment : assignments) {

                Outage outage = assignment.getOutage();

                Map<String, Object> complaint = new LinkedHashMap<>();

                complaint.put("assignmentId", assignment.getId());
                complaint.put("complaintId", outage.getId());
                complaint.put("complaintCode", outage.getComplaintCode());

                complaint.put("contactName", outage.getContactName());
                complaint.put("contactMobile", outage.getContactMobile());

                complaint.put("utilityType", outage.getUtilityType());
                complaint.put("issueType", outage.getIssueType());
                complaint.put("complaintScope", outage.getComplaintScope());
                complaint.put("consumerNumber", outage.getConsumerNumber());

                complaint.put("district", outage.getDistrict());
                complaint.put("pinCode", outage.getPinCode());
                complaint.put("doorNumber", outage.getDoorNumber());
                complaint.put("streetName", outage.getStreetName());
                complaint.put("landmark", outage.getLandmark());
                complaint.put("zoneOrDepot", outage.getZoneOrDepot());

                complaint.put("problemSince", outage.getProblemSince());
                complaint.put("severity", outage.getSeverity());
                complaint.put("affectedHouseholds",
                        outage.getAffectedHouseholds());

                complaint.put("description", outage.getDescription());
                complaint.put("issueDetails", outage.getIssueDetails());

                complaint.put("status", outage.getStatus());
                complaint.put("reportedAt", outage.getReportedAt());
                complaint.put("assignedAt", assignment.getAssignedAt());

                complaint.put("evidenceFileName",
                        outage.getEvidenceFileName());
                complaint.put("evidenceContentType",
                        outage.getEvidenceContentType());

                Optional<ResolutionDetails> resolution =
                        resolutionRepository.findByOutageId(outage.getId());

                if (resolution.isPresent()) {
                    ResolutionDetails details = resolution.get();

                    complaint.put("resolutionDescription",
                            details.getResolutionDescription());
                    complaint.put("proofFileName",
                            details.getProofFileName());
                    complaint.put("resolvedAt",
                            details.getResolvedAt());
                }

                complaints.add(complaint);
            }

            return ResponseEntity.ok(complaints);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of(
                        "message",
                        "Unable to load assigned complaints"
                    ));
        }
    }

    @PutMapping("/complaints/{complaintId}/status")
    public ResponseEntity<?> updateComplaintStatus(
            @PathVariable Long complaintId,
            @RequestBody Map<String, String> request,
            HttpSession session) {

        Long teamId = getTeamId(session);

        if (teamId == null) {
            return unauthorized();
        }

        Optional<ComplaintAssignment> assignmentOptional =
                assignmentRepository.findByOutageId(complaintId);

        if (assignmentOptional.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Assignment not found"));
        }

        ComplaintAssignment assignment = assignmentOptional.get();

        if (!assignment.getTeam().getId().equals(teamId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                        "message",
                        "This complaint is not assigned to your team"
                    ));
        }

        Optional<Outage> outageOptional =
                outageRepository.findById(complaintId);

        if (outageOptional.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Outage outage = outageOptional.get();

        String newStatus = request.get("status");
        String currentStatus = outage.getStatus();

        if ("In Progress".equals(newStatus)
                && "Assigned".equals(currentStatus)) {

            outage.setStatus("In Progress");

        } else {
            return ResponseEntity.badRequest()
                    .body(Map.of(
                        "message",
                        "Only Assigned complaints can be moved to In Progress"
                    ));
        }

        outageRepository.save(outage);

        return ResponseEntity.ok(Map.of(
                "message", "Complaint status updated successfully",
                "complaintId", complaintId,
                "status", outage.getStatus()
        ));
    }

    @PostMapping(
        value = "/complaints/{complaintId}/resolve",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @Transactional
    public ResponseEntity<?> resolveComplaint(
            @PathVariable Long complaintId,

            @RequestParam("resolutionDescription")
            String resolutionDescription,

            @RequestParam("proof")
            MultipartFile proof,

            HttpSession session) {

        Long teamId = getTeamId(session);

        if (teamId == null) {
            return unauthorized();
        }

        Optional<ComplaintAssignment> assignmentOptional =
                assignmentRepository.findByOutageId(complaintId);

        if (assignmentOptional.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Assignment not found"));
        }

        ComplaintAssignment assignment = assignmentOptional.get();

        if (!assignment.getTeam().getId().equals(teamId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                        "message",
                        "This complaint is not assigned to your team"
                    ));
        }

        Optional<Outage> outageOptional =
                outageRepository.findById(complaintId);

        if (outageOptional.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Outage outage = outageOptional.get();

        if (!"In Progress".equals(outage.getStatus())) {
            return ResponseEntity.badRequest()
                    .body(Map.of(
                        "message",
                        "Only In Progress complaints can be resolved"
                    ));
        }

        if (resolutionDescription == null
                || resolutionDescription.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of(
                        "message",
                        "Enter the resolution description"
                    ));
        }

        if (proof == null || proof.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Upload a proof photo"));
        }

        if (proof.getSize() > 10 * 1024 * 1024) {
            return ResponseEntity.badRequest()
                    .body(Map.of(
                        "message",
                        "Proof photo must not exceed 10 MB"
                    ));
        }

        String contentType = proof.getContentType();

        if (contentType == null
                || !(contentType.equals("image/jpeg")
                || contentType.equals("image/png")
                || contentType.equals("image/webp"))) {
            return ResponseEntity.badRequest()
                    .body(Map.of(
                        "message",
                        "Upload JPG, PNG or WEBP proof photos only"
                    ));
        }

        if (resolutionRepository.existsByOutageId(complaintId)) {
            return ResponseEntity.badRequest()
                    .body(Map.of(
                        "message",
                        "Resolution details already submitted"
                    ));
        }

        try {
            ResolutionDetails details = new ResolutionDetails();

            details.setOutage(outage);
            details.setResolutionDescription(
                    resolutionDescription.trim()
            );
            details.setProofFileName(proof.getOriginalFilename());
            details.setProofContentType(contentType);
            details.setProofData(proof.getBytes());
            details.setResolvedAt(LocalDateTime.now());

            resolutionRepository.save(details);

            outage.setStatus("Resolved");
            outageRepository.save(outage);

            return ResponseEntity.ok(Map.of(
                    "message", "Complaint resolved successfully",
                    "complaintId", complaintId,
                    "status", "Resolved"
            ));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of(
                        "message",
                        "Unable to save resolution details"
                    ));
        }
    }

    private Long getTeamId(HttpSession session) {

        Object role = session.getAttribute("role");
        Object teamId = session.getAttribute("teamId");

        if (role == null
                || !"MAINTENANCE_TEAM".equalsIgnoreCase(role.toString())
                || teamId == null) {
            return null;
        }

        try {
            return Long.valueOf(teamId.toString());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private ResponseEntity<?> unauthorized() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("message", "Team login required"));
    }
}
