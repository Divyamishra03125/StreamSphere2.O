package com.streamsphere.admin.controller;

import com.streamsphere.admin.dto.*;
import com.streamsphere.admin.service.AdminService;
import com.streamsphere.admin.service.MetadataQualityService;
import com.streamsphere.audit.SecurityAuditLogDto;
import com.streamsphere.audit.SecurityAuditService;
import com.streamsphere.auth.service.PasswordRecoveryService;
import com.streamsphere.cast.dto.ActorSummaryDto;
import com.streamsphere.cast.service.CastService;
import com.streamsphere.catalogue.entity.CatalogueSyncLog;
import com.streamsphere.catalogue.service.CatalogueImportService;
import com.streamsphere.common.ApiResponse;
import com.streamsphere.movie.dto.MovieDetailsDto;
import com.streamsphere.series.dto.EpisodeDto;
import com.streamsphere.series.dto.SeasonDto;
import com.streamsphere.series.dto.SeriesDetailsDto;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
@Tag(name = "Admin", description = "Role-protected catalogue CRUD, video asset management, recovery review, and sync operations")
public class AdminController {

    private final AdminService adminService;
    private final MetadataQualityService metadataQualityService;
    private final CastService castService;
    private final PasswordRecoveryService passwordRecoveryService;
    private final SecurityAuditService securityAuditService;

    @PostMapping("/movies")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a movie entry")
    public ApiResponse<MovieDetailsDto> createMovie(@Valid @RequestBody AdminMovieRequest request) {
        return ApiResponse.ok(adminService.createMovie(request));
    }

    @PutMapping("/movies/{id}")
    @Operation(summary = "Update a movie entry")
    public ApiResponse<MovieDetailsDto> updateMovie(
            @PathVariable Long id,
            @Valid @RequestBody AdminMovieRequest request
    ) {
        return ApiResponse.ok(adminService.updateMovie(id, request));
    }

    @DeleteMapping("/movies/{id}")
    @Operation(summary = "Soft delete a movie entry")
    public ApiResponse<Map<String, String>> deleteMovie(@PathVariable Long id) {
        adminService.softDeleteMovie(id);
        return ApiResponse.message("Movie deactivated");
    }

    @PostMapping("/series")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a web series entry")
    public ApiResponse<SeriesDetailsDto> createSeries(@Valid @RequestBody AdminSeriesRequest request) {
        return ApiResponse.ok(adminService.createSeries(request));
    }

    @PutMapping("/series/{id}")
    @Operation(summary = "Update a web series entry")
    public ApiResponse<SeriesDetailsDto> updateSeries(
            @PathVariable Long id,
            @Valid @RequestBody AdminSeriesRequest request
    ) {
        return ApiResponse.ok(adminService.updateSeries(id, request));
    }

    @DeleteMapping("/series/{id}")
    @Operation(summary = "Soft delete a web series entry")
    public ApiResponse<Map<String, String>> deleteSeries(@PathVariable Long id) {
        adminService.softDeleteSeries(id);
        return ApiResponse.message("Web series deactivated");
    }

    @PostMapping("/series/{seriesId}/seasons")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a season under a web series")
    public ApiResponse<SeasonDto> createSeason(
            @PathVariable Long seriesId,
            @Valid @RequestBody AdminSeasonRequest request
    ) {
        return ApiResponse.ok(adminService.createSeason(seriesId, request));
    }

    @PostMapping("/seasons/{seasonId}/episodes")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create an episode under a season")
    public ApiResponse<EpisodeDto> createEpisode(
            @PathVariable Long seasonId,
            @Valid @RequestBody AdminEpisodeRequest request
    ) {
        return ApiResponse.ok(adminService.createEpisode(seasonId, request));
    }

    @PostMapping("/actors")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create an actor entry")
    public ApiResponse<ActorSummaryDto> createActor(@Valid @RequestBody AdminActorRequest request) {
        return ApiResponse.ok(adminService.createActor(request));
    }

    @PutMapping("/actors/{id}")
    @Operation(summary = "Update an actor entry")
    public ApiResponse<ActorSummaryDto> updateActor(
            @PathVariable Long id,
            @Valid @RequestBody AdminActorRequest request
    ) {
        return ApiResponse.ok(adminService.updateActor(id, request));
    }

    @PostMapping("/video-assets")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Register a playable video asset")
    public ApiResponse<VideoAssetDto> createVideoAsset(@Valid @RequestBody AdminVideoAssetRequest request) {
        return ApiResponse.ok(adminService.createVideoAsset(request));
    }

    @PutMapping("/video-assets/{id}")
    @Operation(summary = "Update a video asset")
    public ApiResponse<VideoAssetDto> updateVideoAsset(
            @PathVariable Long id,
            @Valid @RequestBody AdminVideoAssetRequest request
    ) {
        return ApiResponse.ok(adminService.updateVideoAsset(id, request));
    }

    @DeleteMapping("/video-assets/{id}")
    @Operation(summary = "Disable a video asset")
    public ApiResponse<Map<String, String>> deleteVideoAsset(@PathVariable Long id) {
        adminService.deleteVideoAsset(id);
        return ApiResponse.message("Video asset disabled");
    }

    @PostMapping("/catalogue/import")
    @Operation(summary = "Start background TMDB catalogue import job")
    public ApiResponse<CatalogueImportService.ImportJobStatus> importCatalogue(
            @RequestBody(required = false) CatalogueImportRequest request
    ) {
        CatalogueImportRequest effective = request != null ? request : new CatalogueImportRequest(null, "hi", 50);
        return ApiResponse.ok(adminService.triggerCatalogueImport(effective));
    }

