
package com.utility.utilitymonitor.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
    name = "complaint_assignments",
    uniqueConstraints = {
        @UniqueConstraint(columnNames = "outage_id")
    }
)
public class ComplaintAssignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "outage_id", nullable = false, unique = true)
    private Outage outage;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "team_id", nullable = false)
    private MaintenanceTeam team;

    @Column(nullable = false)
    private LocalDateTime assignedAt;

    @Column(nullable = false)
    private String assignedByEmail;

    @PrePersist
    public void beforeSave() {
        if (assignedAt == null) {
            assignedAt = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Outage getOutage() {
        return outage;
    }

    public void setOutage(Outage outage) {
        this.outage = outage;
    }

    public MaintenanceTeam getTeam() {
        return team;
    }

    public void setTeam(MaintenanceTeam team) {
        this.team = team;
    }

    public LocalDateTime getAssignedAt() {
        return assignedAt;
    }

    public void setAssignedAt(LocalDateTime assignedAt) {
        this.assignedAt = assignedAt;
    }

    public String getAssignedByEmail() {
        return assignedByEmail;
    }

    public void setAssignedByEmail(String assignedByEmail) {
        this.assignedByEmail = assignedByEmail;
    }
}
