package it.echoeswar.management.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * S3 storage connection and public URL configuration.
 *
 * @param endpoint S3-compatible service endpoint
 * @param region AWS region or compatible region identifier
 * @param accessKey access key used for authentication
 * @param secretKey secret key used for authentication
 * @param bucket destination bucket name
 * @param publicBaseUrl public base URL for stored objects
 * @param maxFileSize maximum accepted upload size in bytes
 */
@ConfigurationProperties(prefix = "storage.s3")
public record S3StorageProperties(
        String endpoint,
        String region,
        String accessKey,
        String secretKey,
        String bucket,
        String publicBaseUrl,
        long maxFileSize
) {
}
