package dev.mateorossello.entertainmentlists.services;

import dev.mateorossello.entertainmentlists.dtos.PaginatedResponse;
import java.util.Map;
import java.util.Set;
import reactor.core.publisher.Mono;

public interface EntertainmentEntityService {
    // Base service interface for entertainment entities
    // Each specific service for different types of entertainment entities will implement this interface
    // If your implementation does not use pagination, it will only return one page
    
    String getProviderName();

    Set<String> getSupportedTypes();

    default void validateType(String type) {
        if (type == null || type.isBlank()) {
            throw new IllegalArgumentException("Type parameter is required");
        }
        if (!getSupportedTypes().contains(type)) {
            throw new IllegalArgumentException("Unsupported type '" + type + "' for provider " + getProviderName());
        }
    }

    Mono<Map<String, Object>> getEntityById(Long id, Map<String, String> parameters);

    Mono<PaginatedResponse> getAllEntities(Map<String, String> parameters);
    
    Mono<PaginatedResponse> searchEntities(Map<String, String> parameters);
}
