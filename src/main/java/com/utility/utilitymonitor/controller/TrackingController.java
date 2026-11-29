
package com.utility.utilitymonitor.controller;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import com.utility.utilitymonitor.entity.Outage;
import com.utility.utilitymonitor.entity.ComplaintAssignment;
import com.utility.utilitymonitor.entity.MaintenanceTeam;
import com.utility.utilitymonitor.entity.ResolutionDetails;

import com.utility.utilitymonitor.repository.OutageRepository;
import com.utility.utilitymonitor.repository.ComplaintAssignmentRepository;
import com.utility.utilitymonitor.repository.ResolutionDetailsRepository;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/tracking/complaints")
@CrossOrigin(
    origins = {
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    },
    allowCredentials = "true"
)
public class TrackingController {

    private final OutageRepository outageRepository;
    private final ComplaintAssignmentRepository assignmentRepository;
    private final ResolutionDetailsRepository resolutionRepository;

    public TrackingController(
            OutageRepository outageRepository,
            ComplaintAssignmentRepository assignmentRepository,
            ResolutionDetailsRepository resolutionRepository) {

        this.outageRepository = outageRepository;
        this.assignmentRepository = assignmentRepository;
        this.resolutionRepository = resolutionRepository;
    }

    private boolean isUser(HttpSession session) {
        return session.getAttribute("userId") != null
                && "USER".equals(session.getAttribute("role"));
    }

    private boolean ownsComplaint(Outage outage, HttpSession session) {
        if (outage.getUser() == null) {
            return false;
        }

        String sessionUserId =
                String.valueOf(session.getAttribute("userId"));

        return String.valueOf(outage.getUser().getId())
                .equals(sessionUserId);
    }

    private ResponseEntity<?> error(
            HttpStatus status, String message) {

        return ResponseEntity.status(status)
                .body(Map.of("message", message));
    }

    // GET USER'S COMPLAINT DETAILS, TEAM AND RESOLUTION
    @GetMapping("/{complaintId}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getTrackingDetails(
            @PathVariable Long complaintId,
            HttpSession session) {

        if (!isUser(session)) {
            return error(
                    HttpStatus.FORBIDDEN,
                    "User login required."
            );
        }

        Outage outage = outageRepository.findById(complaintId)
                .orElse(null);

        if (outage == null) {
            return error(
                    HttpStatus.NOT_FOUND,
                    "Complaint not found."
            );
        }

        if (!ownsComplaint(outage, session)) {
            return error(
                    HttpStatus.FORBIDDEN,
                    "You cannot view this complaint."
            );
        }

        Map<String, Object> result = new LinkedHashMap<>();

        // Assigned maintenance team details
        assignmentRepository.findByOutageId(complaintId)
                .ifPresent(assignment -> {

                    MaintenanceTeam team = assignment.getTeam();

                    Map<String, Object> teamDetails =
                            new LinkedHashMap<>();

                    teamDetails.put("teamName", team.getTeamName());
                    teamDetails.put("teamCode", team.getTeamCode());
                    teamDetails.put("utilityType", team.getUtilityType());
                    teamDetails.put("phoneNumber", team.getPhoneNumber());

                    result.put("team", teamDetails);
                });

        // Resolution details only after complaint is resolved
        if ("Resolved".equalsIgnoreCase(outage.getStatus())) {

            resolutionRepository.findByOutageId(complaintId)
                    .ifPresent(resolution -> {

                        Map<String, Object> resolutionDetails =
                                new LinkedHashMap<>();

                        resolutionDetails.put(
                                "resolutionDescription",
                                resolution.getResolutionDescription()
                        );

                        resolutionDetails.put(
                                "resolvedAt",
                                resolution.getResolvedAt()
                        );

                        resolutionDetails.put(
                                "proofUrl",
                                "/tracking/complaints/"
                                        + complaintId + "/proof"
                        );

                        result.put("resolution", resolutionDetails);
                    });
        }

        return ResponseEntity.ok(result);
    }

    // GET RESOLUTION PROOF IMAGE
    @GetMapping("/{complaintId}/proof")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getResolutionProof(
            @PathVariable Long complaintId,
            HttpSession session) {

        if (!isUser(session)) {
            return error(
                    HttpStatus.FORBIDDEN,
                    "User login required."
            );
        }

        Outage outage = outageRepository.findById(complaintId)
                .orElse(null);

        if (outage == null) {
            return error(
                    HttpStatus.NOT_FOUND,
                    "Complaint not found."
            );
        }

        if (!ownsComplaint(outage, session)) {
            return error(
                    HttpStatus.FORBIDDEN,
                    "You cannot view this proof."
            );
        }

        if (!"Resolved".equalsIgnoreCase(outage.getStatus())) {
            return error(
                    HttpStatus.BAD_REQUEST,
                    "Resolution proof is available only after resolution."
            );
        }

        ResolutionDetails resolution =
                resolutionRepository.findByOutageId(complaintId)
                        .orElse(null);

        if (resolution == null || resolution.getProofData() == null) {
            return error(
                    HttpStatus.NOT_FOUND,
                    "Resolution proof not found."
            );
        }

        MediaType contentType;

        try {
            contentType = MediaType.parseMediaType(
                    resolution.getProofContentType()
            );
        } catch (Exception exception) {
            contentType = MediaType.APPLICATION_OCTET_STREAM;
        }

        return ResponseEntity.ok()
                .contentType(contentType)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=\""
                                + resolution.getProofFileName() + "\""
                )
                .body(resolution.getProofData());
    }
}