    @PostMapping("/catalogue/sync")
    @Operation(summary = "Synchronize bundled verified StreamSphere catalogue")
    public ApiResponse<CatalogueSyncLog> syncCatalogue() {
        return ApiResponse.ok(adminService.syncBundledCatalogue());
    }

    @GetMapping("/catalogue/jobs/{jobId}")
    @Operation(summary = "Check status of a background import job")
    public ApiResponse<CatalogueImportService.ImportJobStatus> getJobStatus(@PathVariable String jobId) {
        return ApiResponse.ok(adminService.getImportJob(jobId));
    }

    @GetMapping("/stats")
    @Operation(summary = "Get comprehensive platform statistics and metadata health counts")
    public ApiResponse<Map<String, Object>> getFullStats() {
        return ApiResponse.ok(metadataQualityService.getFullDashboardStats());
    }

    @GetMapping("/catalogue/stats")
    @Operation(summary = "Get catalogue metrics by content type and language")
    public ApiResponse<AdminStatsDto> getStats() {
        return ApiResponse.ok(adminService.getCatalogueStats());
    }

    @GetMapping({"/catalogue/logs", "/catalogue/sync-logs"})
    @Operation(summary = "Get recent catalogue synchronization logs")
    public ApiResponse<List<CatalogueSyncLog>> getLogs() {
        return ApiResponse.ok(adminService.getSyncLogs());
    }

    @GetMapping("/catalogue/metadata-quality")
    @Operation(summary = "Audit missing posters, backdrops, synopses, actor photos, and sync status")
    public ApiResponse<Map<String, Object>> getMetadataQuality() {
        return ApiResponse.ok(metadataQualityService.getMetadataQualityReport());
    }

    @PostMapping("/catalogue/retry-enrichment")
    @Operation(summary = "Clean placeholder strings and retry TMDB metadata enrichment")
    public ApiResponse<Map<String, Object>> retryEnrichment(
            @RequestParam(defaultValue = "25") int limit
    ) {
        return ApiResponse.ok(metadataQualityService.retryEnrichment(limit));
    }

    @PostMapping("/actors/{id}/refresh")
    @Operation(summary = "Refresh an actor profile & photo from TMDB")
    public ApiResponse<ActorSummaryDto> refreshActor(@PathVariable Long id) {
        return ApiResponse.ok(castService.refreshActorFromTmdb(id));
    }

    @GetMapping({"/recovery-stats", "/password-recovery-stats"})
    @Operation(summary = "Fetch live PostgreSQL recovery request counts by status")
    public ApiResponse<RecoveryStatsDto> getRecoveryStats() {
        return ApiResponse.ok(passwordRecoveryService.getRecoveryStats());
    }

    @GetMapping({"/recovery-requests", "/password-recovery-requests"})
    @Operation(summary = "List admin-assisted password recovery requests without exposing secrets")
    public ApiResponse<List<RecoveryRequestAdminDto>> getRecoveryRequests(
            @RequestParam(required = false) String status
    ) {
        return ApiResponse.ok(passwordRecoveryService.listRecoveryRequests(status));
    }

    @GetMapping({"/recovery-requests/paged", "/password-recovery-requests/paged"})
    @Operation(summary = "Search, filter, sort, and paginate password recovery requests")
    public ApiResponse<RecoveryRequestPageDto> searchRecoveryRequests(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "desc") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ApiResponse.ok(passwordRecoveryService.searchRecoveryRequests(status, search, sort, page, size));
    }

    @GetMapping({"/recovery-requests/{id}", "/password-recovery-requests/{id}"})
    @Operation(summary = "Get recovery request details, history, and audit log entries")
    public ApiResponse<RecoveryRequestDetailDto> getRecoveryRequestDetail(@PathVariable Long id) {
        return ApiResponse.ok(passwordRecoveryService.getRecoveryRequestDetail(id));
    }

    @PostMapping({"/recovery-requests/{id}/approve", "/password-recovery-requests/{id}/approve"})
    @Operation(summary = "Approve a verified password recovery request")
    public ApiResponse<RecoveryRequestAdminDto> approveRecoveryRequest(
            @PathVariable Long id,
            Authentication authentication
    ) {
        return ApiResponse.ok(passwordRecoveryService.approveRecoveryRequest(id, authentication.getName()));
    }

    @PostMapping({"/recovery-requests/{id}/reject", "/password-recovery-requests/{id}/reject"})
    @Operation(summary = "Reject a password recovery request with mandatory reason")
    public ApiResponse<RecoveryRequestAdminDto> rejectRecoveryRequest(
            @PathVariable Long id,
            @Valid @RequestBody RecoveryRejectRequest request,
            Authentication authentication
    ) {
        return ApiResponse.ok(passwordRecoveryService.rejectRecoveryRequest(
                id, authentication.getName(), request.reason()));
    }

    @GetMapping("/users")
    @Operation(summary = "List non-sensitive StreamSphere user accounts for User Management")
    public ApiResponse<List<AdminUserDto>> getUsers() {
        return ApiResponse.ok(passwordRecoveryService.listUsersForAdmin());
    }

    @GetMapping("/audit-logs")
    @Operation(summary = "View administrative password recovery audit logs")
    public ApiResponse<List<AdminAuditLogDto>> getAuditLogs() {
        return ApiResponse.ok(passwordRecoveryService.listAuditLogs());
    }

    @GetMapping("/security-audit-logs")
    @Operation(summary = "View security audit logs without exposing secrets")
    public ApiResponse<List<SecurityAuditLogDto>> getSecurityAuditLogs() {
        return ApiResponse.ok(securityAuditService.listRecent());
    }
}
