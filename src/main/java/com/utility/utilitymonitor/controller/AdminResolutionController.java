
package com.utility.utilitymonitor.controller;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.utility.utilitymonitor.entity.ResolutionDetails;
import com.utility.utilitymonitor.repository.ResolutionDetailsRepository;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/admin/resolutions")
@CrossOrigin(
    origins = {
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    },
    allowCredentials = "true"
)
public class AdminResolutionController {

    private final ResolutionDetailsRepository resolutionRepository;

    public AdminResolutionController(
            ResolutionDetailsRepository resolutionRepository) {
        this.resolutionRepository = resolutionRepository;
    }

    private boolean isAdmin(HttpSession session) {
        return session.getAttribute("userId") != null
                && "ADMIN".equals(session.getAttribute("role"));
    }

    @GetMapping("/complaint/{complaintId}")
    public ResponseEntity<?> getResolution(
            @PathVariable Long complaintId,
            HttpSession session) {

        if (!isAdmin(session)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Admin access required."));
        }

        return resolutionRepository.findByOutageId(complaintId)
                .map(resolution -> {

                    Map<String, Object> result = new LinkedHashMap<>();

                    result.put("resolutionDescription",
                            resolution.getResolutionDescription());

                    result.put("proofFileName",
                            resolution.getProofFileName());

                    result.put("proofContentType",
                            resolution.getProofContentType());

                    result.put("resolvedAt",
                            resolution.getResolvedAt());

                    result.put("proofUrl",
                            "/api/admin/resolutions/complaint/"
                            + complaintId + "/proof");

                    return ResponseEntity.ok(result);
                })
                .orElseGet(() ->
                    ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of(
                            "message",
                            "Resolution details not found."
                        ))
                );
    }

    @GetMapping("/complaint/{complaintId}/proof")
    public ResponseEntity<?> getProof(
            @PathVariable Long complaintId,
            HttpSession session) {

        if (!isAdmin(session)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Admin access required."));
        }

        ResolutionDetails resolution =
                resolutionRepository.findByOutageId(complaintId)
                        .orElse(null);

        if (resolution == null
                || resolution.getProofData() == null) {
            return ResponseEntity.notFound().build();
        }

        MediaType contentType = MediaType.APPLICATION_OCTET_STREAM;

        if (resolution.getProofContentType() != null) {
            contentType = MediaType.parseMediaType(
                    resolution.getProofContentType());
        }

        return ResponseEntity.ok()
                .contentType(contentType)
                .header(
                    HttpHeaders.CONTENT_DISPOSITION,
                    "inline; filename=\"" +
                    resolution.getProofFileName() + "\""
                )
                .body(resolution.getProofData());
    }
}
