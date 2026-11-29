
package com.utility.utilitymonitor.controller;

import java.util.Map;

import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

import com.utility.utilitymonitor.entity.User;
import com.utility.utilitymonitor.entity.MaintenanceTeam;
import com.utility.utilitymonitor.repository.UserRepository;
import com.utility.utilitymonitor.repository.MaintenanceTeamRepository;

@CrossOrigin(
    origins = {
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    },
    allowCredentials = "true"
)
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final MaintenanceTeamRepository teamRepository;

    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();

    public AuthController(
            UserRepository userRepository,
            MaintenanceTeamRepository teamRepository) {

        this.userRepository = userRepository;
        this.teamRepository = teamRepository;
    }

    // USER REGISTRATION

    @PostMapping("/register")
    public Map<String, Object> register(
            @RequestBody Map<String, String> request) {

        String fullName = request.get("fullName");
        String mobileNumber = request.get("mobileNumber");
        String email = request.get("email");
        String password = request.get("password");

        if (fullName == null || fullName.isBlank()
                || mobileNumber == null
                || !mobileNumber.matches("^[6-9][0-9]{9}$")
                || email == null || email.isBlank()
                || password == null || password.length() < 8) {

            throw new IllegalArgumentException(
                "Enter valid details. Mobile number must contain 10 digits and password must have at least 8 characters."
            );
        }

        email = email.trim().toLowerCase();

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException(
                "Email already registered"
            );
        }

        User user = new User();

        user.setFullName(fullName.trim());
        user.setMobileNumber(mobileNumber);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        user.setRole("USER");

        User savedUser = userRepository.save(user);

        return Map.of(
            "message", "Registration successful",
            "userId", savedUser.getId(),
            "fullName", savedUser.getFullName(),
            "mobileNumber", savedUser.getMobileNumber(),
            "email", savedUser.getEmail(),
            "role", savedUser.getRole()
        );
    }

    // USER / ADMIN LOGIN

    @PostMapping("/login")
    public Map<String, Object> login(
            @RequestBody Map<String, String> request,
            HttpSession session) {

        String email = request.get("email");
        String password = request.get("password");

        if (email == null || password == null) {
            throw new IllegalArgumentException(
                "Email and password are required"
            );
        }

        User user = userRepository
            .findByEmail(email.trim().toLowerCase())
            .orElseThrow(() ->
                new IllegalArgumentException(
                    "Invalid email or password"
                )
            );

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new IllegalArgumentException(
                "Invalid email or password"
            );
        }

        session.setAttribute("userId", user.getId());
        session.setAttribute("fullName", user.getFullName());
        session.setAttribute("mobileNumber", user.getMobileNumber());
        session.setAttribute("email", user.getEmail());
        session.setAttribute("role", user.getRole());

        return Map.of(
            "message", "Login successful",
            "userId", user.getId(),
            "fullName", user.getFullName(),
            "mobileNumber", user.getMobileNumber() == null ? "" : user.getMobileNumber(),
            "email", user.getEmail(),
            "role", user.getRole()
        );
    }

    // MAINTENANCE TEAM LOGIN

    @PostMapping("/team-login")
    public ResponseEntity<?> teamLogin(
            @RequestBody Map<String, String> request,
            HttpSession session) {

        String email = request.get("email");
        String password = request.get("password");

        if (email == null || email.isBlank()
                || password == null || password.isBlank()) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message",
                            "Email and password are required."));
        }

        MaintenanceTeam team = teamRepository
                .findByLoginEmailIgnoreCase(email.trim())
                .orElse(null);

        if (team == null || team.getPassword() == null
                || !passwordEncoder.matches(password, team.getPassword())) {

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message",
                            "Invalid email or password."));
        }

        if (!team.isActive()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message",
                            "This maintenance team is inactive."));
        }

        session.setAttribute("teamId", team.getId());
        session.setAttribute("teamName", team.getTeamName());
        session.setAttribute("teamCode", team.getTeamCode());
        session.setAttribute("utilityType", team.getUtilityType());
        session.setAttribute("email", team.getLoginEmail());
        session.setAttribute("role", "MAINTENANCE_TEAM");

        return ResponseEntity.ok(Map.of(
                "message", "Team login successful.",
                "teamId", team.getId(),
                "teamName", team.getTeamName(),
                "teamCode", team.getTeamCode(),
                "utilityType", team.getUtilityType(),
                "email", team.getLoginEmail(),
                "role", "MAINTENANCE_TEAM"
        ));
    }

    // CHECK MAINTENANCE TEAM SESSION

    @GetMapping("/team/me")
    public ResponseEntity<?> getCurrentTeam(
            HttpSession session) {

        if (session.getAttribute("teamId") == null
                || !"MAINTENANCE_TEAM".equals(
                        session.getAttribute("role"))) {

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message",
                            "Please login as a maintenance team."));
        }

        return ResponseEntity.ok(Map.of(
                "teamId", session.getAttribute("teamId"),
                "teamName", session.getAttribute("teamName"),
                "teamCode", session.getAttribute("teamCode"),
                "utilityType", session.getAttribute("utilityType"),
                "email", session.getAttribute("email"),
                "role", session.getAttribute("role")
        ));
    }

    // CHECK USER / ADMIN SESSION

    @GetMapping("/me")
    public Map<String, Object> getCurrentUser(
            HttpSession session) {

        Object userId = session.getAttribute("userId");

        if (userId == null) {
            throw new IllegalArgumentException(
                "Please login first"
            );
        }

        return Map.of(
            "userId", userId,
            "fullName", session.getAttribute("fullName"),
            "mobileNumber",
            session.getAttribute("mobileNumber") == null
                ? ""
                : session.getAttribute("mobileNumber"),
            "email", session.getAttribute("email"),
            "role", session.getAttribute("role")
        );
    }

    // LOGOUT

    @PostMapping("/logout")
    public Map<String, String> logout(
            HttpSession session) {

        session.invalidate();

        return Map.of(
            "message", "Logout successful"
        );
    }
}
