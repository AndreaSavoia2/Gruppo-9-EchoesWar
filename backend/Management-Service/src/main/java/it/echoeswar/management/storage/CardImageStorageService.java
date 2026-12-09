package it.echoeswar.management.storage;

import java.io.IOException;
import java.util.Locale;
import java.util.Set;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;

/**
 * Stores and deletes card illustration images in S3-compatible storage.
 */
@Service
@RequiredArgsConstructor
public class CardImageStorageService {

    private static final Set<String> ALLOWED_CONTENT_TYPES =
            Set.of("image/webp");
    private final S3Client s3Client;
    private final S3StorageProperties properties;

    /**
     * Uploads a WebP card illustration and returns its public URL.
     *
     * @param cardCode card code used to derive the object key
     * @param image uploaded WebP illustration
     * @return public URL of the stored image
     * @throws IllegalArgumentException if the image is missing, too large, or unsupported
     * @throws IllegalStateException if S3 rejects the upload or the stream cannot be read
     */
    public String upload(String cardCode, MultipartFile image) {
        validate(image);

        String contentType = image.getContentType().toLowerCase(Locale.ROOT);
        String objectKey = "images/illustrations/" + normalize(cardCode) + extension(contentType);

        try {
            PutObjectRequest request = PutObjectRequest.builder()
                    .bucket(properties.bucket())
                    .key(objectKey)
                    .contentType(contentType)
                    .contentLength(image.getSize())
                    .build();

            s3Client.putObject(
                    request,
                    RequestBody.fromInputStream(image.getInputStream(), image.getSize())
            );

            return properties.publicBaseUrl() + "/" + objectKey;
        } catch (IOException | S3Exception exception) {
            throw new IllegalStateException("The card image could not be uploaded.", exception);
        }
    }

    /**
     * Deletes an illustration if the URL belongs to the configured public storage base.
     *
     * @param imageUrl public URL of the illustration to delete
     */
    public void delete(String imageUrl) {
        if (imageUrl == null || imageUrl.isBlank()) {
            return;
        }

        String prefix = properties.publicBaseUrl() + "/";
        if (!imageUrl.startsWith(prefix)) {
            return;
        }

        String key = imageUrl.substring(prefix.length());
        s3Client.deleteObject(DeleteObjectRequest.builder()
                .bucket(properties.bucket())
                .key(key)
                .build());
    }

    /**
     * Validates that an upload is non-empty, within the configured limit, and WebP encoded.
     *
     * @param image multipart image to validate
     * @throws IllegalArgumentException if the upload is missing or unsupported
     */
    private void validate(MultipartFile image) {
        if (image == null || image.isEmpty()) {
            throw new IllegalArgumentException("The card image is required.");
        }

        if (image.getSize() > properties.maxFileSize()) {
            throw new IllegalArgumentException("The card image is too large.");
        }

        if (image.getContentType() == null
                || !ALLOWED_CONTENT_TYPES.contains(image.getContentType().toLowerCase(Locale.ROOT))) {
            throw new IllegalArgumentException("Only WebP images are supported.");
        }
    }

    /**
     * Normalizes a card code for use in an S3 object key.
     *
     * @param cardCode card code to normalize
     * @return uppercase object-key-safe card code
     */
    private String normalize(String cardCode) {
        return cardCode.trim()
                .toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z0-9_-]", "-");
    }

    /**
     * Returns the file extension for a supported image content type.
     *
     * @param contentType MIME type of the uploaded image
     * @return WebP file extension
     * @throws IllegalArgumentException if the content type is not supported
     */
    private String extension(String contentType) {
        if (!"image/webp".equals(contentType)) {
            throw new IllegalArgumentException(
                    "Only WebP images are supported."
            );
        }

        return ".webp";
    }
}
