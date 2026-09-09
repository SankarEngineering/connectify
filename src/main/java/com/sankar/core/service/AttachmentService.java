package com.sankar.core.service;

import com.sankar.core.dto.ChatDTOs.UploadAttachmentResponse;
import com.sankar.core.entity.Attachment;
import com.sankar.core.entity.Message;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.repository.AttachmentJpaRepository;
import com.sankar.core.repository.MessageJpaRepository;
import com.sankar.core.storage.StorageAdapter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Slf4j
public class AttachmentService {

    private final AttachmentJpaRepository attachmentRepository;
    private final MessageJpaRepository messageRepository;
    private final StorageAdapter storageService;
    private final ThumbnailService thumbnailService;
    private final ChannelRealtimeAccessService channelRealtimeAccessService;

    // Allowed MIME types for attachments
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            // Images
            "image/jpeg", "image/png", "image/gif", "image/webp", "image/svg+xml", "image/bmp", "image/heic", "image/heif",
            // Videos
            "video/mp4", "video/webm", "video/ogg", "video/quicktime", "video/x-msvideo", "video/x-matroska",
            "video/x-m4v", "video/3gpp", "video/3gpp2", "video/mpeg", "video/x-flv", "video/avi",
            // Audio
            "audio/mpeg", "audio/ogg", "audio/wav", "audio/webm", "audio/aac", "audio/mp4", "audio/x-m4a",
            "audio/flac", "audio/x-wav", "audio/mp3",
            // Documents (optional)
            "application/pdf", "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );

    // Max file size: 50MB
    private static final long MAX_FILE_SIZE = 50 * 1024 * 1024;

    @Transactional
    public UploadAttachmentResponse uploadAttachment(Long messageId, MultipartFile file, Long userId) {
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new CommonException(ErrorCode.MESSAGE_NOT_FOUND));
        requireChannelAccess(message.getChannel().getId(), userId);
        return uploadAndSaveAttachment(message, file);
    }

    @Transactional
    public UploadAttachmentResponse uploadPendingAttachment(MultipartFile file, Long tempMessageId) {
        // For pending attachments (before message is created), we create a placeholder
        // The message will be linked later when the actual message is sent
        validateFile(file);

        try (InputStream inputStream = file.getInputStream()) {
            String store = storageService.store(
                    inputStream,
                    file.getOriginalFilename(),
                    file.getContentType(),
                    file.getSize()
            );

            // Create attachment without message (will be linked later)
            Attachment attachment = Attachment.builder()
                    .url(storageService.getPublicUrl(store))
                    .fileName(file.getOriginalFilename())
                    .storageKey(store)
                    .storageType(storageService.getStorageType())
                    .mimeType(file.getContentType())
                    .sizeBytes(file.getSize())
                    .build();

            // We need a message to save the attachment - this is a limitation
            // For now, throw an error - attachments must be uploaded with a message
            throw new CommonException(ErrorCode.VALIDATION_ERROR);

        } catch (IOException e) {
            log.error("Failed to upload attachment", e);
            throw new CommonException(ErrorCode.INTERNAL_ERROR);
        }
    }

    private UploadAttachmentResponse uploadAndSaveAttachment(Message message, MultipartFile file) {
        validateFile(file);

        try {
            // Read file bytes into memory so we can use it multiple times
            byte[] fileBytes = file.getBytes();

            var result = storageService.store(
                    new ByteArrayInputStream(fileBytes),
                    file.getOriginalFilename(),
                    file.getContentType(),
                    file.getSize()
            );

            String thumbnailStorageKey = null;
            String thumbnailUrl = null;

            // Generate thumbnail for video files
            if (file.getContentType() != null && file.getContentType().startsWith("video/")) {
                log.info("Generating thumbnail for video: {}", file.getOriginalFilename());
                try (InputStream thumbnailStream = thumbnailService.generateThumbnail(
                        new ByteArrayInputStream(fileBytes), file.getOriginalFilename())) {
                    if (thumbnailStream != null) {
                        String thumbFileName = "thumb_" + file.getOriginalFilename() + ".jpg";
                        var thumbResult = storageService.store(
                                thumbnailStream,
                                thumbFileName,
                                "image/jpeg",
                                -1 // Unknown size
                        );
                        thumbnailStorageKey = thumbResult;
                        thumbnailUrl = storageService.getPublicUrl(thumbResult);
                        log.info("Generated thumbnail for video: {} -> {}", file.getOriginalFilename(), thumbnailStorageKey);
                    } else {
                        log.warn("Failed to generate thumbnail for video: {}", file.getOriginalFilename());
                    }
                } catch (Exception e) {
                    log.warn("Error generating thumbnail for video: {}", file.getOriginalFilename(), e);
                }
            }

            Attachment attachment = Attachment.builder()
                    .message(message)
                    .url(storageService.getPublicUrl(result))
                    .fileName(file.getOriginalFilename())
                    .storageKey(result)
                    .storageType(storageService.getStorageType())
                    .thumbnailStorageKey(thumbnailStorageKey)
                    .mimeType(file.getContentType())
                    .sizeBytes(file.getSize())
                    .build();

            attachment = attachmentRepository.save(attachment);

            log.info("Uploaded attachment: {} for message: {}", attachment.getId(), message.getId());

            return new UploadAttachmentResponse(
                    attachment.getId(),
                    attachment.getUrl(),
                    thumbnailUrl,
                    attachment.getFileName(),
                    attachment.getMimeType(),
                    attachment.getSizeBytes()
            );
        } catch (IOException e) {
            log.error("Failed to upload attachment", e);
            throw new CommonException(ErrorCode.INTERNAL_ERROR);
        }
    }

    private void validateFile(MultipartFile file) {
        if (file.isEmpty()) {
            log.warn("File validation failed: file is empty");
            throw new CommonException(ErrorCode.VALIDATION_ERROR);
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            log.warn("File validation failed: file size {} exceeds max size {}", file.getSize(), MAX_FILE_SIZE);
            throw new CommonException(ErrorCode.VALIDATION_ERROR);
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_MIME_TYPES.contains(contentType)) {
            log.warn("File validation failed: unsupported content type '{}' for file '{}'", contentType, file.getOriginalFilename());
            throw new CommonException(ErrorCode.VALIDATION_ERROR);
        }

        log.debug("File validation passed: {} ({}, {} bytes)", file.getOriginalFilename(), contentType, file.getSize());
    }

    private void requireChannelAccess(Long channelId, Long userId) {
        if (!channelRealtimeAccessService.canAccessRealtime(userId, channelId)) {
            throw new CommonException(ErrorCode.ACCESS_DENIED);
        }
    }

    @Transactional(readOnly = true)
    public Attachment getAttachment(Long attachmentId, Long userId) {
        Attachment attachment = attachmentRepository.findById(attachmentId)
                .orElseThrow(() -> new CommonException(ErrorCode.NOT_FOUND));
        requireChannelAccess(attachment.getMessage().getChannel().getId(), userId);
        return attachment;
    }

    @Transactional(readOnly = true)
    public List<Attachment> getAttachmentsByMessageId(Long messageId) {
        return attachmentRepository.findByMessageId(messageId);
    }

    public InputStream downloadAttachment(Attachment attachment) {
        return storageService.retrieve(attachment.getStorageKey());
    }

    public InputStream downloadThumbnail(Attachment attachment) {
        if (attachment.getThumbnailStorageKey() == null) {
            return null;
        }
        return storageService.retrieve(attachment.getThumbnailStorageKey());
    }
}

