package com.sankar.core.controller;

import com.sankar.core.dto.ChatDTOs.UploadAttachmentResponse;
import com.sankar.core.entity.Attachment;
import com.sankar.core.entity.User;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.service.AttachmentService;
import com.sankar.core.service.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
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
    private final CurrentUserService currentUserService;

    @PostMapping("/upload/{messageId}")
    @Operation(summary = "Upload an attachment for a message")
    public ResponseEntity<UploadAttachmentResponse> uploadAttachment(
            @PathVariable Long messageId,
            @RequestParam("file") MultipartFile file) {
        User user = currentUserService.requireVerifiedUser();
        return ResponseEntity.ok(attachmentService.uploadAttachment(messageId, file, user.getId()));
    }

    @GetMapping("/{attachmentId}")
    @Operation(summary = "Download an attachment")
    public ResponseEntity<InputStreamResource> downloadAttachment(@PathVariable Long attachmentId) {
        User user = currentUserService.requireVerifiedUser();
        Attachment attachment = attachmentService.getAttachment(attachmentId, user.getId());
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
    public ResponseEntity<InputStreamResource> getThumbnail(@PathVariable Long attachmentId) {
        User user = currentUserService.requireVerifiedUser();
        Attachment attachment = attachmentService.getAttachment(attachmentId, user.getId());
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
}
