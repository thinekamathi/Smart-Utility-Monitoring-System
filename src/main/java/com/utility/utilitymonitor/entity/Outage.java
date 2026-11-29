
package com.utility.utilitymonitor.entity;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Lob;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "outages")
public class Outage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String complaintCode;

    @ManyToOne
    @JoinColumn(name = "area_id", nullable = true)
    private Area area;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    private String contactName;

    @Column(length = 15)
    private String contactMobile;

    @Column(nullable = false)
    private String utilityType;

    private String issueType;

    private String complaintScope;

    private String consumerNumber;

    private String district;

    @Column(length = 6)
    private String pinCode;

    private String doorNumber;

    private String streetName;

    private String landmark;

    private String zoneOrDepot;

    private LocalDateTime problemSince;

    private String severity;

    private Integer affectedHouseholds;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(columnDefinition = "TEXT")
    private String issueDetails;

    private String status = "Pending";

    private LocalDateTime reportedAt = LocalDateTime.now();

    private String evidenceFileName;

    private String evidenceContentType;

    @Lob
    @JsonIgnore
    private byte[] evidenceData;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getComplaintCode() {
        return complaintCode;
    }

    public void setComplaintCode(String complaintCode) {
        this.complaintCode = complaintCode;
    }

    public Area getArea() {
        return area;
    }

    public void setArea(Area area) {
        this.area = area;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public String getContactName() {
        return contactName;
    }

    public void setContactName(String contactName) {
        this.contactName = contactName;
    }

    public String getContactMobile() {
        return contactMobile;
    }

    public void setContactMobile(String contactMobile) {
        this.contactMobile = contactMobile;
    }

    public String getUtilityType() {
        return utilityType;
    }

    public void setUtilityType(String utilityType) {
        this.utilityType = utilityType;
    }

    public String getIssueType() {
        return issueType;
    }

    public void setIssueType(String issueType) {
        this.issueType = issueType;
    }

    public String getComplaintScope() {
        return complaintScope;
    }

    public void setComplaintScope(String complaintScope) {
        this.complaintScope = complaintScope;
    }

    public String getConsumerNumber() {
        return consumerNumber;
    }

    public void setConsumerNumber(String consumerNumber) {
        this.consumerNumber = consumerNumber;
    }

    public String getDistrict() {
        return district;
    }

    public void setDistrict(String district) {
        this.district = district;
    }

    public String getPinCode() {
        return pinCode;
    }

    public void setPinCode(String pinCode) {
        this.pinCode = pinCode;
    }

    public String getDoorNumber() {
        return doorNumber;
    }

    public void setDoorNumber(String doorNumber) {
        this.doorNumber = doorNumber;
    }

    public String getStreetName() {
        return streetName;
    }

    public void setStreetName(String streetName) {
        this.streetName = streetName;
    }

    public String getLandmark() {
        return landmark;
    }

    public void setLandmark(String landmark) {
        this.landmark = landmark;
    }

    public String getZoneOrDepot() {
        return zoneOrDepot;
    }

    public void setZoneOrDepot(String zoneOrDepot) {
        this.zoneOrDepot = zoneOrDepot;
    }

    public LocalDateTime getProblemSince() {
        return problemSince;
    }

    public void setProblemSince(LocalDateTime problemSince) {
        this.problemSince = problemSince;
    }

    public String getSeverity() {
        return severity;
    }

    public void setSeverity(String severity) {
        this.severity = severity;
    }

    public Integer getAffectedHouseholds() {
        return affectedHouseholds;
    }

    public void setAffectedHouseholds(Integer affectedHouseholds) {
        this.affectedHouseholds = affectedHouseholds;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getIssueDetails() {
        return issueDetails;
    }

    public void setIssueDetails(String issueDetails) {
        this.issueDetails = issueDetails;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getReportedAt() {
        return reportedAt;
    }

    public void setReportedAt(LocalDateTime reportedAt) {
        this.reportedAt = reportedAt;
    }

    public String getEvidenceFileName() {
        return evidenceFileName;
    }

    public void setEvidenceFileName(String evidenceFileName) {
        this.evidenceFileName = evidenceFileName;
    }

    public String getEvidenceContentType() {
        return evidenceContentType;
    }

    public void setEvidenceContentType(String evidenceContentType) {
        this.evidenceContentType = evidenceContentType;
    }

    public byte[] getEvidenceData() {
        return evidenceData;
    }

    public void setEvidenceData(byte[] evidenceData) {
        this.evidenceData = evidenceData;
    }
}
