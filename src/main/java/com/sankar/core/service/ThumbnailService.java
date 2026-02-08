package com.sankar.core.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

/**
 * Service for generating video thumbnails using FFmpeg.
 */
@Service
@Slf4j
public class ThumbnailService {

    @Value("${thumbnail.ffmpeg.path:ffmpeg}")
    private String ffmpegPath;

    @Value("${thumbnail.ffmpeg.timeout:30}")
    private int ffmpegTimeout;

    /**
     * Generate a thumbnail from a video file.
     * 
     * @param videoInputStream The video input stream
     * @param originalFileName The original file name (for extension detection)
     * @return InputStream of the generated thumbnail (JPEG), or null if generation fails
     */
    public InputStream generateThumbnail(InputStream videoInputStream, String originalFileName) {
        Path tempVideoFile = null;
        Path tempThumbnailFile = null;
        
        try {
            // Create temp files
            String extension = getExtension(originalFileName);
            tempVideoFile = Files.createTempFile("video_", extension);
            tempThumbnailFile = Files.createTempFile("thumb_", ".jpg");
            
            // Write video to temp file
            Files.copy(videoInputStream, tempVideoFile, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
            
            // Generate thumbnail using FFmpeg
            // Extract frame at 1 second (or first frame if video is shorter)
            ProcessBuilder pb = new ProcessBuilder(
                    ffmpegPath,
                    "-i", tempVideoFile.toString(),
                    "-ss", "00:00:01",           // Seek to 1 second
                    "-vframes", "1",              // Extract 1 frame
                    "-vf", "scale=320:-1",        // Scale to 320px width, maintain aspect ratio
                    "-q:v", "2",                  // High quality JPEG
                    "-y",                         // Overwrite output
                    tempThumbnailFile.toString()
            );
            
            pb.redirectErrorStream(true);
            Process process = pb.start();
            
            // Read output for debugging
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream()))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    log.debug("FFmpeg: {}", line);
                }
            }
            
            boolean completed = process.waitFor(ffmpegTimeout, TimeUnit.SECONDS);
            
            if (!completed) {
                process.destroyForcibly();
                log.error("FFmpeg thumbnail generation timed out for: {}", originalFileName);
                return null;
            }
            
            if (process.exitValue() != 0) {
                log.error("FFmpeg thumbnail generation failed with exit code {} for: {}", 
                        process.exitValue(), originalFileName);
                return null;
            }
            
            // Check if thumbnail was created
            if (!Files.exists(tempThumbnailFile) || Files.size(tempThumbnailFile) == 0) {
                log.error("FFmpeg did not create thumbnail for: {}", originalFileName);
                return null;
            }
            
            // Read thumbnail into memory and return
            byte[] thumbnailBytes = Files.readAllBytes(tempThumbnailFile);
            log.info("Generated thumbnail for video: {} ({} bytes)", originalFileName, thumbnailBytes.length);
            return new ByteArrayInputStream(thumbnailBytes);
            
        } catch (IOException | InterruptedException e) {
            log.error("Failed to generate thumbnail for: {}", originalFileName, e);
            if (e instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            return null;
        } finally {
            // Clean up temp files
            try {
                if (tempVideoFile != null) Files.deleteIfExists(tempVideoFile);
                if (tempThumbnailFile != null) Files.deleteIfExists(tempThumbnailFile);
            } catch (IOException e) {
                log.warn("Failed to clean up temp files", e);
            }
        }
    }

    /**
     * Check if FFmpeg is available on the system.
     */
    public boolean isFFmpegAvailable() {
        try {
            ProcessBuilder pb = new ProcessBuilder(ffmpegPath, "-version");
            Process process = pb.start();
            boolean completed = process.waitFor(5, TimeUnit.SECONDS);
            return completed && process.exitValue() == 0;
        } catch (Exception e) {
            log.warn("FFmpeg not available: {}", e.getMessage());
            return false;
        }
    }

    private String getExtension(String fileName) {
        if (fileName == null || !fileName.contains(".")) {
            return ".mp4";
        }
        return fileName.substring(fileName.lastIndexOf("."));
    }
}

