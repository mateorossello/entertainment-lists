package dev.mateorossello.entertainmentlists.services.tmdb;

import dev.mateorossello.entertainmentlists.dtos.PaginatedResponse;
import dev.mateorossello.entertainmentlists.services.EntertainmentEntityService;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Slf4j
@Service
public class EntertainmentEntityServiceTmdb implements EntertainmentEntityService {
    // Example of a specific service for TMDB entities
    // Supports types: movie, tv

    private static final String PROVIDER_NAME = "TMDB";
    private static final Set<String> SUPPORTED_TYPES = Set.of("movie", "tv");
    private static final String BASE_URL = "https://api.themoviedb.org/3/";
    private final WebClient webClient;
    private final ObjectMapper objectMapper;
    private final boolean apiKeyConfigured;

    public EntertainmentEntityServiceTmdb(WebClient.Builder webClientBuilder, ObjectMapper objectMapper, @Value("${tmdb.api-key:}") String apiKey) {
        this.apiKeyConfigured = apiKey != null && !apiKey.isBlank();
        if (!this.apiKeyConfigured) {
            log.warn("TMDB API key is not configured, so TMDB endpoints will fail until TMDB_API_KEY is provided");
        }

        this.webClient = webClientBuilder.clone()
            .baseUrl(BASE_URL)
            .defaultHeader("Authorization", "Bearer " + apiKey)
            .defaultHeader("Accept", "application/json")
            .build();
        this.objectMapper = objectMapper;
    }

    @Override
    public String getProviderName() {
        return PROVIDER_NAME;
    }

    @Override
    public Set<String> getSupportedTypes() {
        return SUPPORTED_TYPES;
    }

    private void ensureApiKeyConfigured() {
        if (!apiKeyConfigured) {
            throw new IllegalStateException("TMDB API key is not configured");
        }
    }

    @Override
    public Mono<Map<String, Object>> getEntityById(Long id, Map<String, String> parameters) {
        ensureApiKeyConfigured();
        String type = parameters.get("type");
        validateType(type);

        return webClient.get()
            .uri(uriBuilder -> uriBuilder.pathSegment(type, String.valueOf(id)).build())
            .retrieve()
            .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {});
    }

    @Override
    public Mono<PaginatedResponse> getAllEntities(Map<String, String> parameters) {
        ensureApiKeyConfigured();
        String type = parameters.get("type");
        validateType(type);

        int page = extractPage(parameters);

        return webClient.get()
            .uri(uriBuilder -> {
                uriBuilder.pathSegment("discover", type)
                    .queryParam("page", page + 1);
                
                if (parameters.containsKey("sort")) {
                    uriBuilder.queryParam("sort_by", parameters.get("sort"));
                }
                
                return uriBuilder.build();
            })
            .retrieve()
            .bodyToMono(JsonNode.class)
            .map(this::createPaginatedResponse);
    }

    @Override
    public Mono<PaginatedResponse> searchEntities(Map<String, String> parameters) {
        ensureApiKeyConfigured();
        String type = parameters.get("type");
        validateType(type);

        String query = parameters.get("query");
        if (query == null || query.isBlank()) {
            return Mono.error(new IllegalArgumentException("Query parameter is required"));
        }

        int page = extractPage(parameters);

        return webClient.get()
            .uri(uriBuilder -> uriBuilder
                .pathSegment("search", type)
                .queryParam("query", query)
                .queryParam("page", page + 1)
                .build())
            .retrieve()
            .bodyToMono(JsonNode.class)
            .map(this::createPaginatedResponse);
    }

    private int extractPage(Map<String, String> parameters) {
        int page = parameters.get("page") != null ? Integer.parseInt(parameters.get("page")) : 0;
        return Math.max(0, page);
    }

    private PaginatedResponse createPaginatedResponse(JsonNode jsonNode) {
        List<Map<String, Object>> data = new ArrayList<>();

        if (jsonNode.has("results") && jsonNode.get("results").isArray()) {
            for (JsonNode node : jsonNode.get("results")) {
                data.add(objectMapper.convertValue(node, new TypeReference<Map<String, Object>>() {}));
            }
        }

        int currentPage = jsonNode.path("page").asInt(1);
        int totalPages = jsonNode.path("total_pages").asInt(1);
        boolean hasNext = currentPage < totalPages;

        return new PaginatedResponse(data, hasNext);
    }
}
