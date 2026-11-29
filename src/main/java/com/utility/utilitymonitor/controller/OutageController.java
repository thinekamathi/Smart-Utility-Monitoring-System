
package com.utility.utilitymonitor.controller;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.utility.utilitymonitor.entity.Outage;
import com.utility.utilitymonitor.entity.User;
import com.utility.utilitymonitor.repository.OutageRepository;
import com.utility.utilitymonitor.repository.UserRepository;

@CrossOrigin(
    origins = {
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    },
    allowCredentials = "true"
)
@RestController
@RequestMapping("/api/outages")
public class OutageController {

    private final OutageRepository outageRepository;
    private final UserRepository userRepository;

    public OutageController(
            OutageRepository outageRepository,
            UserRepository userRepository) {

        this.outageRepository = outageRepository;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<?> getAllOutages(HttpSession session) {

        User user = getLoggedInUser(session);

        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please login first"));
        }

        if ("ADMIN".equalsIgnoreCase(user.getRole())) {
            return ResponseEntity.ok(outageRepository.findAll());
        }

        return ResponseEntity.ok(
                outageRepository.findByUserId(user.getId())
        );
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> createOutage(

            @RequestParam("contactName") String contactName,
            @RequestParam("contactMobile") String contactMobile,

            @RequestParam("utilityType") String utilityType,
            @RequestParam("issueType") String issueType,
            @RequestParam("complaintScope") String complaintScope,

            @RequestParam(value = "consumerNumber", required = false)
            String consumerNumber,

            @RequestParam("district") String district,
            @RequestParam("pinCode") String pinCode,

            @RequestParam(value = "doorNumber", required = false)
            String doorNumber,

            @RequestParam("streetName") String streetName,

            @RequestParam(value = "landmark", required = false)
            String landmark,

            @RequestParam(value = "zoneOrDepot", required = false)
            String zoneOrDepot,

            @RequestParam("problemSince") String problemSince,
            @RequestParam("severity") String severity,

            @RequestParam(value = "affectedHouseholds", required = false)
            String affectedHouseholds,

            @RequestParam("description") String description,

            @RequestParam(value = "issueDetails", required = false)
            String issueDetails,

            @RequestParam(value = "evidence", required = false)
            MultipartFile evidence,

            HttpSession session) {

        try {
            User user = getLoggedInUser(session);

            if (user == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "Please login first"));
            }

            if (contactName == null || contactName.isBlank()) {
                return badRequest("Enter your name");
            }

            if (contactMobile == null ||
                    !contactMobile.matches("^[6-9][0-9]{9}$")) {
                return badRequest("Enter a valid 10-digit mobile number");
            }

            if (!"Water".equalsIgnoreCase(utilityType)
                    && !"Electricity".equalsIgnoreCase(utilityType)) {
                return badRequest("Select Water or Electricity");
            }

            if (issueType == null || issueType.isBlank()) {
                return badRequest("Select the complaint type");
            }

            if (complaintScope == null ||
                    !(complaintScope.equals("Individual House")
                    || complaintScope.equals("Multiple Houses")
                    || complaintScope.equals("Public Street"))) {
                return badRequest("Select who is affected");
            }

            if (district == null || district.isBlank()) {
                return badRequest("Select your district");
            }

            if (pinCode == null || !pinCode.matches("^[1-9][0-9]{5}$")) {
                return badRequest("Enter a valid 6-digit PIN code");
            }

            if (streetName == null || streetName.isBlank()) {
                return badRequest("Enter the street name");
            }

            if (problemSince == null || problemSince.isBlank()) {
                return badRequest("Select when the problem started");
            }

            if (severity == null || severity.isBlank()) {
                return badRequest("Select the impact level");
            }

            if (description == null || description.isBlank()) {
                return badRequest("Describe the problem");
            }

            int households = 1;

            if (affectedHouseholds != null
                    && !affectedHouseholds.isBlank()) {
                households = Integer.parseInt(affectedHouseholds);
            }

            if (households < 1) {
                return badRequest("Affected houses must be at least 1");
            }

            if (evidence != null && !evidence.isEmpty()) {

                if (evidence.getSize() > 10 * 1024 * 1024) {
                    return badRequest("File size must not exceed 10 MB");
                }

                String contentType = evidence.getContentType();

                if (contentType == null ||
                        !(contentType.equals("image/jpeg")
                        || contentType.equals("image/png")
                        || contentType.equals("image/webp")
                        || contentType.equals("video/mp4")
                        || contentType.equals("video/webm"))) {
                    return badRequest(
                        "Upload JPG, PNG, WEBP, MP4 or WEBM files only"
                    );
                }
            }

            Outage outage = new Outage();

            // Account association comes only from the login session.
            outage.setUser(user);

            // Contact details can be edited in the complaint form.
            outage.setContactName(contactName.trim());
            outage.setContactMobile(contactMobile.trim());

            outage.setUtilityType(utilityType);
            outage.setIssueType(issueType);
            outage.setComplaintScope(complaintScope);
            outage.setConsumerNumber(consumerNumber);

            outage.setDistrict(district);
            outage.setPinCode(pinCode);
            outage.setDoorNumber(doorNumber);
            outage.setStreetName(streetName);
            outage.setLandmark(landmark);
            outage.setZoneOrDepot(zoneOrDepot);

            outage.setProblemSince(LocalDateTime.parse(problemSince));
            outage.setSeverity(severity);
            outage.setAffectedHouseholds(households);
            outage.setDescription(description);
            outage.setIssueDetails(issueDetails);

            outage.setStatus("Pending");
            outage.setReportedAt(LocalDateTime.now());

            if (evidence != null && !evidence.isEmpty()) {
                outage.setEvidenceFileName(evidence.getOriginalFilename());
                outage.setEvidenceContentType(evidence.getContentType());
                outage.setEvidenceData(evidence.getBytes());
            }

            Outage saved = outageRepository.save(outage);

            saved.setComplaintCode(
                    "CMP" + String.format("%06d", saved.getId())
            );

            saved = outageRepository.save(saved);

            return ResponseEntity.status(HttpStatus.CREATED).body(saved);

        } catch (NumberFormatException e) {
            return badRequest("Enter a valid number of affected houses");

        } catch (Exception e) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Unable to submit complaint: "
                            + e.getMessage())
            );
        }
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> request,
            HttpSession session) {

        if (!requireAdmin(session)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Admin access required"));
        }

        Optional<Outage> optional = outageRepository.findById(id);

        if (optional.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        String status = request.get("status");

        List<String> validStatuses = List.of(
                "Pending", "Assigned", "In Progress", "Resolved"
        );

        if (status == null || !validStatuses.contains(status)) {
            return badRequest("Invalid complaint status");
        }

        Outage outage = optional.get();
        outage.setStatus(status);

        return ResponseEntity.ok(outageRepository.save(outage));
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<?> getByStatus(
            @PathVariable String status,
            HttpSession session) {

        if (!requireAdmin(session)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Admin access required"));
        }

        return ResponseEntity.ok(outageRepository.findByStatus(status));
    }

    @GetMapping("/type/{utilityType}")
    public ResponseEntity<?> getByUtilityType(
            @PathVariable String utilityType,
            HttpSession session) {

        if (!requireAdmin(session)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Admin access required"));
        }

        return ResponseEntity.ok(
                outageRepository.findByUtilityType(utilityType)
        );
    }

    @GetMapping("/{id}/evidence")
    public ResponseEntity<?> getEvidence(
            @PathVariable Long id,
            HttpSession session) {

        User user = getLoggedInUser(session);

        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please login first"));
        }

        Optional<Outage> optional = outageRepository.findById(id);

        if (optional.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Outage outage = optional.get();

        boolean isAdmin = "ADMIN".equalsIgnoreCase(user.getRole());

        boolean isOwner = outage.getUser() != null
                && outage.getUser().getId().equals(user.getId());

        if (!isAdmin && !isOwner) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Access denied"));
        }

        if (outage.getEvidenceData() == null) {
            return ResponseEntity.notFound().build();
        }

        MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;

        try {
            if (outage.getEvidenceContentType() != null) {
                mediaType = MediaType.parseMediaType(
                        outage.getEvidenceContentType()
                );
            }
        } catch (Exception ignored) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(
                    HttpHeaders.CONTENT_DISPOSITION,
                    "inline; filename=\"evidence\""
                )
                .body(outage.getEvidenceData());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteOutage(
            @PathVariable Long id,
            HttpSession session) {

        if (!requireAdmin(session)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Admin access required"));
        }

        if (!outageRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        outageRepository.deleteById(id);

        return ResponseEntity.ok(
                Map.of("message", "Complaint deleted successfully")
        );
    }

    private ResponseEntity<?> badRequest(String message) {
        return ResponseEntity.badRequest()
                .body(Map.of("message", message));
    }

    private User getLoggedInUser(HttpSession session) {

        Object userId = session.getAttribute("userId");

        if (userId == null) {
            return null;
        }

        return userRepository.findById(
                Long.valueOf(userId.toString())
        ).orElse(null);
    }

    private boolean requireAdmin(HttpSession session) {

        User user = getLoggedInUser(session);

        return user != null
                && "ADMIN".equalsIgnoreCase(user.getRole());
    }
}
