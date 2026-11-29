
package com.utility.utilitymonitor.controller;

import java.util.List;
import java.util.Map;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

@RestController
@RequestMapping("/api/locations")
@CrossOrigin(
    origins = {
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    },
    allowCredentials = "true"
)
public class LocationController {

    private final RestClient restClient;

    public LocationController() {
        this.restClient = RestClient.builder()
                .baseUrl("https://nominatim.openstreetmap.org")
                .defaultHeader(
                    HttpHeaders.USER_AGENT,
                    "SmartUtilityMonitor/1.0"
                )
                .build();
    }

    @GetMapping("/search")
    public List<Map<String, Object>> searchLocation(
            @RequestParam String q) {

        if (q == null || q.trim().length() < 3) {
            return List.of();
        }

        String url = UriComponentsBuilder
                .fromPath("/search")
                .queryParam("q", q.trim())
                .queryParam("format", "jsonv2")
                .queryParam("addressdetails", 1)
                .queryParam("limit", 5)
                .build()
                .encode()
                .toUriString();

        return restClient.get()
                .uri(url)
                .retrieve()
                .body(new ParameterizedTypeReference<
                        List<Map<String, Object>>>() {});
    }
}
