package com.sankar.core.controller;

import com.sankar.core.dto.ChatDTOs.UploadAttachmentResponse;
import com.sankar.core.entity.Attachment;
import com.sankar.core.entity.User;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.service.AttachmentService;
import com.sankar.core.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;

@RestController
@RequestMapping("/api/attachments")
@RequiredArgsConstructor
@Tag(name = "Attachments", description = "File attachment operations")
@Slf4j
public class AttachmentController {

    private final AttachmentService attachmentService;
    private final UserService userService;

    @PostMapping("/upload/{messageId}")
    @Operation(summary = "Upload an attachment for a message")
    public ResponseEntity<UploadAttachmentResponse> uploadAttachment(
            @AuthenticationPrincipal OAuth2User principal,
            @PathVariable Long messageId,
            @RequestParam("file") MultipartFile file,
            HttpSession session) {

        getCurrentUser(principal, session); // Verify user is authenticated

        UploadAttachmentResponse response = attachmentService.uploadAttachment(messageId, file);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{attachmentId}")
    @Operation(summary = "Download an attachment")
    public ResponseEntity<InputStreamResource> downloadAttachment(
            @AuthenticationPrincipal OAuth2User principal,
            @PathVariable Long attachmentId,
            HttpSession session) {

        getCurrentUser(principal, session); // Verify user is authenticated

        Attachment attachment = attachmentService.getAttachment(attachmentId);
        InputStream inputStream = attachmentService.downloadAttachment(attachment);

        if (inputStream == null) {
            throw new CommonException(ErrorCode.NOT_FOUND);
        }

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + attachment.getFileName() + "\"")
                .contentType(MediaType.parseMediaType(attachment.getMimeType()))
                .contentLength(attachment.getSizeBytes())
                .body(new InputStreamResource(inputStream));
    }

    @GetMapping("/{attachmentId}/thumbnail")
    @Operation(summary = "Get video thumbnail")
    public ResponseEntity<InputStreamResource> getThumbnail(
            @AuthenticationPrincipal OAuth2User principal,
            @PathVariable Long attachmentId,
            HttpSession session) {

        getCurrentUser(principal, session); // Verify user is authenticated

        Attachment attachment = attachmentService.getAttachment(attachmentId);

        if (!attachment.isVideo() || attachment.getThumbnailStorageKey() == null) {
            throw new CommonException(ErrorCode.NOT_FOUND);
        }

        InputStream inputStream = attachmentService.downloadThumbnail(attachment);

        if (inputStream == null) {
            throw new CommonException(ErrorCode.NOT_FOUND);
        }

        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .cacheControl(org.springframework.http.CacheControl.maxAge(7, java.util.concurrent.TimeUnit.DAYS))
                .body(new InputStreamResource(inputStream));
    }

    @GetMapping("/{year}/{month}/{day}/{filename}")
    @Operation(summary = "Serve attachment by path (for direct URL access)")
    public ResponseEntity<InputStreamResource> serveAttachment(
            @PathVariable String year,
            @PathVariable String month,
            @PathVariable String day,
            @PathVariable String filename) {

        // Construct storage key from path
        String storageKey = year + "/" + month + "/" + day + "/" + filename;

        // For public access, we don't require authentication
        // This allows images to be displayed in chat without auth headers
        // Security is provided by the random UUID in the filename

        // Find attachment by storage key (we'd need to add this method)
        // For now, return 404 - this endpoint is for future use
        throw new CommonException(ErrorCode.NOT_FOUND);
    }

    /**
     * Get current user from either OAuth2 principal or session (for email/password auth).
     */
    private User getCurrentUser(OAuth2User principal, HttpSession session) {
        // First try OAuth2 authentication
        if (principal != null) {
            String oauthId = principal.getName();
            return userService.findByOauthId(oauthId)
                    .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_EXIST));
        }

        // Then try session-based authentication (email/password)
        Long userId = (Long) session.getAttribute("userId");
        if (userId != null) {
            return userService.findById(userId)
                    .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_EXIST));
        }

        throw new CommonException(ErrorCode.USER_NOT_EXIST);
    }
}

